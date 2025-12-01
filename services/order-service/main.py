from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List, Optional
import uuid

app = FastAPI()

class OrderItem(BaseModel):
    product_id: str
    quantity: int
    price: float

class Order(BaseModel):
    id: str = None
    user_id: str
    items: List[OrderItem]
    total_amount: float
    status: str = "PENDING"

# Simulação de banco de dados
orders_db = {}

@app.get("/orders", response_model=List[Order])
def get_orders():
    return list(orders_db.values())

@app.post("/orders", response_model=Order, status_code=201)
def create_order(order_data: Order):
    # Simulação de lógica de negócio:
    # 1. Validação de estoque (chamada ao Product Service - simulada)
    # 2. Cálculo do total
    # 3. Persistência no DB (simulada)

    order_id = str(uuid.uuid4())
    total = sum(item.quantity * item.price for item in order_data.items)

    new_order = Order(
        id=order_id,
        user_id=order_data.user_id,
        items=order_data.items,
        total_amount=total,
        status="PROCESSING"
    )
    orders_db[order_id] = new_order
    return new_order

@app.get("/orders/{order_id}", response_model=Order)
def get_order(order_id: str):
    if order_id not in orders_db:
        raise HTTPException(status_code=404, detail="Order not found")
    return orders_db[order_id]

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
