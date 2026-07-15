"""settings.py - Pydantic schemas for user settings endpoints."""

from typing import Literal, Optional
from pydantic import BaseModel, EmailStr, Field, HttpUrl


ThemeValue = Literal["light", "dark"]
ResponseStyle = Literal["concise", "balanced", "detailed"]
AssistantMode = Literal["general", "code", "debug", "explain", "refactor", "sql", "architecture"]


class ProfileSettings(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    timezone: str = "UTC"
    language: str = Field(default="en", min_length=2, max_length=10)


class AISettings(BaseModel):
    provider: str = "openrouter"
    model: str
    temperature: float = Field(ge=0, le=2, default=0.2)
    maxTokens: int = Field(ge=256, le=16384, default=4096)
    streamResponses: bool = True
    responseStyle: ResponseStyle = "concise"


class ChatSettings(BaseModel):
    saveHistory: bool = True
    enterToSend: bool = True
    showTimestamps: bool = True
    collapseCodeBlocks: bool = False


class AppearanceSettings(BaseModel):
    theme: ThemeValue = "dark"
    accentColor: str = Field(default="amber", min_length=3, max_length=20)
    compactMode: bool = False


class EditorSettings(BaseModel):
    tabSize: Literal[2, 4] = 2
    softWrap: bool = True
    lineNumbers: bool = True
    minimap: bool = False


class WorkspaceSettings(BaseModel):
    defaultMode: AssistantMode = "general"
    enableAnalytics: bool = True
    enableProjectAnalysis: bool = True
    enableCodeGeneration: bool = True
    fileUploadLimitMb: int = Field(ge=1, le=100, default=10)
    autoProjectContext: bool = True
    includeSecurityReview: bool = True
    includeOptimizationSuggestions: bool = True
    askBeforeDestructive: bool = True


class APISettings(BaseModel):
    openrouterConfigured: bool
    openrouterMasked: Optional[str] = None
    githubConfigured: bool
    githubMasked: Optional[str] = None
    webhookConfigured: bool
    webhookMasked: Optional[str] = None


class IntegrationSettings(BaseModel):
    githubConnected: bool = False
    figmaConnected: bool = False
    notionConnected: bool = False
    slackConnected: bool = False
    driveConnected: bool = False


class UsageSettings(BaseModel):
    totalRequests: int = 0
    totalTokens: int = 0
    averageLatencyMs: int = 0
    topModel: Optional[str] = None
    successRate: float = 100


class SecuritySettings(BaseModel):
    sessionTimeoutMinutes: int = 10080
    passwordLastChangedLabel: str = "Account password active"
    twoFactorEnabled: bool = False


class SettingsBundle(BaseModel):
    profile: ProfileSettings
    ai: AISettings
    chat: ChatSettings
    appearance: AppearanceSettings
    editor: EditorSettings
    workspace: WorkspaceSettings
    api: APISettings
    integrations: IntegrationSettings
    security: SecuritySettings
    usage: UsageSettings


class APIKeysUpdateRequest(BaseModel):
    openrouterApiKey: Optional[str] = None
    githubToken: Optional[str] = None
    webhookUrl: Optional[HttpUrl] = None


class ChangePasswordRequest(BaseModel):
    currentPassword: str = Field(min_length=8, max_length=200)
    newPassword: str = Field(min_length=8, max_length=200)
