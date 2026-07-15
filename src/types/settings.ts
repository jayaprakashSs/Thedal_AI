import type { AssistantMode } from './ai';

export interface ProfileSettings {
  name: string;
  email: string;
  timezone: string;
  language: string;
}

export interface AISettings {
  provider: string;
  model: string;
  temperature: number;
  maxTokens: number;
  streamResponses: boolean;
  responseStyle: 'concise' | 'balanced' | 'detailed';
}

export interface ChatSettings {
  saveHistory: boolean;
  enterToSend: boolean;
  showTimestamps: boolean;
  collapseCodeBlocks: boolean;
}

export interface AppearanceSettings {
  theme: 'light' | 'dark';
  accentColor: string;
  compactMode: boolean;
}

export interface EditorSettings {
  tabSize: 2 | 4;
  softWrap: boolean;
  lineNumbers: boolean;
  minimap: boolean;
}

export interface WorkspaceSettings {
  defaultMode: AssistantMode;
  enableAnalytics: boolean;
  enableProjectAnalysis: boolean;
  enableCodeGeneration: boolean;
  fileUploadLimitMb: number;
  autoProjectContext: boolean;
  includeSecurityReview: boolean;
  includeOptimizationSuggestions: boolean;
  askBeforeDestructive: boolean;
}

export interface APISettings {
  openrouterConfigured: boolean;
  openrouterMasked?: string | null;
  githubConfigured: boolean;
  githubMasked?: string | null;
  webhookConfigured: boolean;
  webhookMasked?: string | null;
}

export interface IntegrationSettings {
  githubConnected: boolean;
  figmaConnected: boolean;
  notionConnected: boolean;
  slackConnected: boolean;
  driveConnected: boolean;
}

export interface SecuritySettings {
  sessionTimeoutMinutes: number;
  passwordLastChangedLabel: string;
  twoFactorEnabled: boolean;
}

export interface UsageSettings {
  totalRequests: number;
  totalTokens: number;
  averageLatencyMs: number;
  topModel?: string | null;
  successRate: number;
}

export interface SettingsState {
  profile: ProfileSettings;
  ai: AISettings;
  chat: ChatSettings;
  appearance: AppearanceSettings;
  editor: EditorSettings;
  workspace: WorkspaceSettings;
  api: APISettings;
  integrations: IntegrationSettings;
  security: SecuritySettings;
  usage: UsageSettings;
}

export interface ApiKeysUpdateRequest {
  openrouterApiKey?: string;
  githubToken?: string;
  webhookUrl?: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}
