from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "FastAPI Auth and User Management"
    API_V1_STR: str = "/api/v1"
    SECRET_KEY: str = "default-secret-key"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 15
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    DATABASE_URL: str = "postgresql+asyncpg://user:password@postgres:5432/auth_db"

    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()
