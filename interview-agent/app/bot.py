"""One live interview: the Pipecat pipeline for a single candidate's WebSocket."""

import asyncio
from datetime import datetime, timezone

from fastapi import WebSocket
from loguru import logger

from pipecat.audio.vad.silero import SileroVADAnalyzer
from pipecat.audio.vad.vad_analyzer import VADParams
from pipecat.frames.frames import (
    BotStartedSpeakingFrame,
    BotStoppedSpeakingFrame,
    Frame,
    LLMContextFrame,
    LLMMessagesAppendFrame,
    OutputTransportMessageUrgentFrame,
    TTSTextFrame,
    UserStartedSpeakingFrame,
    UserStoppedSpeakingFrame,
)
from pipecat.pipeline.pipeline import Pipeline
from pipecat.pipeline.runner import PipelineRunner
from pipecat.pipeline.task import PipelineParams, PipelineTask
from pipecat.processors.aggregators.llm_context import LLMContext
from pipecat.processors.aggregators.llm_response_universal import (
    LLMContextAggregatorPair,
    LLMUserAggregatorParams,
)
from pipecat.processors.frame_processor import FrameDirection, FrameProcessor
from pipecat.services.openai.llm import OpenAILLMService
from pipecat.services.openai.stt import OpenAISTTService
from pipecat.transcriptions.language import Language
from pipecat.transports.websocket.fastapi import FastAPIWebsocketParams, FastAPIWebsocketTransport

from app.backend import BackendClient, BackendError
from app.config import AgentSettings
from app.prompts import IDLE_REQUEST, OPENING_REQUEST, build_system_prompt
from app.serializer import WIRE_IN_SAMPLE_RATE, WIRE_OUT_SAMPLE_RATE, CodeMasterSerializer
from app.tts import SpeachesTTSService


def _event(payload: dict) -> OutputTransportMessageUrgentFrame:
    return OutputTransportMessageUrgentFrame(message=payload)


class ContextRefresher(FrameProcessor):
    """Before every LLM call, rewrite the system prompt with the candidate's latest code."""

    def __init__(self, backend: BackendClient, language: str, max_age: float):
        super().__init__()
        self._backend = backend
        self._language = language
        self._max_age = max_age

    async def process_frame(self, frame: Frame, direction: FrameDirection):
        await super().process_frame(frame, direction)
        if isinstance(frame, LLMContextFrame) and direction == FrameDirection.DOWNSTREAM:
            try:
                ctx = await self._backend.fetch_context(max_age=self._max_age)
                messages = frame.context.messages
                if messages and messages[0].get("role") == "system":
                    messages[0]["content"] = build_system_prompt(ctx, self._language)
            except (BackendError, Exception) as exc:  # keep the previous prompt and carry on
                logger.warning(f"Context refresh failed, using previous prompt: {exc}")
        await self.push_frame(frame, direction)


class StateReporter(FrameProcessor):
    """Tells the browser who is talking, and streams the interviewer's sentences as captions.

    Sits just before the output transport: user frames pass it going downstream,
    bot speaking frames pass it going upstream from the output transport.
    """

    async def process_frame(self, frame: Frame, direction: FrameDirection):
        await super().process_frame(frame, direction)
        event = None
        if isinstance(frame, UserStartedSpeakingFrame):
            event = {"type": "state", "state": "user_speaking"}
        elif isinstance(frame, UserStoppedSpeakingFrame):
            event = {"type": "state", "state": "thinking"}
        elif isinstance(frame, BotStartedSpeakingFrame):
            event = {"type": "state", "state": "speaking"}
        elif isinstance(frame, BotStoppedSpeakingFrame):
            event = {"type": "state", "state": "listening"}
        elif isinstance(frame, TTSTextFrame) and frame.text.strip():
            event = {"type": "caption", "role": "interviewer", "text": frame.text}
        await self.push_frame(frame, direction)
        if event:
            await self.push_frame(_event(event), FrameDirection.DOWNSTREAM)


def build_llm(settings: AgentSettings) -> OpenAILLMService:
    extra = {"reasoning_effort": settings.LLM_REASONING_EFFORT} if settings.LLM_REASONING_EFFORT else {}
    return OpenAILLMService(
        api_key=settings.LLM_API_KEY,
        base_url=settings.LLM_BASE_URL,
        settings=OpenAILLMService.Settings(
            model=settings.LLM_MODEL,
            temperature=settings.LLM_TEMPERATURE,
            max_tokens=settings.LLM_MAX_TOKENS,
            extra=extra,
        ),
    )


def _session_timeout_seconds(context: dict, settings: AgentSettings) -> int:
    cap = settings.MAX_SESSION_MINUTES * 60
    expires_at = context.get("expires_at")
    if not expires_at:
        return cap
    try:
        expires = datetime.fromisoformat(str(expires_at).replace("Z", "+00:00"))
        if expires.tzinfo is None:
            expires = expires.replace(tzinfo=timezone.utc)
    except ValueError:
        return cap
    remaining = int((expires - datetime.now(timezone.utc)).total_seconds()) + 60
    return max(60, min(cap, remaining))


