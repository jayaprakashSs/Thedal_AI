"""
conftest.py — Shared pytest fixtures for all tests.
"""

import sqlite3
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.database import get_db


# ---------------------------------------------------------------------------
# In-memory SQLite test database
# ---------------------------------------------------------------------------

def _create_in_memory_db() -> sqlite3.Connection:
    conn = sqlite3.connect(":memory:", check_same_thread=False)
    conn.row_factory = sqlite3.Row

    cursor = conn.cursor()
    # User table (mirrors Prisma schema)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS User (
            id TEXT PRIMARY KEY,
            email TEXT UNIQUE NOT NULL,
            name TEXT,
            passwordHash TEXT NOT NULL,
            createdAt TEXT NOT NULL,
            updatedAt TEXT NOT NULL
        )
    """)
    # Metrics table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS Metric (
            id TEXT PRIMARY KEY,
            category TEXT NOT NULL,
            value REAL NOT NULL,
            timestamp TEXT NOT NULL,
            createdAt TEXT NOT NULL
        )
    """)
    # AI threads & messages
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS ai_threads (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            title TEXT NOT NULL,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        )
    """)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS ai_messages (
            id TEXT PRIMARY KEY,
            thread_id TEXT NOT NULL,
            role TEXT NOT NULL,
            content TEXT NOT NULL,
            created_at TEXT NOT NULL,
            FOREIGN KEY(thread_id) REFERENCES ai_threads(id) ON DELETE CASCADE
        )
    """)
    
    # New Workspace Tables
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS PromptTemplate (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            description TEXT NOT NULL,
            content TEXT NOT NULL,
            mode TEXT NOT NULL,
            createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    """)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS SavedSnippet (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            code TEXT NOT NULL,
            language TEXT NOT NULL,
            threadId TEXT,
            createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    """)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS UsageLog (
            id TEXT PRIMARY KEY,
            userId TEXT NOT NULL,
            model TEXT NOT NULL,
            promptTokens INTEGER NOT NULL,
            completionTokens INTEGER NOT NULL,
            latencyMs INTEGER NOT NULL,
            status TEXT NOT NULL,
            errorMessage TEXT,
            createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    """)
    
    # Seed default prompt templates in memory for testing
    default_templates = [
        ("1", "Clean Code Refactor", "Refactors the input code following clean code rules and SOLID principles.", "Refactor the following code to make it more readable, modular, and maintainable. Use SOLID design principles. Code:\n\n{{code}}", "refactor"),
        ("2", "Find Edge Cases", "Finds hidden edge cases and bugs in a block of code.", "Review the following code and list at least 5 potential edge cases, inputs, or race conditions where it could break or run inefficiently. Code:\n\n{{code}}", "debug"),
        ("3", "Write Pytest Suite", "Generates comprehensive pytest unit tests for a given python function.", "Write a comprehensive set of unit tests using pytest for this Python function. Code:\n\n{{code}}", "code"),
        ("4", "Generate DB Schema", "Designs a database schema based on requirements.", "Design a normalized database schema based on the following requirements. Suggest indexes and relations. Requirements:\n\n{{requirements}}", "sql"),
        ("5", "Explain Code Step-by-Step", "Breaks down how a complex algorithm works.", "Explain the following code step-by-step. Provide a summary of its time complexity and space complexity. Code:\n\n{{code}}", "explain"),
        ("6", "Architecture Tradeoffs", "Provides a comprehensive architectural review of a system design.", "Evaluate the proposed architecture layout. Provide pros, cons, and alternatives. Proposal:\n\n{{proposal}}", "architecture")
    ]
    cursor.executemany(
        "INSERT INTO PromptTemplate (id, name, description, content, mode) VALUES (?, ?, ?, ?, ?)",
        default_templates
    )
    
    conn.commit()
    return conn



@pytest.fixture
def db():
    conn = _create_in_memory_db()
    yield conn
    conn.close()


@pytest.fixture
def client(db):
    """Test client with the in-memory DB injected as a dependency override."""
    def override_get_db():
        try:
            yield db
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()
