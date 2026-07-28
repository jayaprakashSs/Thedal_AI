'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  ChevronRight,
  ChevronDown,
  Check,
  FolderOpen,
  X,
} from 'lucide-react';
import { Spinner } from '@/components/ui/Spinner';
import { useLocalFolder } from '@/components/workspace/LocalFolderContext';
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
      path: nextPath,
      handle: handle as FileSystemFileHandleLike,
    });
  }

  return importedEntries;
}

function buildImportedTree(paths: string[], folderName: string) {
  const root: ProjectFileNode = {
    name: folderName,
    path: '',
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
  const { directoryHandle, folderName, refreshKey, setDirectoryHandle: setContextDirectoryHandle } = useLocalFolder();
  const [openedFolderName, setOpenedFolderName] = useState<string | null>(null);
  const [importedNode, setImportedNode] = useState<ProjectFileNode | null>(null);
  const [importedFileHandles, setImportedFileHandles] = useState<ImportedFileHandleMap>({});
  const [importedFileContents, setImportedFileContents] = useState<ImportedFileContentMap>({});
  const [importingFolder, setImportingFolder] = useState(false);
  const [expandedDirs, setExpandedDirs] = useState<Record<string, boolean>>({});

  const toggleDir = (path: string) => {
    setExpandedDirs((prev) => ({ ...prev, [path]: !prev[path] }));
  };

  const refreshFolderEntries = useCallback(async () => {
    if (!directoryHandle) return;
    try {
      const importedEntries = await collectDirectoryFiles(directoryHandle as never);
      const nextImportedFileHandles = Object.fromEntries(
        importedEntries.map((entry) => [entry.path, entry.handle])
      );
      setImportedFileHandles(nextImportedFileHandles);
      setOpenedFolderName(folderName || directoryHandle.name);
      if (importedEntries.length > 0) {
        const tree = buildImportedTree(
          importedEntries.map((entry) => entry.path),
          folderName || directoryHandle.name
        );
        setImportedNode(tree);
      } else {
        setImportedNode(null);
      }
    } catch (e) {
      console.error(e);
    }
  }, [directoryHandle, folderName]);

  useEffect(() => {
    if (directoryHandle) {
      void refreshFolderEntries();
    }
  }, [directoryHandle, refreshKey, refreshFolderEntries]);

  const getImportedFileContent = useCallback(
    async (path: string) => {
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
    },
    [importedFileContents, importedFileHandles]
  );

  const handleFileAttach = async (path: string) => {
    if (importedFileHandles[path]) {
      const content = await getImportedFileContent(path);
      if (content !== null) {
        onAttachFile(path, content);
      }
    }
  };

  const handleFilePreview = async (path: string) => {
    if (importedFileHandles[path]) {
      const content = await getImportedFileContent(path);
      if (content !== null) {
        onSelectFilePreview(path, content);
      }
    }
  };

  const handleImportFolder = async () => {
    setImportingFolder(true);

    try {
      if (typeof window === 'undefined' || !('showDirectoryPicker' in window)) {
        console.error('Folder picker is not supported in this browser.');
        return;
      }

      const dirHandle = await (
        window as Window & {
          showDirectoryPicker: () => Promise<FileSystemDirectoryHandleLike>;
        }
      ).showDirectoryPicker();

      const name = dirHandle.name;
      const importedEntries = await collectDirectoryFiles(dirHandle);

      const nextImportedFileHandles = Object.fromEntries(
        importedEntries.map((entry) => [entry.path, entry.handle])
      );

      setImportedFileHandles(nextImportedFileHandles);
      setImportedFileContents({});
      setOpenedFolderName(name);
      setContextDirectoryHandle(dirHandle as never, name);

      if (importedEntries.length > 0) {
        const tree = buildImportedTree(
          importedEntries.map((entry) => entry.path),
          name
        );
        setImportedNode(tree);
      } else {
        setImportedNode(null);
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return;
      }
      console.error(error);
    } finally {
      setImportingFolder(false);
    }
  };

  const handleClearFolder = () => {
    setOpenedFolderName(null);
    setImportedNode(null);
    setImportedFileHandles({});
    setImportedFileContents({});
    setExpandedDirs({});
    setContextDirectoryHandle(null, null);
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
        <div className="text-[11px] font-mono break-all bg-foreground/[0.03] px-2 py-1.5 rounded-lg border border-border/40 text-foreground mb-3 min-h-[30px] flex items-center justify-between">
          <span className="truncate">{openedFolderName || 'No local folder opened'}</span>
          {openedFolderName && (
            <button
              onClick={handleClearFolder}
              className="ml-1 p-0.5 hover:bg-foreground/10 rounded text-muted-foreground hover:text-foreground transition cursor-pointer"
              title="Close folder"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <button
          onClick={() => void handleImportFolder()}
          disabled={importingFolder}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-border bg-background/80 px-3 py-2 text-xs font-semibold text-foreground transition hover:border-foreground/20 hover:bg-foreground/[0.03] cursor-pointer"
        >
          {importingFolder ? <Spinner size="sm" /> : <span className="material-symbol text-[18px] text-amber-300">folder_open</span>}
          <span>{openedFolderName ? 'Change Local Folder' : 'Open Local Folder'}</span>
        </button>
        <p className="mt-2 text-[11px] text-muted-foreground">
          Shows all folders and files inside the selected local folder.
        </p>
      </div>

      {importingFolder ? (
        <div className="flex items-center justify-center py-12">
          <Spinner size="sm" />
        </div>
      ) : importedNode && importedNode.children && importedNode.children.length > 0 ? (
        <div className="space-y-0.5">
          {importedNode.children.map(renderNode)}
        </div>
      ) : openedFolderName ? (
        <p className="text-xs text-muted-foreground text-center py-6">
          No files found in the opened folder.
        </p>
      ) : (
        <div className="flex flex-col items-center justify-center py-10 text-center px-2">
          <FolderOpen className="h-10 w-10 text-muted-foreground/30 mb-2" />
          <p className="text-xs font-medium text-muted-foreground">No local folder opened</p>
          <p className="text-[11px] text-muted-foreground/60 mt-1">
            Click "Open Local Folder" above to select and view your project files.
          </p>
        </div>
      )}
    </div>
  );
}
