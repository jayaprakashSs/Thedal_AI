/** ai.ts — Shared AI/chat types used across frontend. */

export type AssistantMode =
  | 'general'
  | 'code'
  | 'debug'
  | 'explain'
  | 'refactor'
  | 'sql'
  | 'architecture';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatThread {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface PromptTemplate {
  id: string;
  name: string;
  description: string;
  content: string;
  mode: AssistantMode;
  createdAt: string;
}

export interface SavedSnippet {
  id: string;
  title: string;
  code: string;
  language: string;
  threadId?: string | null;
  createdAt: string;
}

export interface ThreadsResponse {
  threads: ChatThread[];
  total?: number;
  page?: number;
  page_size?: number;
}

export interface ThreadDetailResponse {
  thread: ChatThread;
  messages: (ChatMessage & { id: string; created_at: string })[];
  total?: number;
  page?: number;
  page_size?: number;
}

export interface CreateThreadResponse {
  thread: ChatThread;
}

export interface RenameThreadRequest {
  title: string;
}
