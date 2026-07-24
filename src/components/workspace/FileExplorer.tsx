'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  ChevronRight,
  ChevronDown,
  Check,
} from 'lucide-react';
import { Spinner } from '@/components/ui/Spinner';
import type { ProjectFileNode } from '@/types/project';

interface FileExplorerProps {
  onAttachFile: (path: string, content: string) => void;
  attachedFiles: string[];
  onSelectFilePreview: (path: string, content: string) => void;
}

type ImportedFileContentMap = Record<string, string>;
type ImportedFileHandleMap = Record<string, FileSystemFileHandleLike>;

type FileSystemHandleLike = {
  kind: 'file' | 'directory';
  name: string;
};

type FileSystemFileHandleLike = FileSystemHandleLike & {
  getFile: () => Promise<File>;
};

type FileSystemDirectoryHandleLike = FileSystemHandleLike & {
  values: () => AsyncIterable<FileSystemHandleLike>;
};

function getFileMetadata(fileName: string) {
  const extensionIndex = fileName.lastIndexOf('.');
  const extension = extensionIndex >= 0 ? fileName.slice(extensionIndex).toLowerCase() : '';

  if (['.ts', '.tsx', '.js', '.jsx'].includes(extension)) {
    return { symbol: 'code', iconClassName: 'text-sky-400', badge: extension.replace('.', '').toUpperCase() };
  }

  if (extension === '.json') {
    return { symbol: 'data_object', iconClassName: 'text-amber-400', badge: 'JSON' };
  }

  if (['.yml', '.yaml'].includes(extension)) {
    return { symbol: 'settings', iconClassName: 'text-lime-400', badge: 'YAML' };
  }

  if (extension === '.css') {
    return { symbol: 'palette', iconClassName: 'text-pink-400', badge: 'CSS' };
  }

  if (extension === '.prisma') {
    return { symbol: 'schema', iconClassName: 'text-cyan-300', badge: 'PRISMA' };
  }

  if (['.md', '.mdx'].includes(extension)) {
    return { symbol: 'article', iconClassName: 'text-violet-300', badge: 'MD' };
  }

  if (extension === '.txt' || fileName === 'Dockerfile') {
    return {
      symbol: fileName === 'Dockerfile' ? 'deployed_code' : 'description',
      iconClassName: 'text-zinc-300',
      badge: fileName === 'Dockerfile' ? 'DOCKER' : 'TEXT',
    };
  }

  return {
    symbol: 'draft',
    iconClassName: 'text-zinc-400',
    badge: extension ? extension.replace('.', '').toUpperCase() : 'FILE',
  };
}

async function readLocalFile(file: File) {
  return file.text();
}

async function collectDirectoryFiles(
  directoryHandle: FileSystemDirectoryHandleLike,
  currentPath = '',
): Promise<Array<{ path: string; handle: FileSystemFileHandleLike }>> {
  const importedEntries: Array<{ path: string; handle: FileSystemFileHandleLike }> = [];

  for await (const handle of directoryHandle.values()) {
    const nextPath = currentPath ? `${currentPath}/${handle.name}` : handle.name;

    if (handle.kind === 'directory') {
      const nestedEntries = await collectDirectoryFiles(
        handle as FileSystemDirectoryHandleLike,
        nextPath,
      );
      importedEntries.push(...nestedEntries);
      continue;
    }

    importedEntries.push({
      path: `local/${nextPath}`,
      handle: handle as FileSystemFileHandleLike,
    });
  }

  return importedEntries;
}

function buildImportedTree(paths: string[]) {
  const root: ProjectFileNode = {
    name: 'Imported Folder',
    path: '__imported__',
    type: 'directory',
    children: [],
  };

  for (const fullPath of paths) {
    const segments = fullPath.split('/').filter(Boolean);
    let current = root;

    segments.forEach((segment, index) => {
      const isFile = index === segments.length - 1;
      current.children ??= [];

      let child = current.children.find(
        (entry) => entry.name === segment && entry.type === (isFile ? 'file' : 'directory'),
      );

      if (!child) {
        child = {
          name: segment,
          path: segments.slice(0, index + 1).join('/'),
          type: isFile ? 'file' : 'directory',
          children: isFile ? undefined : [],
        };
        current.children.push(child);
        current.children.sort((a, b) => {
          if (a.type !== b.type) return a.type === 'directory' ? -1 : 1;
          return a.name.localeCompare(b.name);
        });
      }

      current = child;
    });
  }

  return root;
}

