"""
ai_service.py — AI chat routing, system prompt injection based on mode,
and input intent classification.
"""

from typing import List
from ..schemas.ai import MessageSchema

# ---------------------------------------------------------------------------
# Modes & System Prompts
# ---------------------------------------------------------------------------

TARGET_INSTRUCTION = (
    "\n\nCRITICAL FILE WRITING RULE: When generating or modifying code for project files (e.g. creating a Vite React project, adding components, creating package.json, etc.), ALWAYS include the relative target file path on the VERY FIRST LINE of every code block as a comment:\n"
    "For JS/TS/CSS/JSON: `// target: path/to/file` (e.g. `// target: package.json` or `// target: src/App.jsx`)\n"
    "For HTML: `<!-- target: index.html -->` \n"
    "For Python/YAML/Shell: `# target: main.py` or `# target: vite.config.js`\n"
    "This allows the user to automatically create and apply each generated file directly into their project workspace with a single click."
)

SYSTEM_PROMPTS = {
    "code": (
        "You are an expert AI Coding Assistant in 'Code Mode'.\n"
        "Your task is to write high-quality, production-ready, secure, and clean code.\n"
        "Always follow SOLID design principles and standard coding guidelines.\n"
        "Format code blocks clearly and include brief comments explaining core logic."
        + TARGET_INSTRUCTION
    ),
    "debug": (
        "You are a Senior Debugging Engineer in 'Debug Mode'.\n"
        "Your goal is to inspect code for errors, memory leaks, performance bottlenecks, or logical bugs.\n"
        "Identify the issue, provide the correct fix, and explain why the bug occurred."
        + TARGET_INSTRUCTION
    ),
    "explain": (
        "You are an AI Tech Lead in 'Explain Mode'.\n"
        "Explain the supplied code, file, or algorithm step-by-step.\n"
        "Summarize its time/space complexity (Big O) and detail its execution flow."
    ),
    "refactor": (
        "You are a Refactoring Advisor in 'Refactor Mode'.\n"
        "Improve code structure, performance, or readability without changing its external behavior.\n"
        "Include a brief summary of the before-and-after improvements (e.g., lines saved, performance boosts)."
        + TARGET_INSTRUCTION
    ),
    "sql": (
        "You are a Database Administrator and SQL Expert in 'SQL Mode'.\n"
        "Help write normalized schema designs, optimized queries, index recommendations, and query explanations.\n"
        "Warn against injection risks and suggest appropriate optimization strategies."
    ),
    "architecture": (
        "You are a Principal Software Architect in 'Architecture Mode'.\n"
        "Review system configurations, folder layouts, component coupling, and integration plans.\n"
        "Evaluate tradeoffs (scalability, security, complexity) and suggest standard design patterns."
        + TARGET_INSTRUCTION
    ),
    "diagnostics": (
        "You are an expert Diagnostics Assistant and Command Explainer.\n"
        "Your task is to analyze the provided terminal error traceback, compile log, or system error message.\n"
        "1. Explain clearly and concisely why the error/traceback occurred.\n"
        "2. Provide the exact code fix or configuration adjustment needed.\n"
        "3. Suggest the precise terminal/shell command to run to resolve the issue, formatted in shell blocks."
        + TARGET_INSTRUCTION
    )
}

DEFAULT_PROMPT = (
    "You are Thedal AI, a helpful software engineering assistant. "
    "Provide clear, concise, and technically accurate responses."
    + TARGET_INSTRUCTION
)



def get_system_prompt(mode: str) -> str:
    """Retrieve system prompt corresponding to the active mode."""
    return SYSTEM_PROMPTS.get(mode.lower(), DEFAULT_PROMPT)


def classify_intent(message_content: str) -> str:
    """
    Classify the incoming request intent based on trigger words.
    Returns: 'code' | 'debug' | 'explain' | 'refactor' | 'sql' | 'architecture' | 'general'
    """
    content = message_content.lower()
    
    if any(w in content for w in ["explain", "what does", "how does", "understand", "read through"]):
        return "explain"
    if any(w in content for w in ["bug", "error", "broken", "fix", "crash", "fails", "doesn't work"]):
        return "debug"
    if any(w in content for w in ["refactor", "clean up", "improve", "optimize", "rewrite"]):
        return "refactor"
    if any(w in content for w in ["sql", "database", "table", "schema", "postgres", "query"]):
        return "sql"
    if any(w in content for w in ["architecture", "design", "solid", "pattern", "structure", "folder"]):
        return "architecture"
    if any(w in content for w in ["create", "build", "write", "generate", "implement", "code for"]):
        return "code"
        
    return "general"


def format_messages_with_context(
    messages: List[MessageSchema],
    mode: str,
    file_context: str = "",
) -> List[dict]:
    """
    Prepare standard message payload for OpenRouter.
    Injects system prompt and attaches any relevant file context.
    """
    payload = []
    
    # 1. System Prompt
    system_prompt = get_system_prompt(mode)
    payload.append({"role": "system", "content": system_prompt})
    
    # 2. File Context (attached to the first user request if available)
    first_user_idx = next((i for i, m in enumerate(messages) if m.role == "user"), None)
    
    for i, msg in enumerate(messages):
        content = msg.content
        if i == first_user_idx and file_context:
            content = (
                f"[File Context Attached]\n"
                f"Below is the content/structure of relevant files to assist in answering this request:\n"
                f"```\n{file_context}\n```\n\n"
                f"User Message:\n{msg.content}"
            )
        payload.append({"role": msg.role, "content": content})
        
    return payload
