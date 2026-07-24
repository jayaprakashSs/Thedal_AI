import sqlite3
from .config import DB_PATH

def get_db():
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
    finally:
        conn.close()

def init_db():
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    try:
        cursor = conn.cursor()
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS ai_threads (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                title TEXT NOT NULL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
            """
        )
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS ai_messages (
                id TEXT PRIMARY KEY,
                thread_id TEXT NOT NULL,
                role TEXT NOT NULL,
                content TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY(thread_id) REFERENCES ai_threads(id) ON DELETE CASCADE
            )
            """
        )
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_ai_threads_user_updated ON ai_threads(user_id, updated_at DESC)")
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_ai_messages_thread_created ON ai_messages(thread_id, created_at ASC)")
        thread_columns = {row[1] for row in cursor.execute("PRAGMA table_info(ai_threads)").fetchall()}
        if "active_files" not in thread_columns:
            cursor.execute("ALTER TABLE ai_threads ADD COLUMN active_files TEXT NOT NULL DEFAULT '[]'")

        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS IndexedFile (
                path TEXT PRIMARY KEY,
                content TEXT NOT NULL,
                hash TEXT NOT NULL,
                lineCount INTEGER NOT NULL,
                updatedAt TEXT NOT NULL
            )
            """
        )
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS WorkspaceCheckpoint (
                id TEXT PRIMARY KEY,
                userId TEXT NOT NULL,
                filePath TEXT NOT NULL,
                beforeContent TEXT NOT NULL,
                afterContent TEXT NOT NULL,
                createdAt TEXT NOT NULL
            )
            """
        )
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_checkpoint_user_created ON WorkspaceCheckpoint(userId, createdAt DESC)")
        
        # New Tables for Workspace features
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS PromptTemplate (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                description TEXT NOT NULL,
                content TEXT NOT NULL,
                mode TEXT NOT NULL,
                createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
            )
            """
        )
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS SavedSnippet (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                code TEXT NOT NULL,
                language TEXT NOT NULL,
                threadId TEXT,
                createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
            )
            """
        )
        cursor.execute(
            """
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
            """
        )
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_usage_log_user ON UsageLog(userId)")

        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS UserSettings (
                id TEXT PRIMARY KEY,
                userId TEXT NOT NULL UNIQUE,
                theme TEXT NOT NULL DEFAULT 'dark',
                accentColor TEXT NOT NULL DEFAULT 'amber',
                compactMode INTEGER NOT NULL DEFAULT 0,
                provider TEXT NOT NULL DEFAULT 'openrouter',
                defaultModel TEXT NOT NULL DEFAULT 'meta-llama/llama-3.1-8b-instruct',
                temperature REAL NOT NULL DEFAULT 0.2,
                maxTokens INTEGER NOT NULL DEFAULT 4096,
                streamResponses INTEGER NOT NULL DEFAULT 1,
                responseStyle TEXT NOT NULL DEFAULT 'concise',
                saveHistory INTEGER NOT NULL DEFAULT 1,
                enterToSend INTEGER NOT NULL DEFAULT 1,
                showTimestamps INTEGER NOT NULL DEFAULT 1,
                collapseCodeBlocks INTEGER NOT NULL DEFAULT 0,
                tabSize INTEGER NOT NULL DEFAULT 2,
                softWrap INTEGER NOT NULL DEFAULT 1,
                lineNumbers INTEGER NOT NULL DEFAULT 1,
                minimap INTEGER NOT NULL DEFAULT 0,
                defaultMode TEXT NOT NULL DEFAULT 'general',
                enableAnalytics INTEGER NOT NULL DEFAULT 1,
                enableProjectAnalysis INTEGER NOT NULL DEFAULT 1,
                enableCodeGeneration INTEGER NOT NULL DEFAULT 1,
                fileUploadLimitMb INTEGER NOT NULL DEFAULT 10,
                autoProjectContext INTEGER NOT NULL DEFAULT 1,
                includeSecurityReview INTEGER NOT NULL DEFAULT 1,
                includeOptimizationSuggestions INTEGER NOT NULL DEFAULT 1,
                askBeforeDestructive INTEGER NOT NULL DEFAULT 1,
                timezone TEXT NOT NULL DEFAULT 'UTC',
                language TEXT NOT NULL DEFAULT 'en',
                updatedAt TEXT NOT NULL
            )
            """
        )
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS UserSecrets (
                id TEXT PRIMARY KEY,
                userId TEXT NOT NULL UNIQUE,
                openrouterApiKey TEXT,
                githubToken TEXT,
                webhookUrl TEXT,
                updatedAt TEXT NOT NULL
            )
            """
        )
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_user_settings_user ON UserSettings(userId)")
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_user_secrets_user ON UserSecrets(userId)")

        # ── Update Orchestrator ─────────────────────────────────────────────
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS FeatureRequest (
                id        TEXT PRIMARY KEY,
                rawInput  TEXT NOT NULL,
                status    TEXT NOT NULL DEFAULT 'pending',
                createdAt TEXT NOT NULL
            )
            """
        )
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS UpdateTask (
                id               TEXT PRIMARY KEY,
                featureRequestId TEXT NOT NULL,
                title            TEXT NOT NULL,
                targetFiles      TEXT NOT NULL DEFAULT '[]',
                description      TEXT NOT NULL,
                taskOrder        INTEGER NOT NULL DEFAULT 0,
                status           TEXT NOT NULL DEFAULT 'pending',
                diffApplied      TEXT,
                errorMessage     TEXT,
                retryCount       INTEGER NOT NULL DEFAULT 0,
                createdAt        TEXT NOT NULL,
                updatedAt        TEXT NOT NULL,
                FOREIGN KEY(featureRequestId) REFERENCES FeatureRequest(id) ON DELETE CASCADE
            )
            """
        )
        cursor.execute(
            "CREATE INDEX IF NOT EXISTS idx_update_task_request ON UpdateTask(featureRequestId, taskOrder ASC)"
        )
        
        # Seed some default prompt templates if empty
        cursor.execute("SELECT COUNT(*) FROM PromptTemplate")
        if cursor.fetchone()[0] == 0:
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
    finally:
        conn.close()
