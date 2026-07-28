"""
nodes.py — Agent nodes for the LangGraph state graph in Thedal AI.
"""

import json
import logging
from typing import Dict, Any, Tuple
from langchain_core.messages import SystemMessage, HumanMessage, AIMessage
from langchain_openai import ChatOpenAI

from .state import AgentState
from ..config import OPENROUTER_API_KEY, OPENROUTER_MODEL, OPENROUTER_TIMEOUT
from ..services import ai_service

logger = logging.getLogger(__name__)


def _get_llm(temperature: float = 0.2) -> ChatOpenAI:
    """Helper to instantiate LangChain ChatOpenAI configured for OpenRouter."""
    return ChatOpenAI(
        model=OPENROUTER_MODEL,
        api_key=OPENROUTER_API_KEY or "dummy-key",
        base_url="https://openrouter.ai/api/v1",
        temperature=temperature,
        timeout=float(OPENROUTER_TIMEOUT),
        default_headers={
            "HTTP-Referer": "https://thedal.ai",
            "X-Title": "Thedal AI LangGraph Engine",
        },
    )


def classify_intent_node(state: AgentState) -> Dict[str, Any]:
    """Classifies user intent and sets the active system mode."""
    user_query = state.get("user_query", "")
    current_mode = state.get("mode", "general")
    
    if current_mode == "general" or not current_mode:
        detected_mode = ai_service.classify_intent(user_query)
    else:
        detected_mode = current_mode
        
    return {
        "mode": detected_mode,
        "status": "intent_classified",
    }


def retrieve_context_node(state: AgentState) -> Dict[str, Any]:
    """Combines system prompts, active workspace files, and codebase context."""
    mode = state.get("mode", "general")
    system_prompt = ai_service.get_system_prompt(mode)
    
    return {
        "status": "context_prepared",
    }


def planner_node(state: AgentState) -> Dict[str, Any]:
    """Generates an implementation plan breakdown for feature execution."""
    user_query = state.get("user_query", "")
    target_files = state.get("target_files", [])
    
    prompt = (
        f"You are a Senior Software Architect planning an execution graph.\n"
        f"Task: {user_query}\n"
        f"Target Files: {target_files or 'Infer from request'}\n\n"
        f"Provide a 3-step concise execution plan for modifying or generating the target code."
    )
    
    llm = _get_llm(temperature=0.1)
    response = llm.invoke([HumanMessage(content=prompt)])
    
    return {
        "plan": response.content.strip(),
        "status": "planned",
    }


def coder_node(state: AgentState) -> Dict[str, Any]:
    """Generates code or git unified diff based on prompt and previous feedback."""
    user_query = state.get("user_query", "")
    plan = state.get("plan", "")
    target_files = state.get("target_files", [])
    validation_error = state.get("validation_error")
    retry_count = state.get("retry_count", 0)
    
    system_prompt = (
        "You are a senior engineer implementing code for Thedal AI.\n"
        "Output raw UNIFIED DIFF (git diff format) covering only target files.\n"
        "Diff header format: --- a/path/to/file  +++ b/path/to/file\n"
        "Do not include markdown code fences or conversational text."
    )
    
    user_prompt = f"Task: {user_query}\nTarget Files: {target_files}\n"
    if plan:
        user_prompt += f"\nPlan:\n{plan}\n"
        
    if validation_error:
        user_prompt += (
            f"\n\n[AUTONOMOUS REPAIR LOOP - Attempt {retry_count + 1}]\n"
            f"Your previous output failed validation:\n{validation_error}\n"
            f"Please fix the format error and output a valid unified git diff."
        )
        
    llm = _get_llm(temperature=0.1)
    response = llm.invoke([
        SystemMessage(content=system_prompt),
        HumanMessage(content=user_prompt),
    ])
    
    return {
        "generated_diff": response.content.strip(),
        "retry_count": retry_count + 1 if validation_error else retry_count,
        "status": "code_generated",
    }


def validator_node(state: AgentState) -> Dict[str, Any]:
    """Validates the generated code diff for correctness and proper markers."""
    diff = state.get("generated_diff", "")
    
    if not diff or not diff.strip():
        return {
            "validation_error": "Empty diff generated.",
            "status": "validation_failed",
        }
        
    lines = diff.strip().splitlines()
    has_marker = any(
        l.startswith("--- ") or l.startswith("+++ ") or l.startswith("@@ ")
        for l in lines
    )
    
    if not has_marker:
        return {
            "validation_error": "Output is missing unified diff markers (--- / +++ / @@).",
            "status": "validation_failed",
        }
        
    return {
        "validation_error": None,
        "status": "complete",
        "final_response": diff,
    }
