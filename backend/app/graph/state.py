"""
state.py — State schema definition for LangGraph agents in Thedal AI.
"""

from typing import TypedDict, List, Optional, Any
from typing_extensions import Annotated
import operator


class AgentState(TypedDict, total=False):
    """
    The unified state passed between LangGraph nodes during agent execution.
    """
    messages: List[dict]
    user_query: str
    mode: str
    active_files: List[str]
    file_context: str
    plan: Optional[str]
    target_files: List[str]
    generated_diff: Optional[str]
    validation_error: Optional[str]
    retry_count: int
    max_retries: int
    status: str
    final_response: Optional[str]
