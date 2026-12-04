"""Client for the CodeMaster backend's internal /interview-agent endpoints."""

import time
from typing import Any

import httpx
from loguru import logger

from app.config import AgentSettings


class BackendError(Exception):
    def __init__(self, status_code: int, detail: str):
        super().__init__(detail)
        self.status_code = status_code
        self.detail = detail


class BackendClient:
    def __init__(self, settings: AgentSettings, token: str, client: httpx.AsyncClient | None = None):
        self._settings = settings
        self._token = token
        self._client = client or httpx.AsyncClient(base_url=settings.BACKEND_URL, timeout=5.0)
        self._owns_client = client is None
        self._cached: dict[str, Any] | None = None
        self._cached_at = 0.0

    @property
    def token(self) -> str:
        return self._token

    @property
    def _headers(self) -> dict[str, str]:
        return {"X-Agent-Secret": self._settings.INTERVIEW_AGENT_SECRET}

    async def fetch_context(self, *, max_age: float | None = None, include_transcript: bool = False) -> dict[str, Any]:
        """Return the interview context, reusing a cached copy younger than max_age seconds."""
        if max_age is not None and self._cached and time.monotonic() - self._cached_at < max_age:
            return self._cached
        resp = await self._client.post(
            "/interview-agent/context",
            json={"token": self._token, "include_transcript": include_transcript},
            headers=self._headers,
        )
        if resp.status_code != 200:
            raise BackendError(resp.status_code, _detail(resp))
        self._cached = resp.json()
        self._cached_at = time.monotonic()
        return self._cached

    async def save_turn(self, role: str, text: str, language: str) -> None:
        """Store one transcript turn. Failures are logged, never raised: the call must go on."""
        if not text.strip():
            return
        try:
            resp = await self._client.post(
                "/interview-agent/transcript",
                json={"token": self._token, "role": role, "text": text, "language": language},
                headers=self._headers,
            )
            if resp.status_code != 200:
                logger.warning(f"Transcript save failed ({resp.status_code}): {_detail(resp)}")
        except httpx.HTTPError as exc:
            logger.warning(f"Transcript save failed: {exc}")

    async def save_evaluation(self, evaluation: dict[str, Any], language: str) -> bool:
        try:
            resp = await self._client.post(
                "/interview-agent/evaluation",
                json={"token": self._token, "language": language, **evaluation},
                headers=self._headers,
                timeout=15.0,
            )
        except httpx.HTTPError as exc:
            logger.warning(f"Evaluation save failed: {exc}")
            return False
        if resp.status_code != 200:
            logger.warning(f"Evaluation save failed ({resp.status_code}): {_detail(resp)}")
            return False
        return True

    async def close(self) -> None:
        if self._owns_client:
            await self._client.aclose()


def _detail(resp: httpx.Response) -> str:
    try:
        return str(resp.json().get("detail", resp.text))
    except ValueError:
        return resp.text
