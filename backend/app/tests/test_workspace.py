"""
test_workspace.py — Unit tests for project files explorer, prompt templates,
saved snippets, and telemetry analytics logs.
"""


def _register_and_login(client, email="work@example.com", password="pw153"):
    client.post("/api/auth/register", json={"email": email, "password": password})
    client.post("/api/auth/login", json={"email": email, "password": password})


# ---------------------------------------------------------------------------
# Project File Explorer & Diagnostics Tests
# ---------------------------------------------------------------------------

def test_get_project_files_requires_auth(client):
    res = client.get("/api/project/files")
    assert res.status_code == 401


def test_get_project_files_success(client):
    _register_and_login(client)
    res = client.get("/api/project/files")
    assert res.status_code == 200
    data = res.json()
    assert "name" in data
    assert "children" in data
    assert data["type"] == "directory"


def test_analyze_project_success(client):
    _register_and_login(client)
    res = client.post("/api/project/analyze")
    assert res.status_code == 200
    data = res.json()
    assert "issues" in data
    assert "stats" in data
    assert "totalFiles" in data["stats"]
    assert "loc" in data["stats"]


def test_apply_diff_success(client):
    _register_and_login(client)
    res = client.post(
        "/api/workspace/apply-diff",
        json={
            "path": "backend/app/tests/dummy_test_file.py",
            "content": "# dummy python test file\nprint('hello')\n"
        }
    )
    assert res.status_code == 200
    assert res.json()["status"] == "success"
    
    # Verify it can be read back
    read_res = client.get("/api/project/files/content?path=backend/app/tests/dummy_test_file.py")
    assert read_res.status_code == 200
    assert "dummy python test file" in read_res.json()["content"]


def test_apply_diff_outside_workspace_error(client):
    _register_and_login(client)
    res = client.post(
        "/api/workspace/apply-diff",
        json={
            "path": "../../../outside.txt",
            "content": "insecure content"
        }
    )
    assert res.status_code == 403


def test_search_workspace_success(client):
    _register_and_login(client)
    res = client.get("/api/project/search?q=test")
    assert res.status_code == 200
    data = res.json()
    assert "results" in data
    assert len(data["results"]) >= 0


# ---------------------------------------------------------------------------
# Prompt Templates Tests
# ---------------------------------------------------------------------------

def test_list_prompts_seeded_success(client):
    _register_and_login(client)
    res = client.get("/api/workspace/prompts")
    assert res.status_code == 200
    data = res.json()
    assert "templates" in data
    # 6 seeded templates should be loaded
    assert len(data["templates"]) == 6


def test_create_and_delete_prompt_success(client):
    _register_and_login(client)
    res = client.post(
        "/api/workspace/prompts",
        json={
            "name": "Custom Test Prompt",
            "description": "Just a test preset",
            "content": "Verify that {{code}} works.",
            "mode": "code"
        }
    )
    assert res.status_code == 201
    tpl = res.json()["template"]
    assert tpl["name"] == "Custom Test Prompt"
    assert tpl["mode"] == "code"
    
    # Clean up
    del_res = client.delete(f"/api/workspace/prompts/{tpl['id']}")
    assert del_res.status_code == 204



# ---------------------------------------------------------------------------
# Saved Snippets Tests
# ---------------------------------------------------------------------------

def test_create_and_list_snippets_success(client):
    _register_and_login(client)
    # List empty
    list_empty = client.get("/api/workspace/snippets")
    assert list_empty.status_code == 200
    assert list_empty.json()["snippets"] == []

    # Save a code snippet
    save_res = client.post(
        "/api/workspace/snippets",
        json={
            "title": "FastAPI Hello World",
            "code": "app = FastAPI()",
            "language": "python"
        }
    )
    assert save_res.status_code == 201
    snip = save_res.json()["snippet"]
    assert snip["title"] == "FastAPI Hello World"

    # List again
    list_active = client.get("/api/workspace/snippets")
    assert list_active.status_code == 200
    assert len(list_active.json()["snippets"]) == 1


# ---------------------------------------------------------------------------
# Telemetry Analytics Tests
# ---------------------------------------------------------------------------

def test_telemetry_usage_success(client):
    _register_and_login(client)
    res = client.get("/api/analytics/usage")
    assert res.status_code == 200
    data = res.json()
    assert "totalRequests" in data
    assert "totalTokens" in data
    assert "averageLatencyMs" in data
    assert "modelBreakdown" in data
