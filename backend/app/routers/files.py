"""
files.py — Endpoints for workspace files, file preview, and codebase diagnostics.
"""

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from ..database import get_db
from ..utils.auth import get_current_user
from ..services import indexing_service, project_service

router = APIRouter(prefix="/api/project", tags=["project"])


class WorkspacePathRequest(BaseModel):
    path: str


@router.get("/workspace-path")
def get_workspace_path(current_user: dict = Depends(get_current_user)):
    """Retrieve the current active workspace directory path."""
    is_default = project_service.ROOT_DIR == project_service.DEFAULT_ROOT_DIR
    return {"workspace": "" if is_default else project_service.ROOT_DIR}


@router.post("/workspace-path")
def set_workspace_path(
    payload: WorkspacePathRequest,
    current_user: dict = Depends(get_current_user),
):
    """Dynamically set the active workspace directory path."""
    success = project_service.set_project_root(payload.path)
    if not success:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid or non-existent directory path: {payload.path}"
        )
    is_default = project_service.ROOT_DIR == project_service.DEFAULT_ROOT_DIR
    return {"status": "success", "workspace": "" if is_default else project_service.ROOT_DIR}


@router.get("/files")
def get_files_structure(current_user: dict = Depends(get_current_user)):
    """Return the nested tree structure of files in the project root."""
    return project_service.list_project_structure()


@router.get("/files/content")
def get_file_content(
    path: str = Query(..., description="Relative path of file to read"),
    current_user: dict = Depends(get_current_user),
):
    """Retrieve file content. Safe-checked within workspace boundaries."""
    try:
        content = project_service.read_project_file(path)
        return {"content": content, "path": path}
    except PermissionError as e:
        raise HTTPException(status_code=403, detail=str(e))
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/analyze")
def analyze_project(current_user: dict = Depends(get_current_user)):
    """Perform a repository structure sanity check and return diagnostics."""
    issues, stats = project_service.analyze_repository_health()
    return {"issues": issues, "stats": stats}


@router.get("/search")
def search_workspace(
    q: str = Query("", description="Search term for files or symbols"),
    current_user: dict = Depends(get_current_user),
):
    """Search workspace files and code symbols on the fly."""
    return {"results": project_service.search_workspace(q)}


@router.post("/index")
def reindex_workspace(
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db),
):
    return indexing_service.reindex_project(db)


@router.get("/index/status")
def workspace_index_status(
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db),
):
    return indexing_service.index_status(db)


@router.get("/index/search")
def search_index(
    q: str = Query(..., min_length=1),
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db),
):
    return {"results": indexing_service.search_index(db, q)}
