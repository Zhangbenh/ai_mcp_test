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

export type ProjectDetailResponse = {
  owner: UserRecord;
  project: ProjectRecord;
  currentVersion: ProjectVersionRecord;
  versions: ProjectVersionRecord[];
  events: TaskEventRecord[];
};
