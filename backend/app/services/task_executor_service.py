"""
task_executor_service.py — Executes UpdateTasks using LangGraph agent state graph
(planner -> coder -> validator with autonomous self-repair loop).
"""

import json
import sqlite3
from ..graph.agent_graph import task_agent_graph
from ..repositories import requirement_repo
from ..utils.logger import get_logger

logger = get_logger(__name__)


async def execute_task(db: sqlite3.Connection, task_id: str) -> dict:
    """
    Execute one UpdateTask using LangGraph state graph.
    The graph autonomously plans, generates unified diffs, validates formatting,
    and loops for auto-repair if errors occur.
    """
    task = requirement_repo.get_task(db, task_id)
    if not task:
        return {"status": "failed", "error": f"Task {task_id} not found."}

    if task["status"] == "done":
        return {"status": "done", "diff": task.get("diffApplied", "")}

    try:
        target_files = json.loads(task["targetFiles"]) if task["targetFiles"] else []
    except (json.JSONDecodeError, TypeError):
        target_files = []

    requirement_repo.update_task_status(db, task_id, "in_progress")

    # Initial LangGraph AgentState
    initial_state = {
        "user_query": f"{task['title']}: {task['description']}",
        "target_files": target_files,
        "retry_count": 0,
        "max_retries": 2,
        "status": "init",
    }

    try:
        # Execute the compiled LangGraph state workflow asynchronously
        final_state = await task_agent_graph.ainvoke(initial_state)
        
        diff = final_state.get("final_response") or final_state.get("generated_diff", "")
        validation_error = final_state.get("validation_error")

        if final_state.get("status") == "complete" and diff:
            requirement_repo.save_diff(db, task_id, diff)
            logger.info("Task %s completed via LangGraph", task_id)
            return {"status": "done", "diff": diff}
        else:
            err_msg = validation_error or "LangGraph state graph failed to generate valid diff."
            requirement_repo.update_task_status(
                db, task_id, "failed", error_message=err_msg
            )
            return {"status": "failed", "error": err_msg}

    except Exception as exc:
        err_msg = f"LangGraph execution exception: {str(exc)}"
        logger.error("LangGraph exception on task %s: %s", task_id, err_msg)
        requirement_repo.update_task_status(
            db, task_id, "failed", error_message=err_msg
        )
        return {"status": "failed", "error": err_msg}

