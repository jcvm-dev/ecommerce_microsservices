import uuid

from sqlalchemy import select

from app.core.security import get_password_hash
from app.db.session import AsyncSessionLocal
from app.models.user import User

MOCK_USERS = [
    {"email": "admin@ecommerce.com", "name": "Admin",        "password": "admin123"},
    {"email": "joao@email.com",      "name": "João Silva",   "password": "senha123"},
    {"email": "maria@email.com",     "name": "Maria Santos", "password": "senha123"},
]


async def init_db() -> None:
    await seed_users()


async def seed_users() -> None:
    async with AsyncSessionLocal() as session:
        for data in MOCK_USERS:
            result = await session.execute(select(User).where(User.email == data["email"]))
            if result.scalar_one_or_none() is None:
                session.add(User(
                    id=uuid.uuid4(),
                    email=data["email"],
                    name=data["name"],
                    hashed_password=get_password_hash(data["password"]),
                    is_active=True,
                ))
        await session.commit()
    print("✅ Mock users seeded")
