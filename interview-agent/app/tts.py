"""Text-to-speech through speaches' OpenAI-compatible /audio/speech endpoint.

Pipecat's OpenAITTSService only accepts OpenAI's own voice names, which rejects
Kokoro and Piper voices, so this small service calls speaches directly.
"""

from collections.abc import AsyncGenerator

import httpx
from loguru import logger

from pipecat.frames.frames import ErrorFrame, Frame, TTSAudioRawFrame
from pipecat.services.settings import TTSSettings
from pipecat.services.tts_service import TTSService


class SpeachesTTSService(TTSService):
    def __init__(self, *, base_url: str, api_key: str, model: str, voice: str, sample_rate: int, **kwargs):
        super().__init__(
            sample_rate=sample_rate,
            push_start_frame=True,
            push_stop_frames=True,
            settings=TTSSettings(model=model, voice=voice, language=None),
            **kwargs,
        )
        self._url = base_url.rstrip("/") + "/audio/speech"
        self._api_key = api_key
        self._model = model
        self._voice = voice
        self._client = httpx.AsyncClient(timeout=httpx.Timeout(30.0, connect=5.0))

    def can_generate_metrics(self) -> bool:
        return True

    async def run_tts(self, text: str, context_id: str) -> AsyncGenerator[Frame | None, None]:
        payload = {
            "model": self._model,
            "voice": self._voice,
            "input": text,
            "response_format": "pcm",
            "sample_rate": self.sample_rate,
        }
        try:
            async with self._client.stream(
                "POST",
                self._url,
                json=payload,
                headers={"Authorization": f"Bearer {self._api_key}"},
            ) as resp:
                if resp.status_code != 200:
                    body = (await resp.aread()).decode(errors="replace")[:300]
                    logger.error(f"{self} TTS error {resp.status_code}: {body}")
                    yield ErrorFrame(error=f"TTS error {resp.status_code}: {body}")
                    return
                await self.start_tts_usage_metrics(text)
                leftover = b""
                async for chunk in resp.aiter_bytes(self.chunk_size):
                    if not chunk:
                        continue
                    data = leftover + chunk
                    # PCM16 needs whole 2-byte samples.
                    usable = len(data) - (len(data) % 2)
                    leftover = data[usable:]
                    if usable:
                        await self.stop_ttfb_metrics()
                        yield TTSAudioRawFrame(data[:usable], self.sample_rate, 1, context_id=context_id)
        except httpx.HTTPError as exc:
            logger.error(f"{self} TTS request failed: {exc}")
            yield ErrorFrame(error=f"TTS request failed: {exc}")

    async def cleanup(self):
        await super().cleanup()
        await self._client.aclose()
