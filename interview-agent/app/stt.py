"""Speech-to-text through speaches, keeping only what Whisper is confident is real speech.

Whisper invents text from silence, room noise and echo ("Thank you.", "I'm sorry, I'm sorry").
speaches returns per-segment confidence in "verbose_json"; segments that are probably not
speech are dropped before the text reaches the conversation.
"""

import re
from typing import Any

import httpx
from loguru import logger
from openai.types.audio import Transcription

from pipecat.services.openai.stt import OpenAISTTService

# Whisper's own signals for "this is not speech".
MAX_NO_SPEECH_PROB = 0.6
MIN_AVG_LOGPROB = -1.0
MAX_COMPRESSION_RATIO = 2.4  # higher means the text repeats itself

# Sentences Whisper typically invents from noise. Removed wherever they appear alone.
FILLER_SENTENCES = {
    "thank you", "thank you very much", "thank you so much", "thanks", "thanks for watching",
    "thank you for watching", "bye", "you", "okay", "so", "i'm sorry", "sorry",
    "merci", "merci beaucoup", "sous-titres réalisés par la communauté d'amara org",
    "شكرا", "شكرا لكم", "شكرا جزيلا", "اشتركوا في القناة",
}

_SENTENCE_SPLIT = re.compile(r"(?<=[.!?؟])\s+")


def _normalize(sentence: str) -> str:
    for mark in ".!,?؟،":
        sentence = sentence.replace(mark, " ")
    return " ".join(sentence.lower().split())


def clean_transcript(text: str) -> str:
    """Drop filler sentences and immediate repeats; return what is left (may be empty)."""
    kept: list[str] = []
    previous = ""
    for sentence in _SENTENCE_SPLIT.split(text.strip()):
        normalized = _normalize(sentence)
        if not normalized or normalized in FILLER_SENTENCES or normalized == previous:
            continue
        kept.append(sentence.strip())
        previous = normalized
    return " ".join(kept)


def confident_text(payload: dict[str, Any]) -> str:
    """Join the segments Whisper is confident about; fall back to the plain text."""
    segments = payload.get("segments")
    if not isinstance(segments, list):
        return str(payload.get("text") or "")
    kept = []
    for segment in segments:
        if not isinstance(segment, dict):
            continue
        if float(segment.get("no_speech_prob") or 0) > MAX_NO_SPEECH_PROB:
            continue
        if float(segment.get("avg_logprob") or 0) < MIN_AVG_LOGPROB:
            continue
        if float(segment.get("compression_ratio") or 0) > MAX_COMPRESSION_RATIO:
            continue
        kept.append(str(segment.get("text") or "").strip())
    return " ".join(part for part in kept if part)


class SpeachesSTTService(OpenAISTTService):
    def __init__(self, *, base_url: str, api_key: str, language_code: str, **kwargs):
        super().__init__(base_url=base_url, api_key=api_key, **kwargs)
        self._language_code = language_code
        self._speaches_url = base_url.rstrip("/") + "/audio/transcriptions"
        self._speaches_key = api_key
        self._http = httpx.AsyncClient(timeout=30.0)

    async def _transcribe(self, audio: bytes) -> Transcription:
        data = {
            "model": str(self._settings.model),
            "language": self._language_code,
            "response_format": "verbose_json",
            "temperature": "0",
            "vad_filter": "true",
        }
        resp = await self._post(data, audio)
        if 400 <= resp.status_code < 500:
            # Older speaches without verbose_json or vad_filter: plain transcription.
            logger.warning(f"Detailed transcription refused ({resp.status_code}), using plain JSON")
            resp = await self._post({"model": data["model"], "language": data["language"], "temperature": "0"}, audio)
        resp.raise_for_status()
        raw = confident_text(resp.json())
        text = clean_transcript(raw)
        if raw and text != raw:
            logger.debug(f"STT cleaned {raw!r} -> {text!r}")
        return Transcription(text=text)

    async def _post(self, data: dict[str, str], audio: bytes) -> httpx.Response:
        return await self._http.post(
            self._speaches_url,
            data=data,
            files={"file": ("audio.wav", audio, "audio/wav")},
            headers={"Authorization": f"Bearer {self._speaches_key}"},
        )

    async def cleanup(self):
        await super().cleanup()
        await self._http.aclose()
