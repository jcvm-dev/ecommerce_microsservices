from fastapi import FastAPI
from contextlib import asynccontextmanager
from app.db.init_db import init_db
from app.api.v1.api import api_router
import asyncpg
from app.core.config import settings


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Tentar conectar ao banco antes de inicializar
    try:
        # Testar conexão básica
        conn = await asyncpg.connect(settings.DATABASE_URL.replace("+asyncpg", ""))
        await conn.close()
        print("✅ Database connection successful")
    except Exception as e:
        print(f"❌ Database connection failed: {e}")
        raise

    # Inicializar banco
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