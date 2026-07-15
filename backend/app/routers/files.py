"""
files.py — Endpoints for workspace files, file preview, and codebase diagnostics.
"""

from fastapi import APIRouter, Depends, HTTPException, Query
from ..utils.auth import get_current_user
from ..services import project_service

router = APIRouter(prefix="/api/project", tags=["project"])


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
