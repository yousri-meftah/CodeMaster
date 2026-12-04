"""Configuration for the interview-agent service, read from environment variables."""

from pydantic_settings import BaseSettings, SettingsConfigDict

LANGUAGES = ("en", "fr", "ar")


class AgentSettings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # CodeMaster backend (internal Docker URL) and the shared secret it expects.
    BACKEND_URL: str = "http://backend:8000"
    INTERVIEW_AGENT_SECRET: str = ""

    # speaches: OpenAI-compatible speech-to-text and text-to-speech.
    SPEACHES_URL: str = "http://speaches:8000/v1"
    SPEACHES_API_KEY: str = "not-needed"

    STT_MODEL_EN: str = "deepdml/faster-whisper-large-v3-turbo-ct2"
    STT_MODEL_FR: str = "deepdml/faster-whisper-large-v3-turbo-ct2"
    STT_MODEL_AR: str = "deepdml/faster-whisper-large-v3-turbo-ct2"

    TTS_MODEL_EN: str = "speaches-ai/Kokoro-82M-v1.0-ONNX"
    TTS_VOICE_EN: str = "af_heart"
    TTS_SAMPLE_RATE_EN: int = 24000
    TTS_MODEL_FR: str = "speaches-ai/Kokoro-82M-v1.0-ONNX"
    TTS_VOICE_FR: str = "ff_siwis"
    TTS_SAMPLE_RATE_FR: int = 24000
    TTS_MODEL_AR: str = "speaches-ai/piper-ar_JO-kareem-medium"
    TTS_VOICE_AR: str = "kareem"
    TTS_SAMPLE_RATE_AR: int = 22050

    # Any OpenAI-compatible chat endpoint: the homelab model or Gemini
    # (https://generativelanguage.googleapis.com/v1beta/openai/).
    LLM_BASE_URL: str = "http://host.docker.internal:11434/v1"
    LLM_API_KEY: str = "not-needed"
    LLM_MODEL: str = "qwen3.5:9b"
    # Sent as the request's reasoning_effort when set. "none" turns thinking off for
    # reasoning models such as qwen3.5; with thinking on, short replies come back empty.
    LLM_REASONING_EFFORT: str = "none"
    LLM_TEMPERATURE: float = 0.6
    LLM_MAX_TOKENS: int = 300
    # Messages kept in the LLM context besides the system prompt. Older ones are dropped
    # so a long interview fits a small context window; 0 keeps everything.
    LLM_MAX_HISTORY_MESSAGES: int = 40
    # Load the speech and language models when the agent starts, so the first
    # candidate does not wait for a cold start.
    WARMUP_ENABLED: bool = True

    # Session behaviour.
    MAX_CONCURRENT_SESSIONS: int = 3
    MAX_SESSION_MINUTES: int = 120
    # Seconds of candidate silence before the interviewer checks in once.
    IDLE_CHECKIN_SECONDS: float = 30.0
    # Words the candidate must say to interrupt the interviewer while it is talking.
    INTERRUPT_MIN_WORDS: int = 3
    # How long a fetched interview context stays fresh (it carries the remaining time).
    CONTEXT_REFRESH_SECONDS: float = 30.0
    # Before the end of the interview: when to start wrapping up, and when to say goodbye.
    WRAP_UP_SECONDS_BEFORE_END: int = 120
    CLOSING_SECONDS_BEFORE_END: int = 25
    # Write an evaluation for the recruiter when the call ends.
    EVALUATION_ENABLED: bool = True
    # Comma-separated browser origins allowed to open the WebSocket. Empty allows all.
    ALLOWED_ORIGINS: str = ""

    def stt_model(self, language: str) -> str:
        return getattr(self, f"STT_MODEL_{language.upper()}")

    def tts_voice(self, language: str) -> tuple[str, str, int]:
        key = language.upper()
        return (
            getattr(self, f"TTS_MODEL_{key}"),
            getattr(self, f"TTS_VOICE_{key}"),
            getattr(self, f"TTS_SAMPLE_RATE_{key}"),
        )

    def allowed_origins(self) -> list[str]:
        return [origin.strip() for origin in self.ALLOWED_ORIGINS.split(",") if origin.strip()]


settings = AgentSettings()
