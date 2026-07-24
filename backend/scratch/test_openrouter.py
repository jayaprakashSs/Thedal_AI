import httpx, json, sys
sys.path.insert(0, 'app')
from config import OPENROUTER_API_KEY, OPENROUTER_MODEL

payload = {
    "model": OPENROUTER_MODEL,
    "messages": [
        {"role": "system", "content": "Return ONLY a valid JSON array. No markdown, no explanation. Schema: [{\"title\":\"...\",\"description\":\"...\",\"target_files\":[],\"order\":1}]"},
        {"role": "user", "content": "1. Fix logout bug\n2. Add copy button to code blocks"},
    ],
    "temperature": 0.2,
    "max_tokens": 512,
}

r = httpx.post(
    "https://openrouter.ai/api/v1/chat/completions",
    json=payload,
    headers={
        "Authorization": f"Bearer {OPENROUTER_API_KEY}",
        "Content-Type": "application/json",
        "HTTP-Referer": "https://thedal.ai",
        "X-Title": "Thedal AI",
    },
    timeout=30,
)
print("STATUS:", r.status_code)
data = r.json()
print("KEYS:", list(data.keys()))
if "choices" in data:
    msg = data["choices"][0]["message"]
    content = msg.get("content", "")
    print("CONTENT REPR:", repr(content))
    print("FINISH REASON:", data["choices"][0].get("finish_reason"))
elif "error" in data:
    print("ERROR:", json.dumps(data["error"], indent=2))
else:
    print("FULL:", json.dumps(data, indent=2)[:800])
