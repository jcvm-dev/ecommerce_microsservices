from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List, Optional
import os
import redis
import json

app = FastAPI()

REDIS_HOST = os.getenv("REDIS_HOST", "redis")
REDIS_PORT = int(os.getenv("REDIS_PORT", "6379"))

r = redis.Redis(host=REDIS_HOST, port=REDIS_PORT, db=0)


@app.get("/health")
def health():
    try:
        r.ping()
        redis_status = "connected"
    except Exception:
        redis_status = "unavailable"
    return {"status": "healthy", "service": "cart-service", "redis": redis_status}

class CartItem(BaseModel):
    product_id: str
    quantity: int

class Cart(BaseModel):
    user_id: str
    items: List[CartItem] = []

def get_cart_key(user_id: str) -> str:
    return f"cart:{user_id}"

@app.get("/carts/{user_id}", response_model=Cart)
def get_cart(user_id: str):
    cart_data = r.get(get_cart_key(user_id))
    if cart_data:
        items = json.loads(cart_data)
        return Cart(user_id=user_id, items=[CartItem(**item) for item in items])
    return Cart(user_id=user_id, items=[])

@app.post("/carts/{user_id}/items", response_model=Cart)
def add_item_to_cart(user_id: str, item: CartItem):
    cart = get_cart(user_id)
    
    # Lógica para adicionar ou atualizar item
    found = False
    for i in cart.items:
        if i.product_id == item.product_id:
            i.quantity += item.quantity
            found = True
            break
    
    if not found:
        cart.items.append(item)

    # Salva no Redis
    items_json = json.dumps([i.dict() for i in cart.items])
    r.set(get_cart_key(user_id), items_json)
    
    return cart

@app.delete("/carts/{user_id}")
def clear_cart(user_id: str):
    r.delete(get_cart_key(user_id))
    return {"message": "Cart cleared successfully"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8003)
