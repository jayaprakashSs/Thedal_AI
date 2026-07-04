from fastapi import APIRouter, Depends, HTTPException
import requests
from ..models import ChatRequest
from ..config import OPENROUTER_API_KEY, OPENROUTER_MODEL
from ..utils.auth import get_current_user

router = APIRouter(prefix="/api/ai", tags=["ai"])

@router.post("/chat")
def chat(req: ChatRequest, current_user: dict = Depends(get_current_user)):
    if not OPENROUTER_API_KEY:
        raise HTTPException(status_code=500, detail="OpenRouter API key is not configured")
        
    messages_payload = [{"role": m.role, "content": m.content} for m in req.messages]
    
    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {OPENROUTER_API_KEY}",
        "HTTP-Referer": "http://localhost:3000",
        "X-Title": "Thedal AI"
    }
    
    body = {
        "model": OPENROUTER_MODEL,
        "messages": messages_payload
    }
    
    try:
        response = requests.post("https://openrouter.ai/api/v1/chat/completions", headers=headers, json=body)
        if response.status_code != 200:
            raise HTTPException(status_code=response.status_code, detail=f"OpenRouter API Error: {response.text}")
        return response.json()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
