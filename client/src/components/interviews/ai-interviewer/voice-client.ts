/**
 * Browser side of the AI interviewer: streams the candidate's microphone to the
 * interview-agent over a WebSocket and plays the interviewer's voice back.
 *
 * Wire format (see interview-agent/app/serializer.py):
 *   out: one JSON {"type":"start"} message, then 16 kHz mono PCM16 binary frames
 *   in:  24 kHz mono PCM16 binary frames (interviewer audio) and JSON events
 */

export type InterviewerLanguage = "en" | "fr" | "ar";

export type InterviewerState =
  | "idle"
  | "connecting"
  | "listening"
  | "user_speaking"
  | "thinking"
  | "speaking"
  | "ended"
  | "error";

export type TranscriptEntry = {
  role: "candidate" | "interviewer";
  text: string;
  interrupted?: boolean;
};

export type VoiceClientError =
  | "busy"
  | "not_allowed"
  | "language_not_allowed"
  | "backend_unavailable"
  | "microphone"
  | "connection";

export type VoiceClientCallbacks = {
  onState: (state: InterviewerState) => void;
  onCaption: (text: string) => void;
  onTranscript: (entry: TranscriptEntry) => void;
  onError: (error: VoiceClientError, detail?: string) => void;
  /** The agent said goodbye: the interview time is over. */
  onInterviewEnded?: () => void;
};

const MIC_SAMPLE_RATE = 16000;
const AGENT_SAMPLE_RATE = 24000;
const MIC_FRAME_SAMPLES = 320; // 20 ms at 16 kHz
// While the interviewer is talking, only loud, close speech passes to the agent:
// the interviewer's own voice leaking back from speakers is quieter and is sent as silence.
const BARGE_IN_RMS = 0.05;
// Keep sending speech for a moment once it passes the gate, so words are not chopped.
const BARGE_IN_HOLD_MS = 600;

// Runs on the audio thread: downsamples the microphone to 16 kHz mono PCM16
// and posts 20 ms frames to the main thread.
const CAPTURE_WORKLET = `
class PcmCapture extends AudioWorkletProcessor {
  constructor(options) {
    super();
    this.ratio = sampleRate / ${MIC_SAMPLE_RATE};
    this.pos = 0;
    this.frame = new Int16Array(${MIC_FRAME_SAMPLES});
    this.filled = 0;
    this.muted = false;
    this.port.onmessage = (event) => { this.muted = Boolean(event.data && event.data.muted); };
  }
  process(inputs) {
    const channel = inputs[0] && inputs[0][0];
    if (!channel) return true;
    while (this.pos < channel.length) {
      const sample = this.muted ? 0 : channel[Math.floor(this.pos)];
      const clamped = Math.max(-1, Math.min(1, sample));
      this.frame[this.filled++] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
      if (this.filled === this.frame.length) {
        this.port.postMessage(this.frame.buffer.slice(0));
        this.filled = 0;
      }
      this.pos += this.ratio;
    }
    this.pos -= channel.length;
    return true;
  }
}
registerProcessor("pcm-capture", PcmCapture);
`;

