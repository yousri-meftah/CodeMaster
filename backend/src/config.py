from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parent.parent
ENV_DIR = BASE_DIR / "envs"


class BaseConfig(BaseSettings):
    """
    Base configuration class which loads environment variables from .env files.
    """

    model_config = SettingsConfigDict(
        env_file=(
            str(ENV_DIR / "backend.env"),
            str(ENV_DIR / "pg.env"),
        ),
    )


class PostgresConfig(BaseConfig):
    POSTGRES_URL: str
    POSTGRES_DB: str
    POSTGRES_USER: str
    POSTGRES_PASSWORD: str
    POSTGRES_HOST: str




class JwtConfig(BaseConfig):
    SECRET_KEY: str
    JWT_ALGORITHM: str
    JWT_EXPIRATION_MINUETS: int
    ACCESS_TOKEN_EXPIRES_MINUTES: int = 15
    REFRESH_TOKEN_EXPIRES_DAYS: int = 14
    JWT_ISSUER: str = "codemaster-backend"
    JWT_AUDIENCE: str = "codemaster-web"
    ACCESS_TOKEN_COOKIE_NAME: str = "access_token"
    REFRESH_TOKEN_COOKIE_NAME: str = "refresh_token"
    AUTH_COOKIE_SECURE: bool = False
    AUTH_COOKIE_SAMESITE: str = "strict"
    AUTH_COOKIE_DOMAIN: str | None = None
    AUTH_COOKIE_PATH: str = "/"
    CODE_EXPIRATION_MINUTES : int


class MailConfig(BaseConfig):
    MAIL_USERNAME: str
    MAIL_PASSWORD: str
    MAIL_FROM: str
    MAIL_PORT: str
    MAIL_SERVER: str
    MAIL_FROM_NAME: str
    MAIL_SEND_ENABLED: bool = True
    INTERVIEW_PUBLIC_BASE_URL: str = "http://localhost:5173"
    INTERVIEW_INVITE_RESEND_COOLDOWN_MINUTES: int = 30


class OAuthConfig(BaseConfig):
    OAUTH_FRONTEND_CALLBACK_PATH: str = "/auth/callback"
    OAUTH_FRONTEND_BASE_URL: str = "http://localhost:5173"
    OAUTH_BACKEND_BASE_URL: str = "http://localhost:8000"
    GOOGLE_OAUTH_CLIENT_ID: str = ""
    GOOGLE_OAUTH_CLIENT_SECRET: str = ""
    GITHUB_OAUTH_CLIENT_ID: str = ""
    GITHUB_OAUTH_CLIENT_SECRET: str = ""


class UploadConfig(BaseConfig):
    INTERVIEW_MEDIA_UPLOAD_ROOT: str = str(BASE_DIR / "uploads")
    R2_ACCOUNT_ID: str = ""
    R2_BUCKET: str = ""
    R2_ACCESS_KEY_ID: str = ""
    R2_SECRET_ACCESS_KEY: str = ""
    R2_ENDPOINT_URL: str = ""
    R2_REGION: str = "auto"
    R2_PRESIGNED_URL_TTL_SECONDS: int = 3600

class RedisConfig(BaseConfig):
    REDIS_URL : str = "redis://localhost:6379/0"


class PistonConfig(BaseConfig):
    PISTON_URL: str = "http://host.docker.internal:2000/api/v2"
    PISTON_TIMEOUT_SECONDS: int = 15
    EXECUTION_MAX_WORKERS: int = 10


class AlgoConfig(BaseConfig):
    ALGO_COMPILER_JAR: str = "/opt/algo/algo-compiler-1.6.0.jar"
    JAVA_BIN: str = "java"


class RateLimitConfig(BaseConfig):
    RATE_LIMIT_ENABLED: bool = True
    RATE_LIMIT_AUTH_LOGIN: str = "10/minute"
    RATE_LIMIT_AUTH_REGISTER: str = "5/minute"
    RATE_LIMIT_SUBMISSION_RUN: str = "12/minute"
    RATE_LIMIT_SUBMISSION_SUBMIT: str = "6/minute"


class AdminBootstrapConfig(BaseConfig):
    ADMIN_BOOTSTRAP_ENABLED: bool = True
    ADMIN_EMAIL: str = ""
    ADMIN_PASSWORD: str = ""
    ADMIN_NAME: str = "Administrator"


class InterviewAgentConfig(BaseConfig):
    # Shared secret the interview-agent service sends in X-Agent-Secret.
    # Empty disables the internal agent endpoints.
    INTERVIEW_AGENT_SECRET: str = ""


class Settings(
    PostgresConfig,
    JwtConfig,
    MailConfig,
    OAuthConfig,
    UploadConfig,
    RedisConfig,
    PistonConfig,
    AlgoConfig,
    RateLimitConfig,
    AdminBootstrapConfig,
    InterviewAgentConfig,
):
    pass


settings: Settings = Settings()
