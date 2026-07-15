"""
test_threads.py — Tests for /api/ai thread management endpoints.
"""


def _register_and_login(client, email="ai@example.com", password="pw123"):
    client.post("/api/auth/register", json={"email": email, "password": password})
    client.post("/api/auth/login", json={"email": email, "password": password})


def test_list_threads_empty(client):
    _register_and_login(client)
    response = client.get("/api/ai/threads")
    assert response.status_code == 200
    assert response.json()["threads"] == []


def test_create_thread(client):
    _register_and_login(client)
    response = client.post("/api/ai/threads", json={"title": "My Thread"})
    assert response.status_code == 201
    data = response.json()
    assert data["thread"]["title"] == "My Thread"
    assert "id" in data["thread"]


def test_get_thread(client):
    _register_and_login(client)
    create_res = client.post("/api/ai/threads", json={"title": "Get Test"})
    thread_id = create_res.json()["thread"]["id"]

    response = client.get(f"/api/ai/threads/{thread_id}")
    assert response.status_code == 200
    assert response.json()["thread"]["title"] == "Get Test"
    assert response.json()["messages"] == []


def test_rename_thread(client):
    _register_and_login(client)
    create_res = client.post("/api/ai/threads", json={"title": "Original"})
    thread_id = create_res.json()["thread"]["id"]

    response = client.patch(f"/api/ai/threads/{thread_id}", json={"title": "Renamed"})
    assert response.status_code == 200
    assert response.json()["thread"]["title"] == "Renamed"


def test_delete_thread(client):
    _register_and_login(client)
    create_res = client.post("/api/ai/threads", json={"title": "To Delete"})
    thread_id = create_res.json()["thread"]["id"]

    delete_res = client.delete(f"/api/ai/threads/{thread_id}")
    assert delete_res.status_code == 204

    # Thread should no longer be accessible
    get_res = client.get(f"/api/ai/threads/{thread_id}")
    assert get_res.status_code == 404


def test_thread_requires_auth(client):
    response = client.get("/api/ai/threads")
    assert response.status_code == 401


def test_thread_pagination(client):
    _register_and_login(client, email="page@example.com")
    for i in range(5):
        client.post("/api/ai/threads", json={"title": f"Thread {i}"})

    response = client.get("/api/ai/threads?page=1&page_size=3")
    assert response.status_code == 200
    data = response.json()
    assert len(data["threads"]) == 3
    assert data["total"] == 5
