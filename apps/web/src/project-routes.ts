import type { ProjectStep } from "./projects-api";

export type ProjectWorkspaceSectionKey =
  | "clarify"
  | "hardware"
  | "wiring"
  | "code"
  | "build"
  | "debug"
  | "history";

export const workspaceSections: Array<{
  key: ProjectWorkspaceSectionKey;
  label: string;
}> = [
  { key: "clarify", label: "需求澄清" },
  { key: "hardware", label: "硬件选型" },
  { key: "wiring", label: "架构与接线" },
  { key: "code", label: "代码工程" },
  { key: "build", label: "编译烧录" },
  { key: "debug", label: "调试诊断" },
  { key: "history", label: "项目历史" }
];

const stepRouteMap: Record<ProjectStep, Exclude<ProjectWorkspaceSectionKey, "history">> = {
  project_created: "clarify",
  requirements_clarification: "clarify",
  brief_confirmed: "hardware",
  hardware_planning: "hardware",
  wiring_planning: "wiring",
  code_generation: "code",
  build_preparation: "build",
  flash_preparation: "build",
  debugging: "debug"
};

export function getProjectsPath() {
  return "/projects";
}

export function getProjectCreatePath() {
  return "/projects/new";
}

export function getProjectHistoryPath(projectId: string) {
  return `/projects/${projectId}/history`;
}

export function getProjectSectionPath(
  projectId: string,
  section: ProjectWorkspaceSectionKey
) {
  return `/projects/${projectId}/${section}`;
}

export function getProjectStepPath(projectId: string, step: ProjectStep) {
  return getProjectSectionPath(projectId, stepRouteMap[step]);
}