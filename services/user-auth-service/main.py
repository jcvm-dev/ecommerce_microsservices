from fastapi import FastAPI
from contextlib import asynccontextmanager
from app.db.init_db import init_db
from app.api.v1.api import api_router
import asyncpg
import asyncio
from app.core.config import settings


async def wait_for_db(retries: int = 10, delay: float = 3.0):
    url = settings.DATABASE_URL.replace("+asyncpg", "")
    for attempt in range(1, retries + 1):
        try:
            conn = await asyncpg.connect(url)
            await conn.close()
            print("✅ Database connection successful")
            return
        except Exception as e:
            print(f"⏳ DB not ready (attempt {attempt}/{retries}): {e}")
            if attempt < retries:
                await asyncio.sleep(delay)
    raise RuntimeError("Could not connect to database after multiple retries")


@asynccontextmanager
async def lifespan(app: FastAPI):
    await wait_for_db()
    await init_db()
    yield


app = FastAPI(
    title="FastAPI Auth and User Management",
    description="API para autenticação e gerenciamento de usuários com PostgreSQL.",
    version="1.0.0",
    lifespan=lifespan,
)


# Health check endpoint
@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "service": "user-auth-service",
        "database": "connected"
    }


@app.get("/")
async def root():
    return {"message": "User Auth Service is running"}


app.include_router(api_router)