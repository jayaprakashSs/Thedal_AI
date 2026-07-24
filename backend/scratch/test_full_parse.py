"""Quick standalone test of the parse logic (no FastAPI needed)."""
import httpx, json, os
from dotenv import load_dotenv

load_dotenv("../.env")
load_dotenv("../.env.local")

OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY")
OPENROUTER_MODEL = os.getenv("OPENROUTER_MODEL", "meta-llama/llama-3.1-8b-instruct")

PARSE_SYSTEM_PROMPT = """You are a software architect. Given a list of update requests, output ONLY a JSON array of tasks.
No markdown, no explanation — raw JSON only.

Schema:
[{"title":"short title","description":"exact implementation detail","target_files":["path/to/file"],"order":1}]

File path rules: frontend → src/components or src/app, backend → backend/app/routers or backend/app/services, DB → backend/app/database.py
One task per requirement. Order foundational (backend/DB) tasks before UI tasks."""

raw_text = """1. Fix logout to clear JWT cookie server-side and reset client auth state
2. Add character counter below the chat input textarea
3. Add Copy Code button to each code block in AI chat response"""

payload = {
    "model": OPENROUTER_MODEL,
    "messages": [
        {"role": "system", "content": PARSE_SYSTEM_PROMPT},
        {"role": "user", "content": raw_text},
    ],
    "temperature": 0.2,
    "max_tokens": 2048,
}

r = httpx.post(
    "https://openrouter.ai/api/v1/chat/completions",
    json=payload,
    headers={
        "Authorization": f"Bearer {OPENROUTER_API_KEY}",
        "Content-Type": "application/json",
        "HTTP-Referer": "https://thedal.ai",
        "X-Title": "Thedal AI Requirement Parser",
    },
    timeout=40,
)

print("HTTP status:", r.status_code)
resp = r.json()

if "error" in resp:
    print("API ERROR:", resp["error"])
else:
    choices = resp.get("choices", [])
    if not choices:
        print("NO CHOICES:", resp)
    else:
        msg = choices[0].get("message", {})
        finish = choices[0].get("finish_reason")
        content = msg.get("content") or ""
        print(f"finish_reason: {finish}")
        print(f"content length: {len(content)}")
        print(f"content preview: {repr(content[:300])}")

        # Apply same parsing logic as service
        if content.startswith("```"):
            lines = content.split("\n")
            lines = [l for l in lines if not l.strip().startswith("```")]
            content = "\n".join(lines).strip()

        start = content.find("[")
        end = content.rfind("]") + 1
        if start != -1 and end > start:
            content = content[start:end]

        tasks = json.loads(content)
        print(f"\n✅ Parsed {len(tasks)} tasks successfully:")
        for t in tasks:
            print(f"  [{t['order']}] {t['title']}")
