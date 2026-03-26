from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
import os
import time

from sqlalchemy import create_engine, text, Column, String, Float, Integer, DateTime, ForeignKey
from sqlalchemy.orm import sessionmaker, DeclarativeBase, relationship
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.exc import OperationalError
from datetime import datetime

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://user:password@postgres:5432/ecommerce_db")

engine = None
SessionLocal = None


class Base(DeclarativeBase):
    pass


class OrderItemModel(Base):
    __tablename__ = "order_items"

    id = Column(Integer, primary_key=True, autoincrement=True)
    order_id = Column(PG_UUID(as_uuid=True), ForeignKey("orders.id", ondelete="CASCADE"), nullable=False)
    product_id = Column(String, nullable=False)
    quantity = Column(Integer, nullable=False)
    price = Column(Float, nullable=False)


class OrderModel(Base):
    __tablename__ = "orders"

    id = Column(PG_UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(String, nullable=False)
    total_amount = Column(Float, nullable=False)
    status = Column(String, nullable=False, default="PENDING")
    created_at = Column(DateTime, default=datetime.utcnow)
    items = relationship("OrderItemModel", cascade="all, delete-orphan")


def connect_with_retry():
    global engine, SessionLocal
    for attempt in range(1, 11):
        try:
            eng = create_engine(DATABASE_URL)
            with eng.connect():
                pass
            engine = eng
            SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
            print("✅ Database connection successful")
            return
        except OperationalError as e:
            print(f"⏳ DB not ready (attempt {attempt}/10): {e}")
            if attempt < 10:
                time.sleep(3)
    raise RuntimeError("Could not connect to database after multiple retries")


@asynccontextmanager
async def lifespan(app: FastAPI):
    connect_with_retry()
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(lifespan=lifespan)


@app.get("/health")
def health():
    db = SessionLocal()
    try:
        db.execute(text("SELECT 1"))
        db_status = "connected"
    except Exception:
        db_status = "unavailable"
    finally:
        db.close()
    return {"status": "healthy", "service": "order-service", "database": db_status}


# ── Schemas ──────────────────────────────────────────────────────────────────

class OrderItem(BaseModel):
    product_id: str
    quantity: int = Field(gt=0)
    price: float = Field(gt=0)


class Order(BaseModel):
    id: Optional[str] = None
    user_id: str
    items: List[OrderItem]
    total_amount: float
    status: str = "PENDING"


# ── Endpoints ─────────────────────────────────────────────────────────────────

@app.get("/orders", response_model=List[Order])
def get_orders():
    db = SessionLocal()
    try:
        orders = db.query(OrderModel).all()
        return [
            Order(
                id=str(o.id),
                user_id=o.user_id,
                items=[OrderItem(product_id=i.product_id, quantity=i.quantity, price=i.price) for i in o.items],
                total_amount=o.total_amount,
                status=o.status,
            )
            for o in orders
        ]
    finally:
        db.close()


@app.post("/orders", response_model=Order, status_code=201)
def create_order(order_data: Order):
    db = SessionLocal()
    try:
        total = sum(item.quantity * item.price for item in order_data.items)
        new_order = OrderModel(
            id=uuid.uuid4(),
            user_id=order_data.user_id,
            total_amount=total,
            status="PROCESSING",
            items=[
                OrderItemModel(product_id=i.product_id, quantity=i.quantity, price=i.price)
                for i in order_data.items
            ],
        )
        db.add(new_order)
        db.commit()
        db.refresh(new_order)
        return Order(
            id=str(new_order.id),
            user_id=new_order.user_id,
            items=[OrderItem(product_id=i.product_id, quantity=i.quantity, price=i.price) for i in new_order.items],
            total_amount=new_order.total_amount,
            status=new_order.status,
        )
    finally:
        db.close()


@app.get("/orders/{order_id}", response_model=Order)
def get_order(order_id: str):
    db = SessionLocal()
    try:
        order = db.query(OrderModel).filter(OrderModel.id == uuid.UUID(order_id)).first()
        if not order:
            raise HTTPException(status_code=404, detail="Order not found")
        return Order(
            id=str(order.id),
            user_id=order.user_id,
            items=[OrderItem(product_id=i.product_id, quantity=i.quantity, price=i.price) for i in order.items],
            total_amount=order.total_amount,
            status=order.status,
        )
    finally:
        db.close()


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
