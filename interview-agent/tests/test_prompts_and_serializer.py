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
from app.prompts import MAX_CODE_CHARS, build_system_prompt
from app.serializer import CodeMasterSerializer

NOW = datetime(2026, 12, 4, 12, 0, tzinfo=timezone.utc)

CONTEXT = {
    "title": "Backend Screening",
    "instructions": "Ask about complexity.",
    "expires_at": (NOW + timedelta(minutes=30)).isoformat(),
    "problems": [
        {"title": "Two Sum", "difficulty": "Easy", "description": "Find two numbers.", "constraints": "n <= 1e5",
         "code": "def solve():\n    pass", "code_language": "python"},
        {"title": "LRU Cache", "difficulty": "Medium", "description": "Design a cache.", "code": None},
    ],
}


def test_prompt_includes_problems_code_time_and_recruiter_instructions():
    prompt = build_system_prompt(CONTEXT, "en", now=NOW)
    assert "Backend Screening" in prompt
    assert "Ask about complexity." in prompt
    assert "About 30 minutes remain" in prompt
    assert "<candidate_code>\ndef solve():\n    pass\n</candidate_code>" in prompt
    assert "has not written code for this problem yet" in prompt
    assert "Speak English." in prompt


def test_prompt_language_rules_and_code_truncation():
    long_code = {**CONTEXT, "problems": [{"title": "X", "code": "a" * (MAX_CODE_CHARS + 50)}]}
    prompt = build_system_prompt(long_code, "ar", now=NOW)
    assert "Derja" in prompt
    assert "(truncated)" in prompt
    assert "a" * (MAX_CODE_CHARS + 1) not in prompt
    assert "vouvoie" in build_system_prompt(CONTEXT, "fr", now=NOW)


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
