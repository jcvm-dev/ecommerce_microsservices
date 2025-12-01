from fastapi.testclient import TestClient
from .main import app

client = TestClient(app)

def test_create_order():
    response = client.post(
        "/orders",
        json={
            "user_id": "user-test-123",
            "items": [
                {"product_id": "P001", "quantity": 2, "price": 5500.00},
                {"product_id": "P002", "quantity": 1, "price": 150.00}
            ]
        }
    )
    assert response.status_code == 201
    data = response.json()
    assert data["user_id"] == "user-test-123"
    assert data["total_amount"] == 11150.00 # (2 * 5500) + (1 * 150)
    assert data["status"] == "PROCESSING"
    assert "id" in data

def test_get_orders():
    response = client.get("/orders")
    assert response.status_code == 200
    assert isinstance(response.json(), list)
    # Como o banco de dados é em memória, o teste acima já cria um pedido
    assert len(response.json()) >= 1

def test_get_non_existent_order():
    response = client.get("/orders/non-existent-id")
    assert response.status_code == 404
    assert response.json() == {"detail": "Order not found"}
