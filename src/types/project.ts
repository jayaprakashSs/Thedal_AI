/** project.ts — Shared project/files and diagnostics types for the frontend. */

export interface ProjectFileNode {
  name: string;
  path: string;
  type: 'file' | 'directory';
  size?: number;
  children?: ProjectFileNode[];
}

export interface DiagnosticsIssue {
  category: string;
  severity: 'high' | 'medium' | 'low';
  message: string;
  file?: string;
}

export interface ProjectHealthResponse {
  issues: DiagnosticsIssue[];
  stats: {
    totalFiles: number;
    loc: number;
    extensions: Record<string, number>;
  };
}
