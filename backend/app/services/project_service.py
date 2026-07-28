"""
project_service.py — File system indexer, workspace traversal,
and codebase architecture diagnostics.
"""

import os
import re
from typing import List, Optional, Tuple

from ..config import ROOT_DIR as DEFAULT_ROOT_DIR

ROOT_DIR = DEFAULT_ROOT_DIR

def set_project_root(new_path: str) -> bool:
    global ROOT_DIR
    if os.path.isdir(new_path):
        ROOT_DIR = os.path.abspath(new_path)
        return True
    return False

EXCLUDED_DIRS = {
    "node_modules",
    ".next",
    ".git",
    "__pycache__",
    ".venv",
    "venv",
    "build",
    "dist",
    ".pytest_cache",
}

EXCLUDED_FILES = {
    "package-lock.json",
    "dev.db",
    "dev.db-journal",
    ".DS_Store",
}

SUPPORTED_EXTENSIONS = {
    ".ts",
    ".tsx",
    ".js",
    ".jsx",
    ".py",
    ".json",
    ".prisma",
    ".css",
    ".md",
    ".yml",
    ".yaml",
    "Dockerfile",
}


def list_project_structure(path: Optional[str] = None) -> dict:
    """Traverse the local directory and return a nested tree structure of files."""
    if path is None:
        path = ROOT_DIR
    name = os.path.basename(path) or "root"
    node = {
        "name": name,
        "path": os.path.relpath(path, ROOT_DIR).replace("\\", "/"),
        "type": "directory",
        "children": []
    }
    
    try:
        entries = sorted(os.scandir(path), key=lambda e: (not e.is_dir(), e.name.lower()))
        for entry in entries:
            if entry.is_dir():
                if entry.name in EXCLUDED_DIRS:
                    continue
                node["children"].append(list_project_structure(entry.path))
            else:
                if entry.name in EXCLUDED_FILES:
                    continue
                ext = os.path.splitext(entry.name)[1]
                if ext in SUPPORTED_EXTENSIONS or entry.name in SUPPORTED_EXTENSIONS:
                    node["children"].append({
                        "name": entry.name,
                        "path": os.path.relpath(entry.path, ROOT_DIR).replace("\\", "/"),
                        "type": "file",
                        "size": entry.stat().st_size
                    })
    except OSError:
        pass
        
    return node


def read_project_file(rel_path: str) -> str:
    """Read file content safely within the workspace directory limit."""
    abs_path = os.path.abspath(os.path.join(ROOT_DIR, rel_path))
    if not abs_path.startswith(ROOT_DIR):
        raise PermissionError("Access denied: path is outside the project workspace.")
        
    if not os.path.isfile(abs_path):
        raise FileNotFoundError(f"File not found: {rel_path}")
        
    # Check if the extension is supported to avoid reading binaries
    name = os.path.basename(abs_path)
    ext = os.path.splitext(name)[1]
    if ext not in SUPPORTED_EXTENSIONS and name not in SUPPORTED_EXTENSIONS:
        raise ValueError(f"File type not supported for reading: {name}")
        
    with open(abs_path, "r", encoding="utf-8", errors="ignore") as f:
        return f.read()


def _clean_target_comment(content: str) -> str:
    lines = content.splitlines(keepends=True)
    if lines:
        first_line = lines[0].strip().lower()
        if any(first_line.startswith(prefix) for prefix in [
            "// target:", "// filepath:", "// file:", "// path:", "// filename:",
            "# target:", "# filepath:", "# file:", "# path:", "# filename:",
            "<!-- target:", "<!-- filepath:", "/* target:"
        ]):
            lines = lines[1:]
    return "".join(lines)


def write_project_file(rel_path: str, content: str) -> None:
    """Write file content safely within the workspace directory limit."""
    abs_path = os.path.abspath(os.path.join(ROOT_DIR, rel_path))
    if not abs_path.startswith(ROOT_DIR):
        raise PermissionError("Access denied: path is outside the project workspace.")
        
    # Check if the extension is supported
    name = os.path.basename(abs_path)
    ext = os.path.splitext(name)[1]
    if ext not in SUPPORTED_EXTENSIONS and name not in SUPPORTED_EXTENSIONS:
        raise ValueError(f"File type not supported for writing: {name}")

    cleaned_content = _clean_target_comment(content)
    os.makedirs(os.path.dirname(abs_path), exist_ok=True)
    with open(abs_path, "w", encoding="utf-8") as f:
        f.write(cleaned_content)



