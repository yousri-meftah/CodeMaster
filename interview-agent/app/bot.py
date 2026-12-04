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
from pipecat.turns.user_mute import MuteUntilFirstBotCompleteUserMuteStrategy
from pipecat.turns.user_start import MinWordsUserTurnStartStrategy
from pipecat.turns.user_turn_strategies import UserTurnStrategies

from app.backend import BackendClient, BackendError
from app.config import AgentSettings
from app.evaluation import generate_evaluation
from app.prompts import (
    CLOSING_REQUEST,
    IDLE_REQUEST,
    RESUME_REQUEST,
    WRAP_UP_REQUEST,
    build_system_prompt,
    opening_request,
)
from app.stt import SpeachesSTTService
from app.serializer import WIRE_IN_SAMPLE_RATE, WIRE_OUT_SAMPLE_RATE, CodeMasterSerializer
from app.tts import SpeachesTTSService


def _event(payload: dict) -> OutputTransportMessageUrgentFrame:
    return OutputTransportMessageUrgentFrame(message=payload)


# Evaluations run after the call, detached from the WebSocket handler; keep references here.
_background_tasks: set[asyncio.Task] = set()


def trim_history(context: LLMContext, max_history: int) -> None:
    """Keep the system prompt and the last max_history messages, so long interviews stay fast.

    The cut never starts on an assistant message, so the history always opens with the
    candidate (or an instruction). The evaluation uses the full transcript, not this context.
    """
    messages = context.messages
    system = [m for m in messages[:1] if m.get("role") == "system"]
    rest = messages[len(system):]
    if max_history <= 0 or len(rest) <= max_history:
        return
    rest = rest[-max_history:]
    while rest and rest[0].get("role") == "assistant":
        rest = rest[1:]
    context.set_messages(system + rest)


class ContextRefresher(FrameProcessor):
    """Before every LLM call, rewrite the system prompt (it carries the remaining time)."""

    def __init__(self, backend: BackendClient, language: str, max_age: float, max_history: int):
        super().__init__()
        self._backend = backend
        self._language = language
        self._max_age = max_age
        self._max_history = max_history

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
            trim_history(frame.context, self._max_history)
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


def _seconds_left(context: dict) -> float | None:
    expires_at = context.get("expires_at")
    if not expires_at:
        return None
    try:
        expires = datetime.fromisoformat(str(expires_at).replace("Z", "+00:00"))
    except ValueError:
        return None
    if expires.tzinfo is None:
        expires = expires.replace(tzinfo=timezone.utc)
    return (expires - datetime.now(timezone.utc)).total_seconds()


def _session_timeout_seconds(context: dict, settings: AgentSettings) -> int:
    cap = settings.MAX_SESSION_MINUTES * 60
    left = _seconds_left(context)
    if left is None:
        return cap
    return max(60, min(cap, int(left) + 60))


def _instruction(text: str) -> LLMMessagesAppendFrame:
    return LLMMessagesAppendFrame(messages=[{"role": "user", "content": text}], run_llm=True)


