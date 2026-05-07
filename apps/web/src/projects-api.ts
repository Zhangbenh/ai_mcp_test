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

export type ProjectDetailResponse = {
  owner: UserRecord;
  project: ProjectRecord;
  currentVersion: ProjectVersionRecord;
  versions: ProjectVersionRecord[];
  events: TaskEventRecord[];
};

export type CreateProjectInput = {
  name: string;
  ownerName: string;
  description?: string;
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