def analyze_repository_health() -> Tuple[List[dict], dict]:
    """
    Perform a static analysis scan on folder architecture, configurations, and env keys.
    Returns details of issues found and stats.
    """
    issues = []
    stats = {
        "totalFiles": 0,
        "loc": 0,
        "extensions": {},
    }
    
    # 1. Traversal & Stats
    for root, dirs, files in os.walk(ROOT_DIR):
        dirs[:] = [d for d in dirs if d not in EXCLUDED_DIRS]
        for f in files:
            if f in EXCLUDED_FILES:
                continue
            ext = os.path.splitext(f)[1] or f
            if ext in SUPPORTED_EXTENSIONS or f in SUPPORTED_EXTENSIONS:
                stats["totalFiles"] += 1
                stats["extensions"][ext] = stats["extensions"].get(ext, 0) + 1
                
                abs_path = os.path.join(root, f)
                try:
                    with open(abs_path, "r", encoding="utf-8", errors="ignore") as file_obj:
                        stats["loc"] += sum(1 for _ in file_obj)
                except Exception:
                    pass

    # 2. Check for missing configuration files
    if not os.path.exists(os.path.join(ROOT_DIR, ".env.local")) and not os.path.exists(os.path.join(ROOT_DIR, ".env")):
        issues.append({
            "category": "Configuration",
            "severity": "high",
            "message": "Missing environment file (.env or .env.local). Startup might fail.",
            "file": ".env"
        })
        
    # 3. Check Next.js 16 conventions
    if os.path.exists(os.path.join(ROOT_DIR, "src", "middleware.ts")):
        issues.append({
            "category": "Architecture",
            "severity": "medium",
            "message": "Deprecated 'middleware.ts' found. Next.js 16 requires 'proxy.ts' instead.",
            "file": "src/middleware.ts"
        })
        
    # 4. Check backend/frontend port consistency
    next_config_path = os.path.join(ROOT_DIR, "next.config.ts")
    if os.path.exists(next_config_path):
        try:
            with open(next_config_path, "r") as f:
                content = f.read()
                if "127.0.0.1:8000" not in content and "localhost:8000" not in content and "backendUrl" not in content and "proxy" not in content:
                    issues.append({
                        "category": "Integration",
                        "severity": "medium",
                        "message": "next.config.ts might be missing proxy redirection to backend server on port 8000.",
                        "file": "next.config.ts"
                    })
        except Exception:
            pass

    return issues, stats


def get_flat_files_list() -> List[dict]:
    """Retrieve a flat list of all supported code files in the repository for autocomplete."""
    files_list = []
    for root, dirs, files in os.walk(ROOT_DIR):
        # Filter directories in-place
        dirs[:] = [d for d in dirs if d not in EXCLUDED_DIRS]
        for f in files:
            if f in EXCLUDED_FILES:
                continue
            ext = os.path.splitext(f)[1] or f
            if ext in SUPPORTED_EXTENSIONS or f in SUPPORTED_EXTENSIONS:
                rel_path = os.path.relpath(os.path.join(root, f), ROOT_DIR).replace("\\", "/")
                files_list.append({
                    "name": f,
                    "path": rel_path,
                    "ext": ext
                })
    return sorted(files_list, key=lambda x: x["path"])


def search_workspace(query: str = "") -> List[dict]:
    """Search workspace files and classes/functions/symbols on the fly."""
    query_lower = query.lower()
    results = []
    
    # 1. Get flat list of files
    files = get_flat_files_list()
    
    # 2. Match files by name or path
    for f in files:
        if not query or query_lower in f["name"].lower() or query_lower in f["path"].lower():
            results.append({
                "type": "file",
                "name": f["name"],
                "path": f["path"],
                "detail": f["path"]
            })
            
    # 3. Match symbols inside files if a query is provided
    if query:
        for f in files:
            ext = f["ext"]
            if ext not in [".py", ".ts", ".tsx", ".js", ".jsx"]:
                continue
            try:
                # Use read_project_file to respect boundaries
                content = read_project_file(f["path"])
                lines = content.splitlines()
                for line_idx, line in enumerate(lines):
                    # Check Python definitions
                    if ext == ".py":
                        match = re.match(r"^\s*(class|def)\s+([a-zA-Z_][a-zA-Z0-9_]*)", line)
                        if match:
                            sym_type, sym_name = match.groups()
                            if query_lower in sym_name.lower():
                                results.append({
                                    "type": "symbol",
                                    "name": sym_name,
                                    "path": f["path"],
                                    "detail": f"{sym_type} in {f['name']} (Line {line_idx+1})",
                                    "line": line_idx + 1,
                                    "snippet": line.strip()
                                })
                    # Check JS/TS definitions
                    elif ext in [".ts", ".tsx", ".js", ".jsx"]:
                        match = re.match(r"^\s*(export\s+)?(class|interface|type|function|const)\s+([a-zA-Z_][a-zA-Z0-9_]*)", line)
                        if match:
                            _, sym_type, sym_name = match.groups()
                            if query_lower in sym_name.lower():
                                results.append({
                                    "type": "symbol",
                                    "name": sym_name,
                                    "path": f["path"],
                                    "detail": f"{sym_type} in {f['name']} (Line {line_idx+1})",
                                    "line": line_idx + 1,
                                    "snippet": line.strip()
                                })
            except Exception:
                continue

    # Sort results so files appear first, then symbols, then alphabetically
    results.sort(key=lambda x: (x["type"] != "file", x["name"].lower()))
    return results[:50]
