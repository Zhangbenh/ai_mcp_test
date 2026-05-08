import { describe, expect, it } from "vitest";
import {
  mapTaskEventToViewModel,
  projectEventViewModelSchema,
  taskEventRecordSchema,
  validateWithSchema
} from "./index";

describe("project event contracts", () => {
  it("maps workflow task events into page view models", () => {
    const event = validateWithSchema(
      taskEventRecordSchema,
      {
        id: "event-2",
        projectId: "project-1",
        projectVersionId: "version-1",
        sequence: 2,
        type: "workflow.step.advanced",
        step: "requirements_clarification",
        createdAt: "2026-05-07T12:10:00.000Z",
        payload: {
          fromStep: "project_created",
          toStep: "requirements_clarification"
        }
      },
      "task event"
    );

    const viewModel = mapTaskEventToViewModel(event);

    expect(projectEventViewModelSchema.parse(viewModel).kind).toBe("workflow");
    expect(viewModel.title).toBe("进入需求澄清");
    expect(viewModel.description).toContain("project_created");
  });

  it("maps sprint 6 ai clarification events into readable view models", () => {
    const event = validateWithSchema(
      taskEventRecordSchema,
      {
        id: "event-3",
        projectId: "project-1",
        projectVersionId: "version-1",
        sequence: 3,
        type: "ai.requirements.clarified",
        step: "requirements_clarification",
        createdAt: "2026-05-08T03:00:10.000Z",
        payload: {
          skillId: "clarify_requirement",
          summary: "AI has written back a requirements clarification summary.",
          firstQuestion: "What visible outcome should the first demo show?"
        }
      },
      "task event"
    );

    const viewModel = mapTaskEventToViewModel(event);

    expect(projectEventViewModelSchema.parse(viewModel).kind).toBe("system");
    expect(viewModel.title).toBe("AI 需求澄清完成");
    expect(viewModel.description).toContain("requirements clarification");
  });

  it("maps brief streaming events into readable progress view models", () => {
    const event = validateWithSchema(
      taskEventRecordSchema,
      {
        id: "event-4",
        projectId: "project-1",
        projectVersionId: "version-1",
        sequence: 4,
        type: "brief.generation.delta",
        step: "requirements_clarification",
        createdAt: "2026-05-08T04:00:10.000Z",
        payload: {
          status: "streaming",
          chunkIndex: "1",
          chunk: "围绕 Auto watering helper 搭建一个适合课堂演示的低风险单片机原型。"
        }
      },
      "task event"
    );

    const viewModel = mapTaskEventToViewModel(event);

    expect(projectEventViewModelSchema.parse(viewModel).kind).toBe("system");
    expect(viewModel.title).toBe("Brief 草稿流式返回中");
    expect(viewModel.description).toContain("低风险单片机原型");
  });

  it("maps blocked brief generation events into risk warnings", () => {
    const event = validateWithSchema(
      taskEventRecordSchema,
      {
        id: "event-5",
        projectId: "project-1",
        projectVersionId: "version-1",
        sequence: 5,
        type: "brief.generation.blocked",
        step: "requirements_clarification",
        createdAt: "2026-05-08T04:01:10.000Z",
        payload: {
          status: "blocked",
          riskLevel: "high",
          matchedKeywords: "市电,高压,锂电池",
          message: "检测到高风险关键词，已暂停默认方案生成。"
        }
      },
      "task event"
    );

    const viewModel = mapTaskEventToViewModel(event);

    expect(projectEventViewModelSchema.parse(viewModel).kind).toBe("system");
    expect(viewModel.title).toBe("高风险需求已拦截");
    expect(viewModel.description).toContain("暂停默认方案生成");
  });

  it("maps brief confirmation events into readable workflow milestones", () => {
    const event = validateWithSchema(
      taskEventRecordSchema,
      {
        id: "event-6",
        projectId: "project-1",
        projectVersionId: "version-1",
        sequence: 6,
        type: "project.brief.confirmed",
        step: "brief_confirmed",
        createdAt: "2026-05-08T05:00:10.000Z",
        payload: {
          briefId: "brief-1",
          projectContextId: "context-1",
          confirmedStep: "brief_confirmed"
        }
      },
      "task event"
    );

    const viewModel = mapTaskEventToViewModel(event);

    expect(projectEventViewModelSchema.parse(viewModel).kind).toBe("workflow");
    expect(viewModel.title).toBe("ProjectBrief 已确认");
    expect(viewModel.description).toContain("context-1");
  });

  it("maps manual confirmation creation events into actionable warnings", () => {
    const event = validateWithSchema(
      taskEventRecordSchema,
      {
        id: "event-7",
        projectId: "project-1",
        projectVersionId: "version-1",
        sequence: 7,
        type: "manual.confirmation.created",
        step: "requirements_clarification",
        createdAt: "2026-05-08T05:01:10.000Z",
        payload: {
          reasonCode: "brief_confirmation_requires_manual_review",
          summary: "高风险需求需要人工确认后才能继续。"
        }
      },
      "task event"
    );

    const viewModel = mapTaskEventToViewModel(event);

    expect(projectEventViewModelSchema.parse(viewModel).kind).toBe("system");
    expect(viewModel.title).toBe("需要人工确认");
    expect(viewModel.description).toContain("高风险需求");
  });
});