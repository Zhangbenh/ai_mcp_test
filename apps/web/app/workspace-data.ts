import {
  fetchCompanionDevices,
  fetchCompanionHealth,
  getCompanionApiBaseUrl,
  type CompanionDevicesResponse,
  type CompanionHealthResponse
} from "../src/companion-api";
import {
  fetchProjectDetail,
  fetchProjects,
  getCloudApiBaseUrl,
  type ProjectDetailResponse,
  type ProjectListItem
} from "../src/projects-api";

export type LocalRuntimeSnapshot = {
  companionBaseUrl: string;
  health: CompanionHealthResponse | null;
  devices: CompanionDevicesResponse | null;
  loadError: string | null;
};

export type CompanionHealthSnapshot = {
  companionBaseUrl: string;
  health: CompanionHealthResponse | null;
  loadError: string | null;
};

export type ProjectsSnapshot = {
  cloudBaseUrl: string;
  projects: ProjectListItem[];
  loadError: string | null;
};

export type ProjectDetailSnapshot = {
  cloudBaseUrl: string;
  detail: ProjectDetailResponse | null;
  loadError: string | null;
};

export async function loadLocalRuntimeSnapshot(
  companionBaseUrl: string = getCompanionApiBaseUrl()
): Promise<LocalRuntimeSnapshot> {
  try {
    const [health, devices] = await Promise.all([
      fetchCompanionHealth(companionBaseUrl),
      fetchCompanionDevices(companionBaseUrl)
    ]);

    return {
      companionBaseUrl,
      health,
      devices,
      loadError: null
    };
  } catch {
    return {
      companionBaseUrl,
      health: null,
      devices: null,
      loadError: "未能连接本地 Companion，请确认 companion 服务已启动。"
    };
  }
}

export async function loadCompanionHealthSnapshot(
  companionBaseUrl: string = getCompanionApiBaseUrl()
): Promise<CompanionHealthSnapshot> {
  try {
    return {
      companionBaseUrl,
      health: await fetchCompanionHealth(companionBaseUrl),
      loadError: null
    };
  } catch {
    return {
      companionBaseUrl,
      health: null,
      loadError: "未能读取本地健康状态，请先完成环境检测。"
    };
  }
}

export async function loadProjectsSnapshot(
  cloudBaseUrl: string = getCloudApiBaseUrl()
): Promise<ProjectsSnapshot> {
  try {
    const projectsResponse = await fetchProjects(cloudBaseUrl);

    return {
      cloudBaseUrl,
      projects: projectsResponse.items,
      loadError: null
    };
  } catch {
    return {
      cloudBaseUrl,
      projects: [],
      loadError: "未能连接云端控制平面，请确认 cloud 服务已启动。"
    };
  }
}

export async function loadProjectDetailSnapshot(
  projectId: string,
  cloudBaseUrl: string = getCloudApiBaseUrl()
): Promise<ProjectDetailSnapshot> {
  try {
    return {
      cloudBaseUrl,
      detail: await fetchProjectDetail(cloudBaseUrl, projectId),
      loadError: null
    };
  } catch {
    return {
      cloudBaseUrl,
      detail: null,
      loadError: "未能读取项目详情，请刷新后重试。"
    };
  }
}