"""interview-agent: the AI voice interviewer for CodeMaster interviews.

The browser opens a WebSocket at /ws, sends {"type": "start", "token": ..., "language": ...},
then streams microphone audio. The candidate's token is checked against the backend
before any model is used.
"""

import asyncio
import json

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.responses import JSONResponse
from loguru import logger

from app.backend import BackendClient, BackendError
from app.bot import run_interview  # loaded at startup: importing Pipecat and its models takes seconds
from app.config import LANGUAGES, settings
from app.warmup import warm_up

app = FastAPI(title="CodeMaster interview agent", docs_url=None, redoc_url=None, openapi_url=None)

_sessions = asyncio.Semaphore(settings.MAX_CONCURRENT_SESSIONS)
_active_sessions = 0
_warmup_tasks: set[asyncio.Task] = set()
START_TIMEOUT_SECONDS = 10


@app.on_event("startup")
async def _start_warmup() -> None:
    if settings.WARMUP_ENABLED:
        _warmup_tasks.add(asyncio.create_task(warm_up(settings)))


@app.get("/healthz")
async def healthz():
    return JSONResponse(
        {"status": "ok", "active_sessions": _active_sessions, "max_sessions": settings.MAX_CONCURRENT_SESSIONS}
    )


async def _reject(websocket: WebSocket, error: str, code: int = 4000, **extra) -> None:
    await websocket.send_text(json.dumps({"type": "error", "error": error, **extra}))
    await websocket.close(code=code)


@app.websocket("/ws")
async def interview_socket(websocket: WebSocket):
    global _active_sessions

    allowed = settings.allowed_origins()
    if allowed and websocket.headers.get("origin", "") not in allowed:
        await websocket.close(code=4403)
        return

    await websocket.accept()

    try:
        raw = await asyncio.wait_for(websocket.receive_text(), timeout=START_TIMEOUT_SECONDS)
        start = json.loads(raw)
    except (asyncio.TimeoutError, ValueError, WebSocketDisconnect):
        await websocket.close(code=4400)
        return

    if not isinstance(start, dict):
        await _reject(websocket, "bad_start")
        return
    token = str(start.get("token") or "")
    language = str(start.get("language") or "en")
    if start.get("type") != "start" or not token:
        await _reject(websocket, "bad_start")
        return

    backend = BackendClient(settings, token)
    try:
        try:
            context = await backend.fetch_context(include_transcript=True)
        except BackendError as exc:
            if exc.status_code >= 500:
                logger.error(f"Backend error {exc.status_code}: {exc.detail}")
                await _reject(websocket, "backend_unavailable", code=4503)
            else:
                await _reject(websocket, "not_allowed", detail=exc.detail, status=exc.status_code)
            return
        except Exception as exc:
            logger.error(f"Backend unreachable: {exc}")
            await _reject(websocket, "backend_unavailable", code=4503)
            return

        allowed_languages = [lang for lang in context.get("languages") or LANGUAGES if lang in LANGUAGES]
        if language not in allowed_languages:
            await _reject(websocket, "language_not_allowed", languages=allowed_languages)
            return

        if _sessions.locked():
            await _reject(websocket, "busy", code=4429)
            return

        async with _sessions:
            _active_sessions += 1
            logger.info(f"Interview session started (candidate {context.get('candidate_id')}, {language})")
            try:
                await run_interview(websocket, backend=backend, context=context, language=language, settings=settings)
            except Exception as exc:
                logger.exception(f"Interview session crashed: {exc}")
            finally:
                _active_sessions -= 1
                logger.info(f"Interview session ended (candidate {context.get('candidate_id')})")
    finally:
        await backend.close()
