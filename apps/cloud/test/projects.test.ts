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

  it("advances the workflow to requirements clarification", async () => {
    const created = await requestJson<{
      project: { id: string };
      currentVersion: { id: string; currentStep: string };
      events: Array<{
        type: string;
        step: string;
        sequence: number;
        payload: Record<string, string>;
      }>;
    }>("/projects", {
      method: "POST",
      body: JSON.stringify({
        name: "Requirements pilot",
        description: "Drive the workflow into clarification",
        ownerName: "Solo Builder"
      }),
      headers: {
        "content-type": "application/json"
      }
    });

    const advanced = await requestJson<{
      currentVersion: { id: string; currentStep: string };
      events: Array<{
        type: string;
        step: string;
        sequence: number;
        payload: Record<string, string>;
      }>;
    }>(`/projects/${created.body.project.id}/workflow/advance`, {
      method: "POST"
    });

    expect(advanced.response.status).toBe(200);
    expect(advanced.body.currentVersion.id).toBe(created.body.currentVersion.id);
    expect(advanced.body.currentVersion.currentStep).toBe(
      "requirements_clarification"
    );

    const latestEvent = advanced.body.events.at(-1);

    expect(latestEvent?.type).toBe("workflow.step.advanced");
    expect(latestEvent?.step).toBe("requirements_clarification");
    expect(latestEvent?.sequence).toBe(2);
    expect(latestEvent?.payload).toMatchObject({
      fromStep: "project_created",
      toStep: "requirements_clarification"
    });

    const persisted = readPersistedState(dataDir);

    expect(persisted.projectVersions[0].currentStep).toBe(
      "requirements_clarification"
    );
    expect(persisted.taskEvents.at(-1)?.sequence).toBe(2);
    expect(persisted.taskEvents.at(-1)?.type).toBe("workflow.step.advanced");
  });

  it("streams workflow events over sse", async () => {
    const created = await requestJson<{
      project: { id: string };
    }>("/projects", {
      method: "POST",
      body: JSON.stringify({
        name: "Stream pilot",
        description: "Project event stream smoke test",
        ownerName: "Solo Builder"
      }),
      headers: {
        "content-type": "application/json"
      }
    });

    const streamResponse = await fetch(
      `${baseUrl}/projects/${created.body.project.id}/events/stream`,
      {
        headers: {
          accept: "text/event-stream"
        }
      }
    );

    expect(streamResponse.status).toBe(200);
    expect(streamResponse.headers.get("content-type")).toContain(
      "text/event-stream"
    );

    const reader = streamResponse.body?.getReader();

    if (!reader) {
      throw new Error("Expected SSE response body to be readable");
    }

    const advancePromise = requestJson(
      `/projects/${created.body.project.id}/workflow/advance`,
      {
        method: "POST"
      }
    );
    const chunk = await readSseChunk(reader);
    await advancePromise;
    await reader.cancel();

    expect(chunk).toContain("event: project.event");
    expect(chunk).toContain("workflow.step.advanced");
    expect(chunk).toContain("requirements_clarification");
  });

  it("executes the sprint 6 ai runtime chain for requirements clarification", async () => {
    const created = await requestJson<{
      project: { id: string };
    }>("/projects", {
      method: "POST",
      body: JSON.stringify({
        name: "AI clarification pilot",
        description: "Use the Sprint 6 AI runtime to propose a brief outline",
        ownerName: "Solo Builder"
      }),
      headers: {
        "content-type": "application/json"
      }
    });

    await requestJson(`/projects/${created.body.project.id}/workflow/advance`, {
      method: "POST"
    });

    const executed = await requestJson<{
      currentVersion: { currentStep: string };
      events: Array<{
        type: string;
        step: string;
        sequence: number;
        payload: Record<string, string>;
      }>;
    }>(`/projects/${created.body.project.id}/ai/execute`, {
      method: "POST"
    });

    expect(executed.response.status).toBe(200);
    expect(executed.body.currentVersion.currentStep).toBe(
      "requirements_clarification"
    );

    const latestEvent = executed.body.events.at(-1);

    expect(latestEvent?.type).toBe("ai.requirements.clarified");
    expect(latestEvent?.step).toBe("requirements_clarification");
    expect(latestEvent?.sequence).toBe(3);
    expect(latestEvent?.payload).toMatchObject({
      skillId: "clarify_requirement",
      summary: expect.any(String),
      firstQuestion: expect.any(String)
    });

    const persisted = readPersistedState(dataDir);

    expect(persisted.taskEvents.at(-1)?.sequence).toBe(3);
    expect(persisted.taskEvents.at(-1)?.type).toBe(
      "ai.requirements.clarified"
    );
  });

  it("generates and persists a project brief draft with streaming status events", async () => {
    const created = await requestJson<{
      project: { id: string };
      currentVersion: { id: string };
    }>("/projects", {
      method: "POST",
      body: JSON.stringify({
        name: "Auto watering helper",
        description: "做一个会自动浇水的小盆栽提醒装置",
        ownerName: "Solo Builder"
      }),
      headers: {
        "content-type": "application/json"
      }
    });

    await requestJson(`/projects/${created.body.project.id}/workflow/advance`, {
      method: "POST"
    });

    const generated = await requestJson<{
      currentVersion: { currentStep: string };
      projectBrief: {
        id: string;
        projectId: string;
        projectVersionId: string;
        status: string;
        projectGoal: string;
        clarifyingQuestions: string[];
        riskLevel: string;
      } | null;
      events: Array<{
        type: string;
        sequence: number;
        payload: Record<string, string>;
      }>;
    }>(`/projects/${created.body.project.id}/brief/generate`, {
      method: "POST"
    });

    expect(generated.response.status).toBe(200);
    expect(generated.body.currentVersion.currentStep).toBe(
      "requirements_clarification"
    );
    expect(generated.body.projectBrief).not.toBeNull();
    expect(generated.body.projectBrief?.projectId).toBe(created.body.project.id);
    expect(generated.body.projectBrief?.projectVersionId).toBe(
      created.body.currentVersion.id
    );
    expect(generated.body.projectBrief?.status).toBe("draft");
    expect(generated.body.projectBrief?.projectGoal.length).toBeGreaterThan(8);
    expect(generated.body.projectBrief?.clarifyingQuestions.length).toBeGreaterThan(
      0
    );
    expect(generated.body.projectBrief?.riskLevel).toBe("none");
    expect(generated.body.events.map((event) => event.type)).toEqual(
      expect.arrayContaining([
        "brief.generation.started",
        "brief.generation.delta",
        "project.brief.generated"
      ])
    );
    expect(generated.body.events.at(-1)?.type).toBe("project.brief.generated");

    const persisted = readPersistedState(dataDir);

    expect(persisted.projectBriefs).toHaveLength(1);
    expect(persisted.projectBriefs[0].projectId).toBe(created.body.project.id);
    expect(persisted.projectBriefs[0].status).toBe("draft");
    expect(persisted.taskEvents.at(-1)?.type).toBe("project.brief.generated");
  });

  it("blocks brief generation when high-risk keywords are detected", async () => {
    const created = await requestJson<{
      project: { id: string };
      currentVersion: { id: string };
    }>("/projects", {
      method: "POST",
      body: JSON.stringify({
        name: "Mains pump controller",
        description: "我想做一个接市电的高压水泵控制器，还要给锂电池充放电。",
        ownerName: "Solo Builder"
      }),
      headers: {
        "content-type": "application/json"
      }
    });

    await requestJson(`/projects/${created.body.project.id}/workflow/advance`, {
      method: "POST"
    });

    const generated = await requestJson<{
      projectBrief: {
        status: string;
        riskLevel: string;
        matchedRiskKeywords: string[];
        riskPoints: string[];
      } | null;
      events: Array<{
        type: string;
        payload: Record<string, string>;
      }>;
    }>(`/projects/${created.body.project.id}/brief/generate`, {
      method: "POST"
    });

    expect(generated.response.status).toBe(200);
    expect(generated.body.projectBrief).not.toBeNull();
    expect(generated.body.projectBrief?.status).toBe("blocked");
    expect(generated.body.projectBrief?.riskLevel).toBe("high");
    expect(generated.body.projectBrief?.matchedRiskKeywords).toEqual(
      expect.arrayContaining(["市电", "高压", "锂电池"])
    );
    expect(generated.body.projectBrief?.riskPoints.join(" ")).toContain("超出平台");
    expect(generated.body.events.at(-1)?.type).toBe("brief.generation.blocked");

    const persisted = readPersistedState(dataDir);

    expect(persisted.projectBriefs).toHaveLength(1);
    expect(persisted.projectBriefs[0].status).toBe("blocked");
    expect(persisted.taskEvents.at(-1)?.type).toBe("brief.generation.blocked");
  });

  it("updates a persisted project brief draft", async () => {
    const created = await requestJson<{
      project: { id: string };
    }>("/projects", {
      method: "POST",
      body: JSON.stringify({
        name: "Editable brief",
        description: "做一个会提示土壤过干的小装置",
        ownerName: "Solo Builder"
      }),
      headers: {
        "content-type": "application/json"
      }
    });

    await requestJson(`/projects/${created.body.project.id}/workflow/advance`, {
      method: "POST"
    });
    await requestJson(`/projects/${created.body.project.id}/brief/generate`, {
      method: "POST"
    });

    const updated = await requestJson<{
      projectBrief: {
        projectGoal: string;
        coreFeatures: string[];
        pendingConfirmations: string[];
      } | null;
      events: Array<{ type: string }>;
    }>(`/projects/${created.body.project.id}/brief`, {
      method: "PUT",
      headers: {
        "content-type": "application/json"
      },
      body: JSON.stringify({
        projectGoal: "先做一个桌面低压演示版，用灯光提醒土壤过干。",
        coreFeatures: [
          "检测土壤湿度变化。",
          "通过 LED 显示干燥提醒。"
        ],
        keyConstraints: ["优先使用低压供电。", "避免直接驱动高功率水泵。"],
        riskPoints: ["如果未来接水泵，需要重新评估供电与隔离。"],
        pendingConfirmations: ["待确认提醒方式是否需要蜂鸣器。"],
        clarifyingQuestions: ["第一次演示时只需要 LED 提醒，还是还要显示数值？"]
      })
    });

    expect(updated.response.status).toBe(200);
    expect(updated.body.projectBrief?.projectGoal).toBe(
      "先做一个桌面低压演示版，用灯光提醒土壤过干。"
    );
    expect(updated.body.projectBrief?.coreFeatures).toContain(
      "通过 LED 显示干燥提醒。"
    );
    expect(updated.body.projectBrief?.pendingConfirmations).toEqual([
      "待确认提醒方式是否需要蜂鸣器。"
    ]);
    expect(updated.body.events.at(-1)?.type).toBe("project.brief.updated");

    const persisted = readPersistedState(dataDir);

    expect(persisted.projectBriefs[0].projectGoal).toBe(
      "先做一个桌面低压演示版，用灯光提醒土壤过干。"
    );
    expect(persisted.taskEvents.at(-1)?.type).toBe("project.brief.updated");
  });

  it("confirms a complete brief and freezes project context", async () => {
    const created = await requestJson<{
      project: { id: string };
    }>("/projects", {
      method: "POST",
      body: JSON.stringify({
        name: "Confirmable brief",
        description: "做一个教室桌面上的低压光线提醒装置",
        ownerName: "Solo Builder"
      }),
      headers: {
        "content-type": "application/json"
      }
    });

    await requestJson(`/projects/${created.body.project.id}/workflow/advance`, {
      method: "POST"
    });
    await requestJson(`/projects/${created.body.project.id}/brief/generate`, {
      method: "POST"
    });

    const confirmed = await requestJson<{
      currentVersion: { currentStep: string };
      projectContext: {
        contextId: string;
        sourceBriefId: string;
        confirmedAt: string;
      } | null;
      events: Array<{ type: string; step: string }>;
    }>(`/projects/${created.body.project.id}/brief/confirm`, {
      method: "POST"
    });

    expect(confirmed.response.status).toBe(200);
    expect(confirmed.body.currentVersion.currentStep).toBe("brief_confirmed");
    expect(confirmed.body.projectContext).not.toBeNull();
    expect(confirmed.body.projectContext?.sourceBriefId).toBeTruthy();
    expect(confirmed.body.events.at(-1)?.type).toBe("project.brief.confirmed");
    expect(confirmed.body.events.at(-1)?.step).toBe("brief_confirmed");

    const persisted = readPersistedState(dataDir);

    expect(persisted.projectVersions[0].currentStep).toBe("brief_confirmed");
    expect(persisted.projectContexts).toHaveLength(1);
    expect(persisted.projectContexts[0].sourceBriefId).toBeTruthy();
  });

  it("creates a manual confirmation instead of advancing a blocked brief", async () => {
    const created = await requestJson<{
      project: { id: string };
    }>("/projects", {
      method: "POST",
      body: JSON.stringify({
        name: "Risky confirm",
        description: "我想做一个接市电的高压控制器，还要管理锂电池充放电。",
        ownerName: "Solo Builder"
      }),
      headers: {
        "content-type": "application/json"
      }
    });

    await requestJson(`/projects/${created.body.project.id}/workflow/advance`, {
      method: "POST"
    });
    await requestJson(`/projects/${created.body.project.id}/brief/generate`, {
      method: "POST"
    });

    const confirmed = await requestJson<{
      currentVersion: { currentStep: string };
      manualConfirmations: Array<{
        confirmationId: string;
        status: string;
        reasonCode: string;
      }>;
      events: Array<{ type: string }>;
    }>(`/projects/${created.body.project.id}/brief/confirm`, {
      method: "POST"
    });

    expect(confirmed.response.status).toBe(200);
    expect(confirmed.body.currentVersion.currentStep).toBe(
      "requirements_clarification"
    );
    expect(confirmed.body.manualConfirmations).toHaveLength(1);
    expect(confirmed.body.manualConfirmations[0]?.status).toBe("pending");
    expect(confirmed.body.manualConfirmations[0]?.reasonCode).toBe(
      "brief_confirmation_requires_manual_review"
    );
    expect(confirmed.body.events.at(-1)?.type).toBe(
      "manual.confirmation.created"
    );

    const confirmations = await requestJson<{
      items: Array<{ confirmationId: string; status: string }>;
    }>(`/projects/${created.body.project.id}/manual-confirmations`);

    expect(confirmations.response.status).toBe(200);
    expect(confirmations.body.items).toHaveLength(1);
    expect(confirmations.body.items[0]?.status).toBe("pending");

    const persisted = readPersistedState(dataDir);

    expect(persisted.manualConfirmations).toHaveLength(1);
    expect(persisted.taskEvents.at(-1)?.type).toBe("manual.confirmation.created");
  });

  it("stores clarification conversation history and generates follow-up questions for incomplete briefs", async () => {
    const created = await requestJson<{
      project: { id: string };
    }>("/projects", {
      method: "POST",
      body: JSON.stringify({
        name: "Conversation brief",
        description: "做一个会提醒光线变化的小装置",
        ownerName: "Solo Builder"
      }),
      headers: {
        "content-type": "application/json"
      }
    });

    await requestJson(`/projects/${created.body.project.id}/workflow/advance`, {
      method: "POST"
    });
    await requestJson(`/projects/${created.body.project.id}/brief/generate`, {
      method: "POST"
    });
    await requestJson(`/projects/${created.body.project.id}/brief`, {
      method: "PUT",
      headers: {
        "content-type": "application/json"
      },
      body: JSON.stringify({
        projectGoal: "先做一个桌面低压演示版。",
        coreFeatures: ["检测环境光变化。"],
        keyConstraints: ["优先使用低压供电。"],
        riskPoints: ["暂不直接驱动高功率负载。"],
        pendingConfirmations: ["待确认最终提醒形式。"],
        clarifyingQuestions: ["第一次演示时最想看到什么现象？"]
      })
    });

    const replied = await requestJson<{
      projectBrief: {
        pendingConfirmations: string[];
        clarifyingQuestions: string[];
      } | null;
      clarificationConversation: {
        messages: Array<{ role: string; content: string }>;
      } | null;
      events: Array<{ type: string }>;
    }>(`/projects/${created.body.project.id}/clarification/messages`, {
      method: "POST",
      headers: {
        "content-type": "application/json"
      },
      body: JSON.stringify({
        message: "这个作品会放在教室桌面上，只需要 LED 提醒，不接水泵。"
      })
    });

    expect(replied.response.status).toBe(200);
    expect(replied.body.clarificationConversation).not.toBeNull();
    expect(replied.body.clarificationConversation?.messages).toHaveLength(2);
    expect(replied.body.clarificationConversation?.messages[0]?.role).toBe("user");
    expect(replied.body.clarificationConversation?.messages[1]?.role).toBe(
      "assistant"
    );
    expect(replied.body.clarificationConversation?.messages[1]?.content).toContain(
      "还需要补充"
    );
    expect(replied.body.projectBrief?.pendingConfirmations.join(" ")).toContain(
      "教室桌面"
    );
    expect(replied.body.projectBrief?.clarifyingQuestions.join(" ")).toContain(
      "核心功能"
    );
    expect(replied.body.events.at(-1)?.type).toBe(
      "clarification.message.responded"
    );

    const persisted = readPersistedState(dataDir);

    expect(persisted.clarificationConversationMessages).toHaveLength(2);
    expect(persisted.taskEvents.at(-1)?.type).toBe("clarification.message.responded");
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

async function readSseChunk(
  reader: ReadableStreamDefaultReader<Uint8Array>
) {
  const decoder = new TextDecoder();
  const deadline = Date.now() + 1_000;

  while (Date.now() < deadline) {
    const remaining = Math.max(deadline - Date.now(), 1);
    const result = await Promise.race([
      reader.read(),
      new Promise<never>((_, reject) => {
        setTimeout(() => {
          reject(new Error("Timed out waiting for an SSE chunk"));
        }, remaining);
      })
    ]);

    if (result.done) {
      throw new Error("Expected SSE response to stay open");
    }

    const chunk = decoder.decode(result.value, { stream: true });
    if (chunk.includes("event:")) {
      return chunk;
    }
  }

  throw new Error("Timed out waiting for an SSE event payload");
}

function readPersistedState(dataDir: string) {
  const filePath = join(dataDir, "cloud-control-plane.json");

  return JSON.parse(readFileSync(filePath, "utf-8")) as {
    schemaVersion: number;
    users: Array<{ id: string }>;
    projects: Array<{ id: string }>;
    projectVersions: Array<{ id: string; currentStep: string }>;
    projectBriefs: Array<{
      id: string;
      projectId: string;
      status: string;
      riskLevel?: string;
      projectGoal?: string;
    }>;
    projectContexts: Array<{
      contextId: string;
      sourceBriefId: string;
    }>;
    manualConfirmations: Array<{
      confirmationId: string;
      status: string;
      reasonCode: string;
    }>;
    clarificationConversationMessages: Array<{
      messageId: string;
      role: string;
      content: string;
    }>;
    taskEvents: Array<{
      projectId: string;
      projectVersionId: string;
      sequence: number;
      type: string;
    }>;
  };
}
