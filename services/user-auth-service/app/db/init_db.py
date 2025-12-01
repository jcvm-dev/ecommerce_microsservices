from sqlalchemy.ext.asyncio import AsyncSession
from app.db.session import engine
from app.models.base import Base
from app.models.user import User

async def init_db() -> None:
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