export function FileExplorer({
  onAttachFile,
  attachedFiles,
  onSelectFilePreview,
}: FileExplorerProps) {
  const [rootNode, setRootNode] = useState<ProjectFileNode | null>(null);
  const [loading, setLoading] = useState(true);
  const [workspacePath, setWorkspacePath] = useState<string | null>(null);
  const [expandedDirs, setExpandedDirs] = useState<Record<string, boolean>>({
    '': true, // root expanded
    __imported__: true,
  });

  // Browser local-folder states
  const [importedNode, setImportedNode] = useState<ProjectFileNode | null>(null);
  const [importedFileHandles, setImportedFileHandles] = useState<ImportedFileHandleMap>({});
  const [importedFileContents, setImportedFileContents] = useState<ImportedFileContentMap>({});
  const [importingFolder, setImportingFolder] = useState(false);
  const [showImportedOnly, setShowImportedOnly] = useState(false);

  const fetchWorkspacePath = useCallback(async () => {
    try {
      const res = await fetch('/api/project/workspace-path');
      if (res.ok) {
        const data = await res.json();
        setWorkspacePath(data.workspace);
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  const loadStructure = useCallback(async () => {
    try {
      await fetchWorkspacePath();
      const res = await fetch('/api/project/files');
      if (res.ok) {
        setRootNode(await res.json());
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [fetchWorkspacePath]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      void loadStructure();
    }, 0);
    return () => clearTimeout(timeout);
  }, [loadStructure]);

  const toggleDir = (path: string) => {
    setExpandedDirs((prev) => ({ ...prev, [path]: !prev[path] }));
  };

  const getImportedFileContent = useCallback(async (path: string) => {
    const cachedContent = importedFileContents[path];
    if (cachedContent !== undefined) {
      return cachedContent;
    }

    const handle = importedFileHandles[path];
    if (!handle) {
      return null;
    }

    const file = await handle.getFile();
    const content = await readLocalFile(file);
    setImportedFileContents((prev) => ({ ...prev, [path]: content }));
    return content;
  }, [importedFileContents, importedFileHandles]);

  const handleFileAttach = async (path: string) => {
    if (importedFileHandles[path]) {
      const content = await getImportedFileContent(path);
      if (content !== null) {
        onAttachFile(path, content);
      }
      return;
    }

    try {
      const res = await fetch(`/api/project/files/content?path=${encodeURIComponent(path)}`);
      if (res.ok) {
        const data = await res.json();
        onAttachFile(path, data.content);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleFilePreview = async (path: string) => {
    if (importedFileHandles[path]) {
      const content = await getImportedFileContent(path);
      if (content !== null) {
        onSelectFilePreview(path, content);
      }
      return;
    }

    try {
      const res = await fetch(`/api/project/files/content?path=${encodeURIComponent(path)}`);
      if (res.ok) {
        const data = await res.json();
        onSelectFilePreview(path, data.content);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleImportFolder = async () => {
    setImportingFolder(true);
    setLoading(true);

    try {
      if (typeof window === 'undefined' || !('showDirectoryPicker' in window)) {
        console.error('Folder picker is not supported in this browser.');
        return;
      }

      const directoryHandle = await (
        window as Window & {
          showDirectoryPicker: () => Promise<FileSystemDirectoryHandleLike>;
        }
      ).showDirectoryPicker();
      const importedEntries = await collectDirectoryFiles(directoryHandle);

      const nextImportedFileHandles = Object.fromEntries(
        importedEntries.map((entry) => [entry.path, entry.handle]),
      );

      setImportedFileHandles(nextImportedFileHandles);
      setImportedFileContents({});
      setImportedNode(importedEntries.length > 0 ? buildImportedTree(importedEntries.map((entry) => entry.path)) : null);
      setExpandedDirs((prev) => ({ ...prev, __imported__: true }));
      setShowImportedOnly(importedEntries.length > 0);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return;
      }
      console.error(error);
    } finally {
      setImportingFolder(false);
      setLoading(false);
    }
  };



  const renderNode = (node: ProjectFileNode) => {
    const isDir = node.type === 'directory';
    const isExpanded = expandedDirs[node.path];
    const isAttached = attachedFiles.includes(node.path);

    if (isDir) {
      return (
        <div key={node.path} className="select-none">
          <button
            onClick={() => toggleDir(node.path)}
            className="flex w-full items-center gap-1.5 rounded-lg px-1.5 py-1.5 text-left text-xs font-semibold text-foreground/80 transition-colors hover:bg-foreground/[0.03] cursor-pointer"
          >
            {isExpanded ? (
              <ChevronDown className="h-3 w-3 text-muted-foreground" />
            ) : (
              <ChevronRight className="h-3 w-3 text-muted-foreground" />
            )}
            {isExpanded ? (
              <span className="material-symbol text-[18px] text-amber-300">folder_open</span>
            ) : (
              <span className="material-symbol text-[18px] text-blue-400">folder</span>
            )}
            <span className="truncate">{node.name}</span>
          </button>
          {isExpanded && node.children && (
            <div className="pl-3.5 border-l border-border/40 ml-2 space-y-0.5 mt-0.5">
              {node.children.map(renderNode)}
            </div>
          )}
        </div>
      );
    }

    const { symbol, iconClassName, badge } = getFileMetadata(node.name);

    return (
      <div
        key={node.path}
        onDoubleClick={() => void handleFilePreview(node.path)}
        className="group flex w-full items-center justify-between rounded-lg py-1.5 pl-4 pr-1.5 text-left text-xs transition-colors hover:bg-foreground/[0.03]"
        title="Double-click to open file content"
      >
        <span className="mr-2 flex min-w-0 flex-1 items-center gap-2 truncate text-muted-foreground group-hover:text-foreground">
          <span className={`material-symbol flex-shrink-0 text-[18px] ${iconClassName}`}>{symbol}</span>
          <span className="truncate font-medium text-foreground/90">{node.name}</span>
          <span className="rounded-md border border-border/60 bg-foreground/[0.03] px-1.5 py-0.5 text-[9px] font-bold tracking-wide text-muted-foreground">
            {badge}
          </span>
        </span>

        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            void handleFileAttach(node.path);
          }}
          disabled={isAttached}
          className={`ml-2 flex h-5 w-5 items-center justify-center rounded transition-colors cursor-pointer ${
            isAttached ? 'text-emerald-500' : 'text-muted-foreground/50 hover:text-muted-foreground'
          }`}
          title={isAttached ? 'Attached' : 'Attach to context'}
        >
          {isAttached ? <Check className="h-3 w-3" /> : <span className="text-[10px] font-bold">+</span>}
        </button>
      </div>
    );
  };

  return (
    <div className="h-full overflow-y-auto px-4 py-3 space-y-1">
      <div className="mb-3 rounded-xl border border-border/60 bg-card/60 p-2.5">
        <div className="text-[11px] font-semibold text-muted-foreground mb-1 select-none">
          Active Workspace Root:
        </div>
        <div className="text-[11px] font-mono break-all bg-foreground/[0.03] px-2 py-1.5 rounded-lg border border-border/40 text-foreground mb-3 min-h-[30px] flex items-center">
          {showImportedOnly ? 'Opened Local Folder' : (workspacePath === null ? 'Loading...' : (workspacePath || 'Default local project folder'))}
        </div>

        <button
          onClick={() => void handleImportFolder()}
          disabled={loading || importingFolder}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-border bg-background/80 px-3 py-2 text-xs font-semibold text-foreground transition hover:border-foreground/20 hover:bg-foreground/[0.03]"
        >
          {importingFolder ? <Spinner size="sm" /> : <span className="material-symbol text-[18px] text-amber-300">folder_open</span>}
          <span>Open Local Folder</span>
        </button>
        <p className="mt-2 text-[11px] text-muted-foreground">
          Shows all folders and files inside the selected local folder.
        </p>

        {showImportedOnly && (
          <button
            onClick={() => {
              setShowImportedOnly(false);
              setImportedNode(null);
              setImportedFileHandles({});
              setImportedFileContents({});
            }}
            className="mt-2 w-full rounded-lg border border-border bg-background/80 px-3 py-1.5 text-[11px] font-semibold text-muted-foreground transition hover:text-foreground hover:border-foreground/20 hover:bg-foreground/[0.03]"
          >
            Back to project files
          </button>
        )}
      </div>

      {(loading || importingFolder) && !rootNode && !importedNode ? (
        <div className="flex items-center justify-center py-12">
          <Spinner size="sm" />
        </div>
      ) : (
        <>
          {showImportedOnly && importedNode && (
            <div className="space-y-1">
              {renderNode(importedNode)}
            </div>
          )}
          {!showImportedOnly && workspacePath && rootNode?.children?.map(renderNode)}
          {((showImportedOnly && !importedNode) || (!showImportedOnly && (!workspacePath || !rootNode || !rootNode.children || rootNode.children.length === 0))) && (
            <p className="text-xs text-muted-foreground text-center py-6">
              {!workspacePath ? 'Please select a folder to view files.' : 'No files mapped in workspace.'}
            </p>
          )}
        </>
      )}
    </div>
  );
}
