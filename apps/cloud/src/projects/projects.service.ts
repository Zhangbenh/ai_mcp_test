import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException
} from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { ProjectsStore } from "./projects.store";
import type {
  CreateProjectRequest,
  ProjectDetailResponse,
  ProjectListItem,
  ProjectListResponse,
  ProjectRecord,
  ProjectStep,
  ProjectStoreState,
  ProjectVersionRecord,
  TaskEventRecord,
  UserRecord
} from "./projects.types";

@Injectable()
export class ProjectsService {
  constructor(@Inject(ProjectsStore) private readonly store: ProjectsStore) {}

  listProjects(): ProjectListResponse {
    const state = this.store.snapshot();
    const items = state.projects
      .map((project) => mapProjectListItem(state, project))
      .filter((item): item is ProjectListItem => item !== null)
      .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));

    return { items };
  }

  getProjectDetail(projectId: string): ProjectDetailResponse {
    const state = this.store.snapshot();
    const project = state.projects.find((entry) => entry.id === projectId);

    if (!project) {
      throw new NotFoundException(`Project ${projectId} was not found`);
    }

    const owner = getOwner(state, project.ownerUserId);
    const versions = state.projectVersions
      .filter((entry) => entry.projectId === project.id)
      .sort((left, right) => left.versionNumber - right.versionNumber);
    const currentVersion = getCurrentVersion(versions, project.id);
    const events = state.taskEvents
      .filter((entry) => entry.projectId === project.id)
      .sort((left, right) => left.sequence - right.sequence);

    return {
      owner,
      project,
      currentVersion,
      versions,
      events
    };
  }

  createProject(input: unknown): ProjectDetailResponse {
    const payload = parseCreateProjectRequest(input);
    const now = new Date().toISOString();
    const state = this.store.snapshot();

    const owner = getOrCreateOwner(state, payload.ownerName, now);
    const project: ProjectRecord = {
      id: randomUUID(),
      ownerUserId: owner.id,
      name: payload.name,
      description: payload.description ?? "",
      createdAt: now,
      updatedAt: now
    };
    const currentVersion: ProjectVersionRecord = {
      id: randomUUID(),
      projectId: project.id,
      versionNumber: 1,
      currentStep: "project_created",
      createdAt: now,
      updatedAt: now
    };
    const event: TaskEventRecord = {
      id: randomUUID(),
      projectId: project.id,
      projectVersionId: currentVersion.id,
      sequence: 1,
      type: "project.created",
      step: currentVersion.currentStep,
      createdAt: now,
      payload: {
        name: project.name,
        description: project.description,
        ownerName: owner.displayName
      }
    };

    state.projects.push(project);
    state.projectVersions.push(currentVersion);
    state.taskEvents.push(event);
    this.store.commit(state);

    return {
      owner,
      project,
      currentVersion,
      versions: [currentVersion],
      events: [event]
    };
  }
}

function parseCreateProjectRequest(input: unknown): CreateProjectRequest {
  if (!isObject(input)) {
    throw new BadRequestException("Project payload must be an object");
  }

  const name = normalizeRequiredString(input.name, "name");
  const ownerName = normalizeRequiredString(input.ownerName, "ownerName");
  const description = normalizeOptionalString(input.description);

  return {
    name,
    ownerName,
    description
  };
}

function normalizeRequiredString(value: unknown, fieldName: string): string {
  if (typeof value !== "string") {
    throw new BadRequestException(`${fieldName} must be a string`);
  }

  const normalized = value.trim();

  if (normalized.length === 0) {
    throw new BadRequestException(`${fieldName} must not be empty`);
  }

  return normalized;
}

function normalizeOptionalString(value: unknown): string | undefined {
  if (value === undefined) {
    return undefined;
  }

  if (typeof value !== "string") {
    throw new BadRequestException("description must be a string when provided");
  }

  return value.trim();
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function getOrCreateOwner(
  state: ProjectStoreState,
  ownerName: string,
  now: string
): UserRecord {
  const existing = state.users.find(
    (entry) => entry.displayName.toLowerCase() === ownerName.toLowerCase()
  );

  if (existing) {
    existing.updatedAt = now;

    return existing;
  }

  const user: UserRecord = {
    id: randomUUID(),
    displayName: ownerName,
    createdAt: now,
    updatedAt: now
  };

  state.users.push(user);

  return user;
}

function mapProjectListItem(
  state: ProjectStoreState,
  project: ProjectRecord
): ProjectListItem | null {
  const owner = getOwner(state, project.ownerUserId);
  const versions = state.projectVersions.filter(
    (entry) => entry.projectId === project.id
  );
  const currentVersion = getCurrentVersion(versions, project.id);
  const eventCount = state.taskEvents.filter(
    (entry) => entry.projectId === project.id
  ).length;

  if (!currentVersion) {
    return null;
  }

  return {
    id: project.id,
    name: project.name,
    description: project.description,
    ownerName: owner.displayName,
    currentVersionId: currentVersion.id,
    currentStep: currentVersion.currentStep,
    versionNumber: currentVersion.versionNumber,
    updatedAt: project.updatedAt,
    eventCount
  };
}

function getOwner(state: ProjectStoreState, ownerUserId: string): UserRecord {
  const owner = state.users.find((entry) => entry.id === ownerUserId);

  if (!owner) {
    throw new NotFoundException(`Owner ${ownerUserId} was not found`);
  }

  return owner;
}

function getCurrentVersion(
  versions: ProjectVersionRecord[],
  projectId: string
): ProjectVersionRecord {
  const currentVersion = versions
    .slice()
    .sort((left, right) => right.versionNumber - left.versionNumber)[0];

  if (!currentVersion) {
    throw new NotFoundException(
      `Current version for project ${projectId} was not found`
    );
  }

  return currentVersion;
}

export function createInitialProjectStep(): ProjectStep {
  return "project_created";
}
