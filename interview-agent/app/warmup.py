"""Load the models behind the agent when it starts, so the first candidate gets fast replies.

After a restart, speaches needs ~50 s to load Whisper into VRAM and Ollama loads the LLM on
first use. One tiny request to each does that work before anyone is waiting. Failures are
logged and retried a few times; they never stop the agent.
"""

import asyncio
import io
import wave

import httpx
from loguru import logger

from app.config import LANGUAGES, AgentSettings

ATTEMPTS = 5
RETRY_SECONDS = 30


def _silent_wav(seconds: float = 0.5, rate: int = 16000) -> bytes:
    buffer = io.BytesIO()
    with wave.open(buffer, "wb") as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(rate)
        wav.writeframes(b"\x00\x00" * int(seconds * rate))
    return buffer.getvalue()


async def _warm_once(client: httpx.AsyncClient, settings: AgentSettings) -> None:
    speaches = settings.SPEACHES_URL.rstrip("/")
    auth = {"Authorization": f"Bearer {settings.SPEACHES_API_KEY}"}
    wav = _silent_wav()
    for model in sorted({settings.stt_model(lang) for lang in LANGUAGES}):
        resp = await client.post(
            f"{speaches}/audio/transcriptions",
            data={"model": model, "language": "en"},
            files={"file": ("warmup.wav", wav, "audio/wav")},
            headers=auth,
        )
        resp.raise_for_status()
    for lang in LANGUAGES:
        model, voice, rate = settings.tts_voice(lang)
        resp = await client.post(
            f"{speaches}/audio/speech",
            json={"model": model, "voice": voice, "input": "Hello.", "response_format": "pcm", "sample_rate": rate},
            headers=auth,
        )
        resp.raise_for_status()
    body = {"model": settings.LLM_MODEL, "messages": [{"role": "user", "content": "Hi"}], "max_tokens": 1}
    if settings.LLM_REASONING_EFFORT:
        body["reasoning_effort"] = settings.LLM_REASONING_EFFORT
    resp = await client.post(
        settings.LLM_BASE_URL.rstrip("/") + "/chat/completions",
        json=body,
        headers={"Authorization": f"Bearer {settings.LLM_API_KEY}"},
    )
    resp.raise_for_status()


async def warm_up(settings: AgentSettings) -> None:
    async with httpx.AsyncClient(timeout=180.0) as client:
        for attempt in range(1, ATTEMPTS + 1):
            try:
                await _warm_once(client, settings)
                logger.info("Warm-up done: speech and language models are loaded")
                return
            except Exception as exc:
                logger.warning(f"Warm-up attempt {attempt}/{ATTEMPTS} failed: {exc}")
                await asyncio.sleep(RETRY_SECONDS)
    logger.warning("Warm-up gave up; the first interview may start slowly")
