import { Injectable, type OnModuleInit } from "@nestjs/common";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { ProjectStoreState } from "./projects.types";

type LegacyProjectStoreState = Partial<ProjectStoreState> & {
  schemaVersion?: number;
};

const currentSchemaVersion = 1;
const storageFileName = "cloud-control-plane.json";

@Injectable()
export class ProjectsStore implements OnModuleInit {
  private filePath = "";
  private state: ProjectStoreState = createEmptyState();

  onModuleInit() {
    const dataDir =
      process.env.MCU_CLOUD_DATA_DIR ?? join(process.cwd(), ".data");

    mkdirSync(dataDir, { recursive: true });
    this.filePath = join(dataDir, storageFileName);
    this.state = migrateState(this.readRawState());
    this.persist();
  }

  snapshot(): ProjectStoreState {
    return cloneState(this.state);
  }

  commit(nextState: ProjectStoreState) {
    this.state = cloneState(nextState);
    this.persist();
  }

  private readRawState(): LegacyProjectStoreState {
    try {
      const content = readFileSync(this.filePath, "utf-8");

      return JSON.parse(content) as LegacyProjectStoreState;
    } catch {
      return { schemaVersion: 0 };
    }
  }

  private persist() {
    writeFileSync(
      this.filePath,
      `${JSON.stringify(this.state, null, 2)}\n`,
      "utf-8"
    );
  }
}

function migrateState(input: LegacyProjectStoreState): ProjectStoreState {
  if ((input.schemaVersion ?? 0) >= currentSchemaVersion) {
    return {
      schemaVersion: currentSchemaVersion,
      users: ensureArray(input.users),
      projects: ensureArray(input.projects),
      projectVersions: ensureArray(input.projectVersions),
      projectBriefs: ensureArray(input.projectBriefs),
      projectContexts: ensureArray(input.projectContexts),
      manualConfirmations: ensureArray(input.manualConfirmations),
      clarificationConversationMessages: ensureArray(
        input.clarificationConversationMessages
      ),
      taskEvents: ensureArray(input.taskEvents)
    };
  }

  return createEmptyState();
}

function createEmptyState(): ProjectStoreState {
  return {
    schemaVersion: currentSchemaVersion,
    users: [],
    projects: [],
    projectVersions: [],
    projectBriefs: [],
    projectContexts: [],
    manualConfirmations: [],
    clarificationConversationMessages: [],
    taskEvents: []
  };
}

function ensureArray<T>(value: T[] | undefined): T[] {
  return Array.isArray(value) ? value : [];
}

function cloneState(state: ProjectStoreState): ProjectStoreState {
  return JSON.parse(JSON.stringify(state)) as ProjectStoreState;
}
