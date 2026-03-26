import pytest
from httpx import AsyncClient

pytestmark = pytest.mark.asyncio


async def test_health(client: AsyncClient):
    res = await client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "healthy"


async def test_register_and_login(client: AsyncClient):
    res = await client.post("/api/v1/users/", json={
        "name": "Test User",
        "email": "test_auth@example.com",
        "password": "secret123",
    })
    assert res.status_code == 201

    res = await client.post(
        "/api/v1/auth/login",
        data={"username": "test_auth@example.com", "password": "secret123"},
        headers={"Content-Type": "application/x-www-form-urlencoded"},
    )
    assert res.status_code == 200
    data = res.json()
    assert "access_token" in data
    assert "refresh_token" in data
    assert data["token_type"] == "bearer"


async def test_login_wrong_password(client: AsyncClient):
    res = await client.post(
        "/api/v1/auth/login",
        data={"username": "test_auth@example.com", "password": "wrong"},
        headers={"Content-Type": "application/x-www-form-urlencoded"},
    )
    assert res.status_code == 401


async def test_refresh_token(client: AsyncClient):
    res = await client.post(
        "/api/v1/auth/login",
        data={"username": "test_auth@example.com", "password": "secret123"},
        headers={"Content-Type": "application/x-www-form-urlencoded"},
    )
    tokens = res.json()

    res = await client.post("/api/v1/auth/refresh", json={
        "refresh_token": tokens["refresh_token"]
    })
    assert res.status_code == 200
    new_tokens = res.json()
    assert "access_token" in new_tokens
    assert "refresh_token" in new_tokens


async def test_refresh_with_access_token_fails(client: AsyncClient):
    res = await client.post(
        "/api/v1/auth/login",
        data={"username": "test_auth@example.com", "password": "secret123"},
        headers={"Content-Type": "application/x-www-form-urlencoded"},
    )
    tokens = res.json()

    res = await client.post("/api/v1/auth/refresh", json={
        "refresh_token": tokens["access_token"]
    })
    assert res.status_code == 401


async def test_me_endpoint(client: AsyncClient):
    res = await client.post(
        "/api/v1/auth/login",
        data={"username": "test_auth@example.com", "password": "secret123"},
        headers={"Content-Type": "application/x-www-form-urlencoded"},
    )
    token = res.json()["access_token"]

    res = await client.get(
        "/api/v1/users/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res.status_code == 200
    assert res.json()["email"] == "test_auth@example.com"
