export type ProjectStep =
  | "project_created"
  | "requirements_clarification"
  | "brief_confirmed"
  | "hardware_planning"
  | "wiring_planning"
  | "code_generation"
  | "build_preparation"
  | "flash_preparation"
  | "debugging";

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

export type ProjectBriefGlossaryEntry = {
  term: string;
  explanation: string;
};

export type ProjectBriefStatus = "draft" | "blocked";

export type ProjectBriefRiskLevel = "none" | "high";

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
  recordOrigin: "cloud" | "companion_local";
  syncState: "synced" | "pending_sync" | "sync_failed";
  status: "pending" | "resolved" | "expired" | "canceled";
  triggerStep:
    | "clarify_requirement"
    | "recommend_hardware"
    | "generate_wiring_plan"
    | "generate_code_bundle"
    | "build"
    | "flash"
    | "serial"
    | "debug";
  reasonCode: string;
  summary: string;
  sourceObjectType:
    | "project_brief"
    | "hardware_plan"
    | "wiring_plan"
    | "safety_review"
    | "build_job"
    | "flash_job"
    | "debug_session"
    | "external_evidence";
  sourceObjectId: string;
  policySnapshotVersion: string;
  candidateActions: ManualConfirmationCandidateAction[];
  evidenceRefs: string[];
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
};

export type ClarificationConversationMessageRecord = {
  messageId: string;
  role: "user" | "assistant" | "system";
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

export type CreateProjectInput = {
  name: string;
  ownerName: string;
  description?: string;
};

export type UpdateProjectBriefInput = {
  projectGoal: string;
  coreFeatures: string[];
  keyConstraints: string[];
  riskPoints: string[];
  pendingConfirmations: string[];
  clarifyingQuestions: string[];
};

export type SendClarificationMessageInput = {
  message: string;
};

const defaultCloudApiBaseUrl = "http://localhost:4000";

export function getCloudApiBaseUrl() {
  return (
    process.env.MCU_CLOUD_API_BASE_URL ??
    process.env.NEXT_PUBLIC_CLOUD_API_BASE_URL ??
    defaultCloudApiBaseUrl
  );
}

export async function fetchProjects(
  cloudBaseUrl: string,
  fetchImpl: typeof fetch = fetch
) {
  const response = await fetchImpl(`${cloudBaseUrl}/projects`, {
    cache: "no-store",
    headers: {
      accept: "application/json"
    }
  });

  return parseResponse<ProjectListResponse>(response, "读取项目列表失败");
}

export async function fetchProjectDetail(
  cloudBaseUrl: string,
  projectId: string,
  fetchImpl: typeof fetch = fetch
) {
  const response = await fetchImpl(`${cloudBaseUrl}/projects/${projectId}`, {
    cache: "no-store",
    headers: {
      accept: "application/json"
    }
  });

  return parseResponse<ProjectDetailResponse>(response, "读取项目详情失败");
}

export async function createProject(
  cloudBaseUrl: string,
  payload: CreateProjectInput,
  fetchImpl: typeof fetch = fetch
) {
  const response = await fetchImpl(`${cloudBaseUrl}/projects`, {
    method: "POST",
    headers: {
      accept: "application/json",
      "content-type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  return parseResponse<ProjectDetailResponse>(response, "创建项目失败");
}

export async function advanceProjectWorkflow(
  cloudBaseUrl: string,
  projectId: string,
  fetchImpl: typeof fetch = fetch
) {
  const response = await fetchImpl(
    `${cloudBaseUrl}/projects/${projectId}/workflow/advance`,
    {
      method: "POST",
      headers: {
        accept: "application/json"
      }
    }
  );

  return parseResponse<ProjectDetailResponse>(
    response,
    "推进项目工作流失败"
  );
}

export async function executeCurrentAiStep(
  cloudBaseUrl: string,
  projectId: string,
  fetchImpl: typeof fetch = fetch
) {
  const response = await fetchImpl(`${cloudBaseUrl}/projects/${projectId}/ai/execute`, {
    method: "POST",
    headers: {
      accept: "application/json"
    }
  });

  return parseResponse<ProjectDetailResponse>(
    response,
    "运行需求澄清 AI 失败"
  );
}

export async function generateProjectBrief(
  cloudBaseUrl: string,
  projectId: string,
  fetchImpl: typeof fetch = fetch
) {
  const response = await fetchImpl(
    `${cloudBaseUrl}/projects/${projectId}/brief/generate`,
    {
      method: "POST",
      headers: {
        accept: "application/json"
      }
    }
  );

  return parseResponse<ProjectDetailResponse>(
    response,
    "生成 ProjectBrief 草稿失败"
  );
}

export async function updateProjectBrief(
  cloudBaseUrl: string,
  projectId: string,
  payload: UpdateProjectBriefInput,
  fetchImpl: typeof fetch = fetch
) {
  const response = await fetchImpl(`${cloudBaseUrl}/projects/${projectId}/brief`, {
    method: "PUT",
    headers: {
      accept: "application/json",
      "content-type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  return parseResponse<ProjectDetailResponse>(response, "保存 ProjectBrief 草稿失败");
}

export async function confirmProjectBrief(
  cloudBaseUrl: string,
  projectId: string,
  fetchImpl: typeof fetch = fetch
) {
  const response = await fetchImpl(
    `${cloudBaseUrl}/projects/${projectId}/brief/confirm`,
    {
      method: "POST",
      headers: {
        accept: "application/json"
      }
    }
  );

  return parseResponse<ProjectDetailResponse>(response, "确认 ProjectBrief 失败");
}

export async function sendClarificationMessage(
  cloudBaseUrl: string,
  projectId: string,
  payload: SendClarificationMessageInput,
  fetchImpl: typeof fetch = fetch
) {
  const response = await fetchImpl(
    `${cloudBaseUrl}/projects/${projectId}/clarification/messages`,
    {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json"
      },
      body: JSON.stringify(payload)
    }
  );

  return parseResponse<ProjectDetailResponse>(response, "发送澄清消息失败");
}

export function formatProjectStepLabel(step: ProjectStep) {
  const labelMap: Record<ProjectStep, string> = {
    project_created: "项目已创建",
    requirements_clarification: "需求澄清中",
    brief_confirmed: "Brief 已确认",
    hardware_planning: "硬件选型中",
    wiring_planning: "接线规划中",
    code_generation: "代码生成中",
    build_preparation: "准备编译",
    flash_preparation: "准备烧录",
    debugging: "调试分析中"
  };

  return labelMap[step];
}

export function formatTimestampLabel(timestamp: string) {
  const date = new Date(timestamp);

  if (Number.isNaN(date.valueOf())) {
    return timestamp;
  }

  return date.toISOString().slice(0, 16).replace("T", " ");
}

export function toProjectListItem(
  detail: ProjectDetailResponse
): ProjectListItem {
  return {
    id: detail.project.id,
    name: detail.project.name,
    description: detail.project.description,
    ownerName: detail.owner.displayName,
    currentVersionId: detail.currentVersion.id,
    currentStep: detail.currentVersion.currentStep,
    versionNumber: detail.currentVersion.versionNumber,
    updatedAt: detail.project.updatedAt,
    eventCount: detail.events.length
  };
}

async function parseResponse<T>(response: Response, fallbackMessage: string) {
  const text = await response.text();
  const body =
    text.length > 0 ? (JSON.parse(text) as T | { message?: string }) : null;

  if (!response.ok) {
    if (body && typeof body === "object" && "message" in body) {
      throw new Error(String(body.message ?? fallbackMessage));
    }

    throw new Error(fallbackMessage);
  }

  return body as T;
}
