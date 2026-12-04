"""Wire format between the browser and the agent.

Browser -> agent
  binary: 16 kHz mono PCM16 microphone audio
  text:   JSON control messages, e.g. {"type": "start", ...} (handled before the pipeline starts)

Agent -> browser
  binary: 24 kHz mono PCM16 interviewer audio
  text:   JSON events: {"type": "interrupt"} to drop queued audio, and the
          messages the pipeline sends (state, captions, transcripts)
"""

import json

from pipecat.frames.frames import (
    AudioRawFrame,
    Frame,
    InputAudioRawFrame,
    InputTransportMessageFrame,
    InterruptionFrame,
    OutputAudioRawFrame,
    OutputTransportMessageFrame,
    OutputTransportMessageUrgentFrame,
)
from pipecat.serializers.base_serializer import FrameSerializer

WIRE_IN_SAMPLE_RATE = 16000
WIRE_OUT_SAMPLE_RATE = 24000


class CodeMasterSerializer(FrameSerializer):
    def __init__(self):
        super().__init__(
            FrameSerializer.InputParams(
                audio_in_sample_rate=WIRE_IN_SAMPLE_RATE,
                audio_out_sample_rate=WIRE_OUT_SAMPLE_RATE,
            )
        )

    async def serialize(self, frame: Frame) -> str | bytes | None:
        if isinstance(frame, InterruptionFrame):
            await self._reset_audio_out()
            return json.dumps({"type": "interrupt"})
        if isinstance(frame, OutputAudioRawFrame):
            return await self._resample_audio_out(frame)
        if isinstance(frame, (OutputTransportMessageFrame, OutputTransportMessageUrgentFrame)):
            if self.should_ignore_frame(frame):
                return None
            return json.dumps(frame.message)
        return None

    async def deserialize(self, data: str | bytes) -> Frame | None:
        if isinstance(data, (bytes, bytearray)):
            if not data:
                return None
            audio = await self._resample_audio_in(bytes(data))
            return InputAudioRawFrame(audio=audio, sample_rate=self._sample_rate, num_channels=1)
        try:
            message = json.loads(data)
        except (TypeError, ValueError):
            return None
        if not isinstance(message, dict):
            return None
        return InputTransportMessageFrame(message=message)


__all__ = ["CodeMasterSerializer", "AudioRawFrame", "WIRE_IN_SAMPLE_RATE", "WIRE_OUT_SAMPLE_RATE"]
