import type { INestApplication } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppModule } from "../src/app.module";

type JsonResponse<T> = {
  response: Response;
  body: T;
};

describe("Sprint 3 project APIs", () => {
  let app: INestApplication;
  let baseUrl = "";
  let dataDir = "";

  beforeEach(async () => {
    dataDir = mkdtempSync(join(tmpdir(), "mcu-cloud-"));
    process.env.MCU_CLOUD_DATA_DIR = dataDir;

    app = await NestFactory.create(AppModule, {
      logger: false
    });

    await app.listen(0);

    const address = app.getHttpServer().address();

    if (!address || typeof address === "string") {
      throw new Error("Expected Nest to bind to an ephemeral TCP port");
    }

    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  afterEach(async () => {
    await app.close();
    delete process.env.MCU_CLOUD_DATA_DIR;
    rmSync(dataDir, { recursive: true, force: true });
  });

  it("boots project storage with sprint 3 collections", async () => {
    const { response, body } = await requestJson<{ items: unknown[] }>(
      "/projects"
    );

    expect(response.status).toBe(200);
    expect(body).toEqual({ items: [] });

    const persisted = readPersistedState(dataDir);

    expect(persisted.schemaVersion).toBe(1);
    expect(persisted.users).toEqual([]);
    expect(persisted.projects).toEqual([]);
    expect(persisted.projectVersions).toEqual([]);
    expect(persisted.taskEvents).toEqual([]);
  });

  it("creates a project, current version and append-only event", async () => {
    const payload = {
      name: "Blink monitor",
      description: "Track LED patterns for a classroom demo",
      ownerName: "Solo Builder"
    };

    const created = await requestJson<{
      project: { id: string; name: string };
      currentVersion: {
        id: string;
        versionNumber: number;
        currentStep: string;
      };
      events: Array<{ type: string; projectVersionId: string }>;
    }>("/projects", {
      method: "POST",
      body: JSON.stringify(payload),
      headers: {
        "content-type": "application/json"
      }
    });

    expect(created.response.status).toBe(201);
    expect(created.body.project.name).toBe(payload.name);
    expect(created.body.currentVersion.versionNumber).toBe(1);
    expect(created.body.currentVersion.currentStep).toBe("project_created");
    expect(created.body.events.length).toBeGreaterThanOrEqual(1);
    expect(created.body.events[0].type).toBe("project.created");
    expect(created.body.events[0].projectVersionId).toBe(
      created.body.currentVersion.id
    );

    const persisted = readPersistedState(dataDir);

    expect(persisted.users).toHaveLength(1);
    expect(persisted.projects).toHaveLength(1);
    expect(persisted.projectVersions).toHaveLength(1);
    expect(persisted.projectVersions[0].currentStep).toBe("project_created");
    expect(persisted.taskEvents.length).toBeGreaterThanOrEqual(1);
    expect(persisted.taskEvents[0].projectId).toBe(persisted.projects[0].id);
    expect(persisted.taskEvents[0].projectVersionId).toBe(
      persisted.projectVersions[0].id
    );
  });

  it("lists projects and returns project detail", async () => {
    const created = await requestJson<{
      project: { id: string };
      currentVersion: { id: string };
    }>("/projects", {
      method: "POST",
      body: JSON.stringify({
        name: "Thermal guard",
        description: "Warn when the board overheats",
        ownerName: "Solo Builder"
      }),
      headers: {
        "content-type": "application/json"
      }
    });

    const list = await requestJson<{
      items: Array<{ id: string; name: string; currentStep: string }>;
    }>("/projects");

    expect(list.response.status).toBe(200);
    expect(list.body.items).toHaveLength(1);
    expect(list.body.items[0].id).toBe(created.body.project.id);
    expect(list.body.items[0].currentStep).toBe("project_created");

    const detail = await requestJson<{
      project: { id: string };
      currentVersion: { id: string };
      events: Array<{ projectVersionId: string }>;
    }>(`/projects/${created.body.project.id}`);

    expect(detail.response.status).toBe(200);
    expect(detail.body.project.id).toBe(created.body.project.id);
    expect(detail.body.currentVersion.id).toBe(created.body.currentVersion.id);
    expect(detail.body.events[0].projectVersionId).toBe(
      created.body.currentVersion.id
    );
  });

  async function requestJson<T>(
    path: string,
    init?: RequestInit
  ): Promise<JsonResponse<T>> {
    const response = await fetch(`${baseUrl}${path}`, init);
    const text = await response.text();
    const body = (text.length > 0 ? JSON.parse(text) : null) as T;

    return {
      response,
      body
    };
  }
});

function readPersistedState(dataDir: string) {
  const filePath = join(dataDir, "cloud-control-plane.json");

  return JSON.parse(readFileSync(filePath, "utf-8")) as {
    schemaVersion: number;
    users: Array<{ id: string }>;
    projects: Array<{ id: string }>;
    projectVersions: Array<{ id: string; currentStep: string }>;
    taskEvents: Array<{ projectId: string; projectVersionId: string }>;
  };
}
