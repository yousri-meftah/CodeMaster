import json
from datetime import datetime, timedelta, timezone

from pipecat.frames.frames import (
    InputAudioRawFrame,
    InputTransportMessageFrame,
    InterruptionFrame,
    OutputAudioRawFrame,
    OutputTransportMessageUrgentFrame,
)
from pipecat.processors.frame_processor import FrameProcessorSetup

from app.config import AgentSettings
from app.evaluation import parse_evaluation
from app.prompts import build_evaluation_messages, build_system_prompt, opening_request
from app.serializer import CodeMasterSerializer

NOW = datetime(2026, 12, 4, 12, 0, tzinfo=timezone.utc)

CONTEXT = {
    "title": "Backend Screening",
    "role": "Backend developer",
    "topics": ["REST APIs", "SQL"],
    "questions": ["Tell me about a bug you fixed.", "Why this role?"],
    "instructions": "Ask about trade-offs.",
    "duration_minutes": 20,
    "expires_at": (NOW + timedelta(minutes=30)).isoformat(),
}


def test_prompt_includes_role_topics_time_and_recruiter_instructions():
    prompt = build_system_prompt(CONTEXT, "en", now=NOW)
    assert "Backend Screening" in prompt
    assert "Backend developer" in prompt
    assert "REST APIs; SQL" in prompt
    assert "Q1: Tell me about a bug you fixed. | Q2: Why this role?" in prompt
    assert "roughly 5 minutes per question or topic" in prompt
    assert "Ask about trade-offs." in prompt
    assert "About 30 minutes remain" in prompt
    assert "Speak English." in prompt


def test_prompt_language_rules_and_opening():
    assert "Derja" in build_system_prompt(CONTEXT, "ar", now=NOW)
    assert "vouvoie" in build_system_prompt(CONTEXT, "fr", now=NOW)
    assert "20 minutes" in opening_request(CONTEXT, "en")
    assert "20" in opening_request(CONTEXT, "ar")


def test_evaluation_messages_wrap_transcript():
    messages = build_evaluation_messages(CONTEXT, [("interviewer", "Tell me about REST."), ("candidate", "It uses verbs.")])
    assert messages[0]["role"] == "system"
    expected = "<transcript>" + chr(10) + "Interviewer: Tell me about REST." + chr(10) + "Candidate: It uses verbs." + chr(10) + "</transcript>"
    assert expected in messages[1]["content"]


def test_parse_evaluation_normalizes_model_output():
    raw = 'Sure! {"summary": "Good.", "strengths": ["APIs", ""], "weaknesses": "none", '
    raw += '"topics": [{"topic": "rest apis", "score": 7, "comment": "ok"}], "overall_score": "3.6"}'
    result = parse_evaluation(raw, ["REST APIs", "SQL"])
    assert result["overall_score"] == 4
    assert result["strengths"] == ["APIs"]
    assert result["weaknesses"] == []
    assert result["topics"][0] == {"topic": "REST APIs", "score": 5, "comment": "ok"}
    assert result["topics"][1]["score"] == 1 and "Not discussed" in result["topics"][1]["comment"]
    assert parse_evaluation("no json here", ["SQL"]) is None
    assert parse_evaluation('{"summary": ""}', ["SQL"]) is None


def test_settings_pick_per_language_models():
    settings = AgentSettings(_env_file=None, TTS_VOICE_FR="ff_siwis", TTS_SAMPLE_RATE_AR=22050)
    assert settings.tts_voice("fr")[1] == "ff_siwis"
    assert settings.tts_voice("ar")[2] == 22050
    assert settings.stt_model("en")
    assert AgentSettings(_env_file=None, ALLOWED_ORIGINS="https://a.com, https://b.com").allowed_origins() == [
        "https://a.com",
        "https://b.com",
    ]


async def _serializer():
    serializer = CodeMasterSerializer()
    await serializer.setup(
        FrameProcessorSetup(
            clock=None, task_manager=None, pipeline_worker=None, audio_in_sample_rate=16000, audio_out_sample_rate=24000
        )
    )
    return serializer


async def test_serializer_audio_in_and_control_messages():
    serializer = await _serializer()
    frame = await serializer.deserialize(b"\x00\x01" * 320)
    assert isinstance(frame, InputAudioRawFrame)
    assert frame.sample_rate == 16000
    assert len(frame.audio) == 640

    message = await serializer.deserialize(json.dumps({"type": "ping"}))
    assert isinstance(message, InputTransportMessageFrame)
    assert message.message == {"type": "ping"}
    assert await serializer.deserialize("not json") is None
    assert await serializer.deserialize(b"") is None


async def test_serializer_audio_out_interrupt_and_events():
    serializer = await _serializer()
    out = await serializer.serialize(OutputAudioRawFrame(audio=b"\x00\x00" * 480, sample_rate=24000, num_channels=1))
    assert isinstance(out, bytes) and len(out) > 0
    assert json.loads(await serializer.serialize(InterruptionFrame())) == {"type": "interrupt"}
    event = await serializer.serialize(OutputTransportMessageUrgentFrame(message={"type": "state", "state": "speaking"}))
    assert json.loads(event) == {"type": "state", "state": "speaking"}


def test_llm_sends_reasoning_effort_only_when_configured():
    from app.bot import build_llm

    llm = build_llm(AgentSettings(_env_file=None, LLM_REASONING_EFFORT="none"))
    assert llm._settings.extra == {"reasoning_effort": "none"}
    assert build_llm(AgentSettings(_env_file=None, LLM_REASONING_EFFORT=""))._settings.extra == {}


def test_stt_drops_whisper_noise_hallucinations():
    from app.stt import clean_transcript, confident_text

    assert clean_transcript("Thank you. Thank you very much.") == ""
    assert clean_transcript("Thank you. Yes, but what are the questions? Thank you.") == "Yes, but what are the questions?"
    assert clean_transcript("I use a cache. I use a cache. It is fast.") == "I use a cache. It is fast."
    payload = {"segments": [
        {"text": " I would index the column.", "no_speech_prob": 0.1, "avg_logprob": -0.3, "compression_ratio": 1.2},
        {"text": " Thank you.", "no_speech_prob": 0.9, "avg_logprob": -0.2, "compression_ratio": 1.0},
        {"text": " sorry sorry sorry", "no_speech_prob": 0.1, "avg_logprob": -0.2, "compression_ratio": 3.1},
    ]}
    assert confident_text(payload) == "I would index the column."
    assert confident_text({"text": "plain"}) == "plain"
