"""
agent_graph.py — Compiles the LangGraph StateGraph pipeline for Thedal AI
with a pure Python state graph fallback for high-security host environments.
"""

import logging
from typing import Literal, Dict, Any

logger = logging.getLogger(__name__)

# Attempt to load native LangGraph
try:
    from langgraph.graph import StateGraph, END
    USE_LANGGRAPH_NATIVE = True
except Exception as exc:
    logger.warning(
        "Native LangGraph import fallback activated (%s). Using Pure Python StateGraph runner.",
        exc,
    )
    USE_LANGGRAPH_NATIVE = False
    END = "__END__"

from .state import AgentState
from .nodes import (
    classify_intent_node,
    retrieve_context_node,
    planner_node,
    coder_node,
    validator_node,
)


def should_retry(state: AgentState) -> str:
    """
    Conditional edge evaluator:
    If validation error exists and retries remain, route back to coder node for auto-repair.
    Otherwise, proceed to completion.
    """
    error = state.get("validation_error")
    retry_count = state.get("retry_count", 0)
    max_retries = state.get("max_retries", 2)

    if error and retry_count < max_retries:
        return "coder"
    return "complete"


class PurePythonStateGraphRunner:
    """
    Fallback graph executor matching LangGraph's .ainvoke() interface.
    Executes: classify_intent -> retrieve_context -> planner -> coder -> validator -> retry loop.
    """
    async def ainvoke(self, initial_state: Dict[str, Any]) -> Dict[str, Any]:
        state = dict(initial_state)
        
        # 1. Classify intent
        state.update(classify_intent_node(state))
        
        # 2. Retrieve context
        state.update(retrieve_context_node(state))
        
        # 3. Plan feature breakdown
        state.update(planner_node(state))
        
        # 4. Coding & autonomous self-repair loop
        while True:
            state.update(coder_node(state))
            state.update(validator_node(state))
            
            decision = should_retry(state)
            if decision == "complete":
                break
                
        return state


def build_task_graph():
    """Builds and returns the compiled LangGraph StateGraph (or fallback runner)."""
    if not USE_LANGGRAPH_NATIVE:
        return PurePythonStateGraphRunner()

    try:
        workflow = StateGraph(AgentState)

        workflow.add_node("classify_intent", classify_intent_node)
        workflow.add_node("retrieve_context", retrieve_context_node)
        workflow.add_node("planner", planner_node)
        workflow.add_node("coder", coder_node)
        workflow.add_node("validator", validator_node)

        workflow.set_entry_point("classify_intent")

        workflow.add_edge("classify_intent", "retrieve_context")
        workflow.add_edge("retrieve_context", "planner")
        workflow.add_edge("planner", "coder")
        workflow.add_edge("coder", "validator")

        workflow.add_conditional_edges(
            "validator",
            should_retry,
            {
                "coder": "coder",
                "complete": END,
            },
        )

        return workflow.compile()
    except Exception as exc:
        logger.warning("LangGraph compile exception (%s). Using Pure Python StateGraph runner.", exc)
        return PurePythonStateGraphRunner()


# Pre-compiled agent graph instance
task_agent_graph = build_task_graph()