async def _evaluate_and_save(
    settings: AgentSettings, token: str, context: dict, conversation: list[tuple[str, str]], language: str
) -> None:
    try:
        evaluation = await generate_evaluation(settings, context, conversation)
        if not evaluation:
            return
        backend = BackendClient(settings, token)
        try:
            if await backend.save_evaluation(evaluation, language):
                logger.info(f"Evaluation saved (candidate {context.get('candidate_id')})")
        finally:
            await backend.close()
    except Exception as exc:  # never let a background task crash loudly
        logger.exception(f"Evaluation failed: {exc}")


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

    stt = SpeachesSTTService(
        api_key=settings.SPEACHES_API_KEY,
        base_url=settings.SPEACHES_URL,
        language_code=language,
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

    # Earlier turns from this interview (after a reconnect) seed the conversation.
    conversation: list[tuple[str, str]] = [
        (turn["role"], turn["text"]) for turn in context.get("transcript") or [] if turn.get("text")
    ]
    messages = [{"role": "system", "content": build_system_prompt(context, language)}]
    messages += [
        {"role": "assistant" if role == "interviewer" else "user", "content": text} for role, text in conversation
    ]
    llm_context = LLMContext(messages=messages)
    aggregators = LLMContextAggregatorPair(
        llm_context,
        user_params=LLMUserAggregatorParams(
            # Short VAD stop; the smart-turn model (Pipecat's default stop
            # strategy) decides whether the candidate actually finished.
            vad_analyzer=SileroVADAnalyzer(params=VADParams(confidence=0.75, start_secs=0.3, stop_secs=0.2)),
            user_idle_timeout=settings.IDLE_CHECKIN_SECONDS,
            # A turn starts on transcribed words, not raw sound: noise and a stray word
            # no longer cut the interviewer off. While it talks, a few words are needed.
            user_turn_strategies=UserTurnStrategies(
                start=[MinWordsUserTurnStartStrategy(min_words=settings.INTERRUPT_MIN_WORDS)]
            ),
            # The opening greeting always plays in full.
            user_mute_strategies=[MuteUntilFirstBotCompleteUserMuteStrategy()],
        ),
    )

    pipeline = Pipeline(
        [
            transport.input(),
            stt,
            aggregators.user(),
            ContextRefresher(backend, language, settings.CONTEXT_REFRESH_SECONDS, settings.LLM_MAX_HISTORY_MESSAGES),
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
    closing = False
    ended = False
    pending_saves: set[asyncio.Task] = set()
    timers: list[asyncio.Task] = []

    async def send_ended() -> None:
        nonlocal ended
        if ended:
            return
        ended = True
        await task.queue_frame(_event({"type": "ended"}))

    async def run_clock() -> None:
        """Wrap up shortly before the end, then say goodbye and tell the browser the interview is over."""
        nonlocal closing
        left = _seconds_left(context)
        logger.info(f"Interview clock: {left} seconds left")
        if left is None:
            return
        wrap_at = left - settings.WRAP_UP_SECONDS_BEFORE_END
        close_at = left - settings.CLOSING_SECONDS_BEFORE_END
        if wrap_at > 0:
            await asyncio.sleep(wrap_at)
            logger.info("Interview clock: wrapping up")
            await task.queue_frame(LLMMessagesAppendFrame(messages=[{"role": "user", "content": WRAP_UP_REQUEST[language]}]))
            close_at -= wrap_at
        if close_at > 0:
            await asyncio.sleep(close_at)
        closing = True
        logger.info("Interview clock: time is up, closing")
        await task.queue_frame(_instruction(CLOSING_REQUEST[language]))
        # If the goodbye never finishes (e.g. TTS failure), end anyway.
        await asyncio.sleep(max(5, settings.CLOSING_SECONDS_BEFORE_END - 3))
        await send_ended()

    def save_in_background(role: str, text: str) -> None:
        save = asyncio.create_task(backend.save_turn(role, text, language))
        pending_saves.add(save)
        save.add_done_callback(pending_saves.discard)

    @transport.event_handler("on_client_connected")
    async def on_client_connected(_transport, _ws):
        first = RESUME_REQUEST[language] if conversation else opening_request(context, language)
        await task.queue_frames([_event({"type": "ready", "language": language}), _instruction(first)])
        timers.append(asyncio.create_task(run_clock()))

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
            conversation.append(("candidate", text))
            await task.queue_frame(_event({"type": "transcript", "role": "candidate", "text": text}))
            save_in_background("candidate", text)

    @aggregators.user().event_handler("on_user_turn_idle")
    async def on_user_turn_idle(_aggregator):
        nonlocal checked_in_since_last_turn
        if checked_in_since_last_turn or closing:
            return
        checked_in_since_last_turn = True
        await task.queue_frame(_instruction(IDLE_REQUEST[language]))

    @aggregators.assistant().event_handler("on_assistant_turn_stopped")
    async def on_assistant_turn_stopped(_aggregator, message):
        text = (message.content or "").strip()
        if text:
            conversation.append(("interviewer", text))
            await task.queue_frame(
                _event({"type": "transcript", "role": "interviewer", "text": text, "interrupted": message.interrupted})
            )
            save_in_background("interviewer", text)
        if closing and text:
            await send_ended()

    try:
        await PipelineRunner(handle_sigint=False).run(task)
    finally:
        for timer in timers:
            timer.cancel()
        if pending_saves:
            await asyncio.gather(*pending_saves, return_exceptions=True)
        if settings.EVALUATION_ENABLED:
            job = asyncio.create_task(
                _evaluate_and_save(settings, backend.token, context, list(conversation), language)
            )
            _background_tasks.add(job)
            job.add_done_callback(_background_tasks.discard)