export function defaultAgentUrl(): string {
  const configured = import.meta.env.VITE_AGENT_WS_URL as string | undefined;
  if (configured) return configured;
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${window.location.host}/agent/ws`;
}

export class InterviewVoiceClient {
  private socket: WebSocket | null = null;
  private context: AudioContext | null = null;
  private ownStream: MediaStream | null = null;
  private micSource: MediaStreamAudioSourceNode | null = null;
  private capture: AudioWorkletNode | null = null;
  private playbackGain: GainNode | null = null;
  private playbackTime = 0;
  private playing = new Set<AudioBufferSourceNode>();
  private closedByUs = false;
  private muted = false;
  private gateOpenUntil = 0;
  private readonly silentFrame = new ArrayBuffer(MIC_FRAME_SAMPLES * 2);

  /** Analysers the UI reads to animate the interviewer and microphone levels. */
  agentAnalyser: AnalyserNode | null = null;
  micAnalyser: AnalyserNode | null = null;

  constructor(
    private readonly options: {
      token: string;
      language: InterviewerLanguage;
      url?: string;
      /** Reuse an existing microphone stream (the session's recording stream). */
      stream?: MediaStream | null;
    },
    private readonly callbacks: VoiceClientCallbacks,
  ) {}

  async connect(): Promise<void> {
    this.closedByUs = false;
    this.callbacks.onState("connecting");

    try {
      this.context = new AudioContext({ latencyHint: "interactive" });
      await this.context.resume();
      await this.setupMicrophone(this.context);
      this.setupPlayback(this.context);
    } catch (error) {
      this.callbacks.onError("microphone", error instanceof Error ? error.message : undefined);
      this.callbacks.onState("error");
      await this.teardownAudio();
      return;
    }

    const socket = new WebSocket(this.options.url ?? defaultAgentUrl());
    socket.binaryType = "arraybuffer";
    this.socket = socket;

    socket.onopen = () => {
      socket.send(JSON.stringify({ type: "start", token: this.options.token, language: this.options.language }));
    };
    socket.onmessage = (event) => {
      if (event.data instanceof ArrayBuffer) {
        this.playChunk(event.data);
      } else {
        this.handleEvent(String(event.data));
      }
    };
    socket.onerror = () => {
      if (!this.closedByUs) this.callbacks.onError("connection");
    };
    socket.onclose = () => {
      this.socket = null;
      void this.teardownAudio();
      if (!this.closedByUs) this.callbacks.onState("ended");
    };
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.capture?.port.postMessage({ muted });
  }

  get isMuted(): boolean {
    return this.muted;
  }

  /** Milliseconds of interviewer audio still queued to play. */
  pendingPlaybackMs(): number {
    if (!this.context || this.playing.size === 0) return 0;
    return Math.max(0, (this.playbackTime - this.context.currentTime) * 1000);
  }

  async disconnect(): Promise<void> {
    this.closedByUs = true;
    this.socket?.close(1000);
    this.socket = null;
    await this.teardownAudio();
    this.callbacks.onState("ended");
  }

  private async setupMicrophone(context: AudioContext): Promise<void> {
    let stream = this.options.stream && this.options.stream.getAudioTracks().some((t) => t.readyState === "live")
      ? this.options.stream
      : null;
    if (!stream) {
      this.ownStream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      stream = this.ownStream;
    }
    // Only the audio tracks: the session stream also carries the camera.
    const audioOnly = new MediaStream(stream.getAudioTracks());

    const moduleUrl = URL.createObjectURL(new Blob([CAPTURE_WORKLET], { type: "application/javascript" }));
    try {
      await context.audioWorklet.addModule(moduleUrl);
    } finally {
      URL.revokeObjectURL(moduleUrl);
    }

    this.micSource = context.createMediaStreamSource(audioOnly);
    this.micAnalyser = context.createAnalyser();
    this.micAnalyser.fftSize = 512;
    this.micAnalyser.smoothingTimeConstant = 0.6;
    this.capture = new AudioWorkletNode(context, "pcm-capture");
    this.capture.port.onmessage = (event: MessageEvent<ArrayBuffer>) => {
      if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(this.gate(event.data));
    };
    this.micSource.connect(this.micAnalyser);
    this.micSource.connect(this.capture);
    // The worklet must reach the destination to keep running; it outputs silence.
    const sink = context.createGain();
    sink.gain.value = 0;
    this.capture.connect(sink).connect(context.destination);
  }

  /** Echo gate: while interviewer audio is playing, pass the mic only for loud speech. */
  private gate(frame: ArrayBuffer): ArrayBuffer {
    if (this.pendingPlaybackMs() <= 0) return frame;
    const now = performance.now();
    if (now < this.gateOpenUntil) return frame;
    const pcm = new Int16Array(frame);
    let sum = 0;
    for (let i = 0; i < pcm.length; i++) sum += (pcm[i] / 0x8000) ** 2;
    if (Math.sqrt(sum / pcm.length) >= BARGE_IN_RMS) {
      this.gateOpenUntil = now + BARGE_IN_HOLD_MS;
      return frame;
    }
    return this.silentFrame;
  }

  private setupPlayback(context: AudioContext): void {
    this.agentAnalyser = context.createAnalyser();
    this.agentAnalyser.fftSize = 512;
    this.agentAnalyser.smoothingTimeConstant = 0.7;
    this.playbackGain = context.createGain();
    this.playbackGain.connect(this.agentAnalyser);
    this.agentAnalyser.connect(context.destination);
  }

  private playChunk(data: ArrayBuffer): void {
    const context = this.context;
    if (!context || !this.playbackGain || data.byteLength < 2) return;
    const pcm = new Int16Array(data, 0, Math.floor(data.byteLength / 2));
    const buffer = context.createBuffer(1, pcm.length, AGENT_SAMPLE_RATE);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < pcm.length; i++) channel[i] = pcm[i] / 0x8000;

    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(this.playbackGain);
    // Schedule back to back; a small lead absorbs network jitter.
    const startAt = Math.max(this.playbackTime, context.currentTime + 0.05);
    source.start(startAt);
    this.playbackTime = startAt + buffer.duration;
    this.playing.add(source);
    source.onended = () => this.playing.delete(source);
  }

  private stopPlayback(): void {
    for (const source of this.playing) {
      try {
        source.stop();
      } catch {
        // already stopped
      }
    }
    this.playing.clear();
    this.playbackTime = 0;
  }

  private handleEvent(raw: string): void {
    let event: Record<string, unknown>;
    try {
      event = JSON.parse(raw);
    } catch {
      return;
    }
    switch (event.type) {
      case "ready":
        this.callbacks.onState("listening");
        break;
      case "state":
        this.callbacks.onState(event.state as InterviewerState);
        break;
      case "interrupt":
        this.stopPlayback();
        break;
      case "caption":
        this.callbacks.onCaption(String(event.text ?? ""));
        break;
      case "transcript":
        this.callbacks.onTranscript({
          role: event.role === "candidate" ? "candidate" : "interviewer",
          text: String(event.text ?? ""),
          interrupted: Boolean(event.interrupted),
        });
        break;
      case "ended":
        this.callbacks.onInterviewEnded?.();
        break;
      case "error":
        this.closedByUs = true;
        this.callbacks.onError((event.error as VoiceClientError) ?? "connection", event.detail as string | undefined);
        this.callbacks.onState("error");
        break;
    }
  }

  private async teardownAudio(): Promise<void> {
    this.stopPlayback();
    this.capture?.port.close();
    this.capture?.disconnect();
    this.micSource?.disconnect();
    this.ownStream?.getTracks().forEach((track) => track.stop());
    this.capture = null;
    this.micSource = null;
    this.ownStream = null;
    this.agentAnalyser = null;
    this.micAnalyser = null;
    const context = this.context;
    this.context = null;
    if (context && context.state !== "closed") await context.close().catch(() => undefined);
  }
}

/** Root-mean-square level of an analyser's current waveform, 0..1. */
export function readLevel(analyser: AnalyserNode | null, scratch: Float32Array): number {
  if (!analyser) return 0;
  analyser.getFloatTimeDomainData(scratch);
  let sum = 0;
  for (let i = 0; i < scratch.length; i++) sum += scratch[i] * scratch[i];
  return Math.min(1, Math.sqrt(sum / scratch.length) * 4);
}
