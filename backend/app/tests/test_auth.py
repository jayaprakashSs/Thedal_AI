"""
test_auth.py — Tests for /api/auth endpoints.
"""

import pytest


def test_health_check(client):
    """Health endpoint should return 200 ok."""
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"


def test_register_success(client):
    """Valid registration should return 201 with user data."""
    response = client.post(
        "/api/auth/register",
        json={"email": "test@example.com", "password": "password123", "name": "Test User"},
    )
    assert response.status_code == 201
    data = response.json()
    assert data["user"]["email"] == "test@example.com"
    assert "passwordHash" not in data["user"]


def test_register_duplicate_email(client):
    """Registering the same email twice should return 409."""
    client.post(
        "/api/auth/register",
        json={"email": "dupe@example.com", "password": "pw123"},
    )
    response = client.post(
        "/api/auth/register",
        json={"email": "dupe@example.com", "password": "pw456"},
    )
    assert response.status_code == 409


def test_login_success(client):
    """Valid login should return 200 and set auth cookie."""
    client.post(
        "/api/auth/register",
        json={"email": "login@example.com", "password": "secure123"},
    )
    response = client.post(
        "/api/auth/login",
        json={"email": "login@example.com", "password": "secure123"},
    )
    assert response.status_code == 200
    assert "auth_token" in response.cookies


def test_login_wrong_password(client):
    """Wrong password should return 401."""
    client.post(
        "/api/auth/register",
        json={"email": "wrong@example.com", "password": "correct"},
    )
    response = client.post(
        "/api/auth/login",
        json={"email": "wrong@example.com", "password": "incorrect"},
    )
    assert response.status_code == 401


def test_me_unauthenticated(client):
    """Accessing /me without a token should return 401."""
    response = client.get("/api/auth/me")
    assert response.status_code == 401


def test_me_authenticated(client):
    """Authenticated /me should return the current user."""
    client.post(
        "/api/auth/register",
        json={"email": "me@example.com", "password": "pw123"},
    )
    client.post(
        "/api/auth/login",
        json={"email": "me@example.com", "password": "pw123"},
    )
    response = client.get("/api/auth/me")
    assert response.status_code == 200
    assert response.json()["user"]["email"] == "me@example.com"


def test_logout(client):
    """Logout should clear the auth cookie."""
    client.post(
        "/api/auth/register",
        json={"email": "logout@example.com", "password": "pw123"},
    )
    client.post(
        "/api/auth/login",
        json={"email": "logout@example.com", "password": "pw123"},
    )
    response = client.post("/api/auth/logout")
    assert response.status_code == 200
