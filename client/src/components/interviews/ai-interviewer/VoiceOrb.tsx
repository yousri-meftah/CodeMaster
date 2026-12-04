import { useEffect, useRef } from "react";
import type { InterviewerState } from "./voice-client";

type Palette = { core: string; layers: [string, string, string]; glow: string; glowAlpha: number };

const PALETTES: Record<"agent" | "user" | "thinking" | "rest", Palette> = {
  agent: { core: "#69f6b8", layers: ["#69f6b8", "#2dd4bf", "#38bdf8"], glow: "105,246,184", glowAlpha: 0.45 },
  user: { core: "#818cf8", layers: ["#818cf8", "#60a5fa", "#c084fc"], glow: "129,140,248", glowAlpha: 0.45 },
  thinking: { core: "#fbbf24", layers: ["#fbbf24", "#f59e0b", "#69f6b8"], glow: "251,191,36", glowAlpha: 0.35 },
  rest: { core: "#94a3b8", layers: ["#69f6b8", "#38bdf8", "#818cf8"], glow: "148,163,184", glowAlpha: 0.25 },
};

type Props = {
  state: InterviewerState;
  /** Returns the current interviewer and microphone levels, 0..1. */
  readLevels: () => { agent: number; mic: number };
  size?: number;
};

/**
 * A soft, living orb that stands in for the interviewer's face: its edge
 * ripples with the real voice level, like a voice assistant's waveform.
 */
export default function VoiceOrb({ state, readLevels, size = 112 }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef(state);
  const readRef = useRef(readLevels);
  stateRef.current = state;
  readRef.current = readLevels;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    let level = 0;
    let frame = 0;
    let start = performance.now();
    let lastRipple = 0;
    const ripples: { born: number; strength: number }[] = [];

    const draw = (now: number) => {
      const t = (now - start) / 1000;
      const current = stateRef.current;
      const { agent, mic } = readRef.current();

      const target =
        current === "speaking" ? agent : current === "user_speaking" ? mic * 0.8 : current === "thinking" ? 0.12 : 0.04;
      // Rise fast, fall slowly: reads as speech rather than flicker.
      level += (target - level) * (target > level ? 0.35 : 0.08);

      const palette =
        current === "speaking"
          ? PALETTES.agent
          : current === "user_speaking"
            ? PALETTES.user
            : current === "thinking"
              ? PALETTES.thinking
              : PALETTES.rest;

      const cx = size / 2;
      const cy = size / 2;
      const base = size * 0.25;
      const breathe = reduceMotion ? 0 : Math.sin(t * 1.6) * 0.025;
      const amp = reduceMotion ? level * 0.15 : 0.04 + Math.min(0.5, level * 1.1);
      const talking = current === "speaking" || current === "user_speaking";

      ctx.clearRect(0, 0, size, size);

      // Sound-wave rings that spread outward while someone talks.
      if (talking && !reduceMotion && level > 0.12 && t - lastRipple > 0.22) {
        ripples.push({ born: t, strength: Math.min(1, level * 1.4) });
        lastRipple = t;
      }
      for (let i = ripples.length - 1; i >= 0; i--) {
        const age = (t - ripples[i].born) / 1.3;
        if (age >= 1) {
          ripples.splice(i, 1);
          continue;
        }
        const radius = base * (1.05 + age * 0.95);
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.strokeStyle = palette.core;
        ctx.lineWidth = 1.5 + (1 - age) * 1.5;
        ctx.globalAlpha = (1 - age) * 0.55 * ripples[i].strength;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Glow behind the orb.
      const glow = ctx.createRadialGradient(cx, cy, base * 0.4, cx, cy, size / 2);
      // Fade to the same colour at zero alpha: fading to transparent black greys out on light backgrounds.
      glow.addColorStop(0, `rgba(${palette.glow},${palette.glowAlpha})`);
      glow.addColorStop(1, `rgba(${palette.glow},0)`);
      ctx.fillStyle = glow;
      ctx.globalAlpha = 0.6 + level * 0.4;
      ctx.fillRect(0, 0, size, size);
      ctx.globalAlpha = 1;

      // Three translucent, wobbling layers.
      palette.layers.forEach((color, layer) => {
        const speed = current === "thinking" ? 0.6 : 1.4;
        const phase = layer * 2.1 + t * speed * (layer % 2 === 0 ? 1 : -1);
        ctx.beginPath();
        const steps = 96;
        for (let i = 0; i <= steps; i++) {
          const a = (i / steps) * Math.PI * 2;
          const wobble =
            Math.sin(a * 3 + phase) * 0.5 + Math.sin(a * 5 - phase * 1.3) * 0.3 + Math.sin(a * 2 + phase * 0.7) * 0.2;
          const r = base * (1 + breathe + amp * wobble * (0.6 + layer * 0.25));
          const x = cx + Math.cos(a) * r;
          const y = cy + Math.sin(a) * r;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        const fill = ctx.createRadialGradient(cx - base * 0.3, cy - base * 0.3, base * 0.1, cx, cy, base * 1.6);
        fill.addColorStop(0, `${color}cc`);
        fill.addColorStop(1, `${color}1a`);
        ctx.fillStyle = fill;
        ctx.globalAlpha = 0.55;
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      // Bright core with a moving highlight.
      const core = ctx.createRadialGradient(
        cx + Math.cos(t) * base * 0.25,
        cy + Math.sin(t * 1.3) * base * 0.25,
        1,
        cx,
        cy,
        base * 0.9,
      );
      core.addColorStop(0, "rgba(255,255,255,0.95)");
      core.addColorStop(0.35, `${palette.core}ee`);
      core.addColorStop(1, `${palette.core}00`);
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(cx, cy, base * (0.85 + level * 0.25), 0, Math.PI * 2);
      ctx.fill();

      // Thinking: three dots circling the orb.
      if (current === "thinking" || current === "connecting") {
        for (let i = 0; i < 3; i++) {
          const a = t * 2.4 + (i * Math.PI * 2) / 3;
          ctx.beginPath();
          ctx.fillStyle = palette.core;
          ctx.globalAlpha = 0.85;
          ctx.arc(cx + Math.cos(a) * base * 1.45, cy + Math.sin(a) * base * 1.45, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      frame = requestAnimationFrame(draw);
    };

    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      start = 0;
    };
  }, [size]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className="shrink-0"
      role="img"
      aria-label={`AI interviewer ${state.replace("_", " ")}`}
    />
  );
}
