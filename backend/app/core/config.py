from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    app_name: str = "AI Customer Support System"
    secret_key: str = "development-secret-change-me"
    access_token_expire_minutes: int = 1440
    database_url: str = "sqlite:///./support.db"
    redis_url: str = "redis://localhost:6379/0"
    gemini_api_key: str = ""
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

settings = Settings()