async def run_interview(
    websocket: WebSocket,
    *,
    backend: BackendClient,
    context: dict,
    language: str,
    settings: AgentSettings,
) -> None:
    transport = FastAPIWebsocketTransport(
        websocket=websocket,
        params=FastAPIWebsocketParams(
            audio_in_enabled=True,
            audio_out_enabled=True,
            audio_in_sample_rate=WIRE_IN_SAMPLE_RATE,
            audio_out_sample_rate=WIRE_OUT_SAMPLE_RATE,
            serializer=CodeMasterSerializer(),
            session_timeout=_session_timeout_seconds(context, settings),
            allowed_origins=[],  # origin is checked in main.py before the pipeline starts
        ),
    )

    stt = OpenAISTTService(
        api_key=settings.SPEACHES_API_KEY,
        base_url=settings.SPEACHES_URL,
        settings=OpenAISTTService.Settings(model=settings.stt_model(language), language=Language(language)),
    )
    tts_model, tts_voice, tts_rate = settings.tts_voice(language)
    tts = SpeachesTTSService(
        base_url=settings.SPEACHES_URL,
        api_key=settings.SPEACHES_API_KEY,
        model=tts_model,
        voice=tts_voice,
        sample_rate=tts_rate,
    )
    llm = build_llm(settings)

    llm_context = LLMContext(messages=[{"role": "system", "content": build_system_prompt(context, language)}])
    aggregators = LLMContextAggregatorPair(
        llm_context,
        user_params=LLMUserAggregatorParams(
            # Short VAD stop; the smart-turn model (Pipecat's default stop
            # strategy) decides whether the candidate actually finished.
            vad_analyzer=SileroVADAnalyzer(params=VADParams(stop_secs=0.2)),
            user_idle_timeout=settings.IDLE_CHECKIN_SECONDS,
        ),
    )

    pipeline = Pipeline(
        [
            transport.input(),
            stt,
            aggregators.user(),
            ContextRefresher(backend, language, settings.CONTEXT_REFRESH_SECONDS),
            llm,
            tts,
            StateReporter(),
            transport.output(),
            aggregators.assistant(),
        ]
    )
    task = PipelineTask(
        pipeline,
        params=PipelineParams(
            audio_in_sample_rate=WIRE_IN_SAMPLE_RATE,
            audio_out_sample_rate=WIRE_OUT_SAMPLE_RATE,
        ),
    )

    checked_in_since_last_turn = False
    pending_saves: set[asyncio.Task] = set()

    def save_in_background(role: str, text: str) -> None:
        save = asyncio.create_task(backend.save_turn(role, text, language))
        pending_saves.add(save)
        save.add_done_callback(pending_saves.discard)

    @transport.event_handler("on_client_connected")
    async def on_client_connected(_transport, _ws):
        await task.queue_frames(
            [
                _event({"type": "ready", "language": language}),
                LLMMessagesAppendFrame(messages=[{"role": "user", "content": OPENING_REQUEST[language]}], run_llm=True),
            ]
        )

    @transport.event_handler("on_client_disconnected")
    async def on_client_disconnected(_transport, _ws):
        await task.cancel()

    @transport.event_handler("on_session_timeout")
    async def on_session_timeout(_transport, _ws):
        await task.cancel()

    @aggregators.user().event_handler("on_user_turn_started")
    async def on_user_turn_started(_aggregator, _strategy):
        nonlocal checked_in_since_last_turn
        checked_in_since_last_turn = False

    @aggregators.user().event_handler("on_user_turn_stopped")
    async def on_user_turn_stopped(_aggregator, _strategy, message):
        text = (message.content or "").strip()
        if text:
            await task.queue_frame(_event({"type": "transcript", "role": "candidate", "text": text}))
            save_in_background("candidate", text)

    @aggregators.user().event_handler("on_user_turn_idle")
    async def on_user_turn_idle(_aggregator):
        nonlocal checked_in_since_last_turn
        if checked_in_since_last_turn:
            return
        checked_in_since_last_turn = True
        await task.queue_frame(
            LLMMessagesAppendFrame(messages=[{"role": "user", "content": IDLE_REQUEST[language]}], run_llm=True)
        )

    @aggregators.assistant().event_handler("on_assistant_turn_stopped")
    async def on_assistant_turn_stopped(_aggregator, message):
        text = (message.content or "").strip()
        if text:
            await task.queue_frame(
                _event({"type": "transcript", "role": "interviewer", "text": text, "interrupted": message.interrupted})
            )
            save_in_background("interviewer", text)

    try:
        await PipelineRunner(handle_sigint=False).run(task)
    finally:
        if pending_saves:
            await asyncio.gather(*pending_saves, return_exceptions=True)
