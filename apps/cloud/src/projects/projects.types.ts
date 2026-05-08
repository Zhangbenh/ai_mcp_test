export const projectStepValues = [
  "project_created",
  "requirements_clarification",
  "brief_confirmed",
  "hardware_planning",
  "wiring_planning",
  "code_generation",
  "build_preparation",
  "flash_preparation",
  "debugging"
] as const;

export type ProjectStep = (typeof projectStepValues)[number];

export type UserRecord = {
  id: string;
  displayName: string;
  createdAt: string;
  updatedAt: string;
};

export type ProjectRecord = {
  id: string;
  ownerUserId: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
};

export type ProjectVersionRecord = {
  id: string;
  projectId: string;
  versionNumber: number;
  currentStep: ProjectStep;
  createdAt: string;
  updatedAt: string;
};

export type ProjectBriefGlossaryEntry = {
  term: string;
  explanation: string;
};

export type ProjectBriefRiskLevel = "none" | "high";

export type ProjectBriefStatus = "draft" | "blocked";

export type ProjectBriefRecord = {
  id: string;
  projectId: string;
  projectVersionId: string;
  sourceSkillId: string;
  status: ProjectBriefStatus;
  summary: string;
  projectGoal: string;
  coreFeatures: string[];
  keyConstraints: string[];
  riskPoints: string[];
  pendingConfirmations: string[];
  clarifyingQuestions: string[];
  glossary: ProjectBriefGlossaryEntry[];
  audience: string;
  rationale: string;
  riskLevel: ProjectBriefRiskLevel;
  matchedRiskKeywords: string[];
  createdAt: string;
  updatedAt: string;
};

export type ProjectContextRecord = {
  contextId: string;
  projectId: string;
  projectVersionId: string;
  sourceBriefId: string;
  summary: string;
  projectGoal: string;
  coreFeatures: string[];
  keyConstraints: string[];
  confirmedAt: string;
  createdAt: string;
  updatedAt: string;
};

export type ManualConfirmationOrigin = "cloud" | "companion_local";

export type ManualConfirmationSyncState =
  | "synced"
  | "pending_sync"
  | "sync_failed";

export type ManualConfirmationStatus =
  | "pending"
  | "resolved"
  | "expired"
  | "canceled";

export type ManualConfirmationTriggerStep =
  | "clarify_requirement"
  | "recommend_hardware"
  | "generate_wiring_plan"
  | "generate_code_bundle"
  | "build"
  | "flash"
  | "serial"
  | "debug";

export type ManualConfirmationSourceObjectType =
  | "project_brief"
  | "hardware_plan"
  | "wiring_plan"
  | "safety_review"
  | "build_job"
  | "flash_job"
  | "debug_session"
  | "external_evidence";

export type ManualConfirmationCandidateAction = {
  actionKey: string;
  label: string;
  requiresComment: boolean;
  nextStep?: string;
};

export type ManualConfirmationRecord = {
  confirmationId: string;
  projectId: string;
  projectVersionId: string;
  recordOrigin: ManualConfirmationOrigin;
  syncState: ManualConfirmationSyncState;
  status: ManualConfirmationStatus;
  triggerStep: ManualConfirmationTriggerStep;
  reasonCode: string;
  summary: string;
  sourceObjectType: ManualConfirmationSourceObjectType;
  sourceObjectId: string;
  policySnapshotVersion: string;
  candidateActions: ManualConfirmationCandidateAction[];
  evidenceRefs: string[];
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
};

export type ClarificationConversationMessageRole =
  | "user"
  | "assistant"
  | "system";

export type ClarificationConversationMessageRecord = {
  messageId: string;
  projectId: string;
  projectVersionId: string;
  step: ProjectStep;
  role: ClarificationConversationMessageRole;
  content: string;
  createdAt: string;
};

export type ClarificationConversationRecord = {
  conversationId: string;
  projectId: string;
  projectVersionId: string;
  currentStep: ProjectStep;
  suggestedQuestions: string[];
  messages: ClarificationConversationMessageRecord[];
  createdAt: string;
  updatedAt: string;
};

export type TaskEventRecord = {
  id: string;
  projectId: string;
  projectVersionId: string;
  sequence: number;
  type: string;
  step: ProjectStep;
  createdAt: string;
  payload: Record<string, string>;
};

export type ProjectStoreState = {
  schemaVersion: number;
  users: UserRecord[];
  projects: ProjectRecord[];
  projectVersions: ProjectVersionRecord[];
  projectBriefs: ProjectBriefRecord[];
  projectContexts: ProjectContextRecord[];
  manualConfirmations: ManualConfirmationRecord[];
  clarificationConversationMessages: ClarificationConversationMessageRecord[];
  taskEvents: TaskEventRecord[];
};

export type CreateProjectRequest = {
  name: string;
  description?: string;
  ownerName: string;
};

export type ProjectListItem = {
  id: string;
  name: string;
  description: string;
  ownerName: string;
  currentVersionId: string;
  currentStep: ProjectStep;
  versionNumber: number;
  updatedAt: string;
  eventCount: number;
};

export type ProjectListResponse = {
  items: ProjectListItem[];
};

export type ManualConfirmationListResponse = {
  items: ManualConfirmationRecord[];
};

export type ProjectDetailResponse = {
  owner: UserRecord;
  project: ProjectRecord;
  currentVersion: ProjectVersionRecord;
  versions: ProjectVersionRecord[];
  projectBrief: ProjectBriefRecord | null;
  projectContext: ProjectContextRecord | null;
  manualConfirmations: ManualConfirmationRecord[];
  clarificationConversation: ClarificationConversationRecord | null;
  events: TaskEventRecord[];
};
