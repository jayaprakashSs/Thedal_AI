'use client';

import React, { useEffect, useState } from 'react';
import { Folder, File, ChevronRight, ChevronDown, Check, Eye } from 'lucide-react';
import { Spinner } from '@/components/ui/Spinner';
import type { ProjectFileNode } from '@/types/project';

interface FileExplorerProps {
  onAttachFile: (path: string, content: string) => void;
  attachedFiles: string[];
  onSelectFilePreview: (path: string, content: string) => void;
}

export function FileExplorer({
  onAttachFile,
  attachedFiles,
  onSelectFilePreview,
}: FileExplorerProps) {
  const [rootNode, setRootNode] = useState<ProjectFileNode | null>(null);
  const [loading, setLoading] = useState(true);
  const [expandedDirs, setExpandedDirs] = useState<Record<string, boolean>>({
    '': true, // root expanded
  });

  const loadStructure = async () => {
    try {
      const res = await fetch('/api/project/files');
      if (res.ok) {
        setRootNode(await res.json());
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timeout = setTimeout(() => {
      void loadStructure();
    }, 0);
    return () => clearTimeout(timeout);
  }, []);

  const toggleDir = (path: string) => {
    setExpandedDirs((prev) => ({ ...prev, [path]: !prev[path] }));
  };

  const handleFileAttach = async (path: string) => {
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

  const renderNode = (node: ProjectFileNode) => {
    const isDir = node.type === 'directory';
    const isExpanded = expandedDirs[node.path];
    const isAttached = attachedFiles.includes(node.path);

    if (isDir) {
      return (
        <div key={node.path} className="select-none">
          <button
            onClick={() => toggleDir(node.path)}
            className="flex w-full items-center gap-1.5 py-1 px-1 rounded-lg text-xs font-semibold text-foreground/80 hover:bg-foreground/[0.03] text-left transition-colors cursor-pointer"
          >
            {isExpanded ? (
              <ChevronDown className="h-3 w-3 text-muted-foreground" />
            ) : (
              <ChevronRight className="h-3 w-3 text-muted-foreground" />
            )}
            <Folder className="h-3.5 w-3.5 text-blue-400" />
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

    return (
      <div
        key={node.path}
        className="group flex items-center justify-between py-1 px-1 pl-4 rounded-lg text-xs hover:bg-foreground/[0.03] transition-colors"
      >
        <span className="flex items-center gap-2 text-muted-foreground group-hover:text-foreground truncate flex-1 min-w-0 mr-2">
          <File className="h-3.5 w-3.5 text-zinc-400 flex-shrink-0" />
          <span className="truncate">{node.name}</span>
        </span>

        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={() => handleFilePreview(node.path)}
            className="p-1 rounded hover:bg-foreground/5 text-muted-foreground hover:text-foreground cursor-pointer"
            title="Preview file"
          >
            <Eye className="h-3 w-3" />
          </button>
          <button
            onClick={() => handleFileAttach(node.path)}
            disabled={isAttached}
            className={`p-1 rounded hover:bg-foreground/5 cursor-pointer ${
              isAttached ? 'text-emerald-500' : 'text-muted-foreground hover:text-foreground'
            }`}
            title={isAttached ? 'Attached' : 'Attach to context'}
          >
            {isAttached ? <Check className="h-3 w-3" /> : <span className="text-[10px] font-bold">+</span>}
          </button>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Spinner size="sm" />
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto px-4 py-3 space-y-1">
      {rootNode?.children?.map(renderNode)}
      {(!rootNode || !rootNode.children || rootNode.children.length === 0) && (
        <p className="text-xs text-muted-foreground text-center py-6">No files mapped in workspace.</p>
      )}
    </div>
  );
}
