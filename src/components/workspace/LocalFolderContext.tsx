'use client';

/**
 * LocalFolderContext — Shares the browser File System Access API directory handle
 * across the workspace. FileExplorer sets it; ChatMessageList reads it to write
 * generated files directly into the user's locally opened folder.
 */

import React, { createContext, useContext, useState, useCallback } from 'react';

type FileSystemDirectoryHandleLike = {
  kind: 'directory';
  name: string;
  values: () => AsyncIterable<{ kind: string; name: string }>;
  getFileHandle: (
    name: string,
    options?: { create?: boolean }
  ) => Promise<FileSystemFileHandleWithWriter>;
  getDirectoryHandle: (
    name: string,
    options?: { create?: boolean }
  ) => Promise<FileSystemDirectoryHandleLike>;
};

type FileSystemFileHandleWithWriter = {
  kind: 'file';
  name: string;
  createWritable: () => Promise<{
    write: (data: string) => Promise<void>;
    close: () => Promise<void>;
  }>;
};

type LocalFolderState = {
  directoryHandle: FileSystemDirectoryHandleLike | null;
  folderName: string | null;
  refreshKey: number;
  setDirectoryHandle: (handle: FileSystemDirectoryHandleLike | null, name: string | null) => void;
  writeFileToLocalFolder: (relativePath: string, content: string) => Promise<void>;
  triggerRefresh: () => void;
};

const LocalFolderContext = createContext<LocalFolderState>({
  directoryHandle: null,
  folderName: null,
  refreshKey: 0,
  setDirectoryHandle: () => {},
  writeFileToLocalFolder: async () => {},
  triggerRefresh: () => {},
});

export function LocalFolderProvider({ children }: { children: React.ReactNode }) {
  const [directoryHandle, setDirHandleState] = useState<FileSystemDirectoryHandleLike | null>(null);
  const [folderName, setFolderName] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState<number>(0);

  const triggerRefresh = useCallback(() => {
    setRefreshKey((k) => k + 1);
  }, []);

  const setDirectoryHandle = useCallback(
    (handle: FileSystemDirectoryHandleLike | null, name: string | null) => {
      setDirHandleState(handle);
      setFolderName(name);
      setRefreshKey((k) => k + 1);
    },
    []
  );

  /**
   * Writes a file (relative path like "src/App.jsx") into the locally opened folder.
   * Creates intermediate directories as needed, then triggers a folder refresh.
   */
  const writeFileToLocalFolder = useCallback(
    async (relativePath: string, content: string) => {
      if (!directoryHandle) {
        throw new Error('No local folder is open. Please open a folder first using the Files panel.');
      }

      const segments = relativePath.split('/').filter(Boolean);
      const fileName = segments.pop()!;
      let currentDir: FileSystemDirectoryHandleLike = directoryHandle;

      // Navigate/create nested directories
      for (const segment of segments) {
        currentDir = await currentDir.getDirectoryHandle(segment, { create: true });
      }

      // Create/overwrite file
      const fileHandle = await currentDir.getFileHandle(fileName, { create: true });
      const writable = await fileHandle.createWritable();
      await writable.write(content);
      await writable.close();

      // Trigger automatic tree refresh in FileExplorer
      triggerRefresh();
    },
    [directoryHandle, triggerRefresh]
  );

  return (
    <LocalFolderContext.Provider
      value={{ directoryHandle, folderName, refreshKey, setDirectoryHandle, writeFileToLocalFolder, triggerRefresh }}
    >
      {children}
    </LocalFolderContext.Provider>
  );
}

export function useLocalFolder() {
  return useContext(LocalFolderContext);
}
