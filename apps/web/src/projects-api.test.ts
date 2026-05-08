import { describe, expect, it, vi } from "vitest";
import {
  confirmProjectBrief,
  executeCurrentAiStep,
  generateProjectBrief,
  sendClarificationMessage,
  updateProjectBrief
} from "./projects-api";

describe("projects api", () => {
  it("executes the current ai step for a project", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          owner: {
            id: "user-1",
            displayName: "Solo Builder",
            createdAt: "2026-05-08T03:00:00.000Z",
            updatedAt: "2026-05-08T03:00:00.000Z"
          },
          project: {
            id: "project-1",
            ownerUserId: "user-1",
            name: "AI clarification pilot",
            description: "Use the Sprint 6 AI runtime to propose a brief outline",
            createdAt: "2026-05-08T03:00:00.000Z",
            updatedAt: "2026-05-08T03:00:10.000Z"
          },
          currentVersion: {
            id: "version-1",
            projectId: "project-1",
            versionNumber: 1,
            currentStep: "requirements_clarification",
            createdAt: "2026-05-08T03:00:00.000Z",
            updatedAt: "2026-05-08T03:00:10.000Z"
          },
          versions: [
            {
              id: "version-1",
              projectId: "project-1",
              versionNumber: 1,
              currentStep: "requirements_clarification",
              createdAt: "2026-05-08T03:00:00.000Z",
              updatedAt: "2026-05-08T03:00:10.000Z"
            }
          ],
          events: [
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
            }
          ]
        }),
        {
          status: 200,
          headers: {
            "content-type": "application/json"
          }
        }
      )
    );

    const result = await executeCurrentAiStep(
      "http://localhost:4000",
      "project-1",
      fetchMock
    );

    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:4000/projects/project-1/ai/execute",
      expect.objectContaining({
        method: "POST"
      })
    );
    expect(result.events.at(-1)?.type).toBe("ai.requirements.clarified");
  });

  it("generates a project brief for the active project", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          owner: {
            id: "user-1",
            displayName: "Solo Builder",
            createdAt: "2026-05-08T03:00:00.000Z",
            updatedAt: "2026-05-08T03:00:00.000Z"
          },
          project: {
            id: "project-1",
            ownerUserId: "user-1",
            name: "Auto watering helper",
            description: "做一个会自动浇水的小盆栽提醒装置",
            createdAt: "2026-05-08T03:00:00.000Z",
            updatedAt: "2026-05-08T03:05:10.000Z"
          },
          currentVersion: {
            id: "version-1",
            projectId: "project-1",
            versionNumber: 1,
            currentStep: "requirements_clarification",
            createdAt: "2026-05-08T03:00:00.000Z",
            updatedAt: "2026-05-08T03:05:10.000Z"
          },
          versions: [
            {
              id: "version-1",
              projectId: "project-1",
              versionNumber: 1,
              currentStep: "requirements_clarification",
              createdAt: "2026-05-08T03:00:00.000Z",
              updatedAt: "2026-05-08T03:05:10.000Z"
            }
          ],
          projectBrief: {
            id: "brief-1",
            projectId: "project-1",
            projectVersionId: "version-1",
            sourceSkillId: "clarify_requirement",
            status: "draft",
            summary: "先澄清课堂演示目标，再继续硬件规划。",
            projectGoal: "做一个适合课堂演示的低压自动浇水提醒原型。",
            coreFeatures: ["检测土壤湿度变化。", "通过 LED 或蜂鸣器提示浇水时机。"],
            keyConstraints: ["优先使用低压供电。", "先不直接驱动真实高功率水泵。"],
            riskPoints: ["如果未来接水泵，需要重新评估供电与隔离。"],
            pendingConfirmations: ["待确认第一次演示时的提醒方式。"],
            clarifyingQuestions: ["第一次演示时更希望看到灯光提醒还是数值显示？"],
            glossary: [
              {
                term: "输入",
                explanation: "作品先读取到的信号，比如土壤湿度。"
              }
            ],
            audience: "student-maker",
            rationale: "先补齐输入输出和课堂场景。",
            riskLevel: "none",
            matchedRiskKeywords: [],
            createdAt: "2026-05-08T03:05:10.000Z",
            updatedAt: "2026-05-08T03:05:10.000Z"
          },
          events: []
        }),
        {
          status: 200,
          headers: {
            "content-type": "application/json"
          }
        }
      )
    );

    const result = await generateProjectBrief(
      "http://localhost:4000",
      "project-1",
      fetchMock
    );

    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:4000/projects/project-1/brief/generate",
      expect.objectContaining({
        method: "POST"
      })
    );
    expect(result.projectBrief?.status).toBe("draft");
    expect(result.projectBrief?.clarifyingQuestions[0]).toContain("第一次演示");
  });

  it("updates the active project brief draft", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          owner: {
            id: "user-1",
            displayName: "Solo Builder",
            createdAt: "2026-05-08T03:00:00.000Z",
            updatedAt: "2026-05-08T03:00:00.000Z"
          },
          project: {
            id: "project-1",
            ownerUserId: "user-1",
            name: "Editable brief",
            description: "做一个会提示土壤过干的小装置",
            createdAt: "2026-05-08T03:00:00.000Z",
            updatedAt: "2026-05-08T03:06:10.000Z"
          },
          currentVersion: {
            id: "version-1",
            projectId: "project-1",
            versionNumber: 1,
            currentStep: "requirements_clarification",
            createdAt: "2026-05-08T03:00:00.000Z",
            updatedAt: "2026-05-08T03:06:10.000Z"
          },
          versions: [
            {
              id: "version-1",
              projectId: "project-1",
              versionNumber: 1,
              currentStep: "requirements_clarification",
              createdAt: "2026-05-08T03:00:00.000Z",
              updatedAt: "2026-05-08T03:06:10.000Z"
            }
          ],
          projectBrief: {
            id: "brief-1",
            projectId: "project-1",
            projectVersionId: "version-1",
            sourceSkillId: "clarify_requirement",
            status: "draft",
            summary: "先做一个桌面低压演示版，用灯光提醒土壤过干。",
            projectGoal: "先做一个桌面低压演示版，用灯光提醒土壤过干。",
            coreFeatures: ["检测土壤湿度变化。", "通过 LED 显示干燥提醒。"],
            keyConstraints: ["优先使用低压供电。", "避免直接驱动高功率水泵。"],
            riskPoints: ["如果未来接水泵，需要重新评估供电与隔离。"],
            pendingConfirmations: ["待确认提醒方式是否需要蜂鸣器。"],
            clarifyingQuestions: ["第一次演示时只需要 LED 提醒，还是还要显示数值？"],
            glossary: [
              {
                term: "输入",
                explanation: "作品先读取到的信号，比如土壤湿度。"
              }
            ],
            audience: "student-maker",
            rationale: "先补齐输入输出和课堂场景。",
            riskLevel: "none",
            matchedRiskKeywords: [],
            createdAt: "2026-05-08T03:05:10.000Z",
            updatedAt: "2026-05-08T03:06:10.000Z"
          },
          events: []
        }),
        {
          status: 200,
          headers: {
            "content-type": "application/json"
          }
        }
      )
    );

    const result = await updateProjectBrief(
      "http://localhost:4000",
      "project-1",
      {
        projectGoal: "先做一个桌面低压演示版，用灯光提醒土壤过干。",
        coreFeatures: ["检测土壤湿度变化。", "通过 LED 显示干燥提醒。"],
        keyConstraints: ["优先使用低压供电。", "避免直接驱动高功率水泵。"],
        riskPoints: ["如果未来接水泵，需要重新评估供电与隔离。"],
        pendingConfirmations: ["待确认提醒方式是否需要蜂鸣器。"],
        clarifyingQuestions: ["第一次演示时只需要 LED 提醒，还是还要显示数值？"]
      },
      fetchMock
    );

    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:4000/projects/project-1/brief",
      expect.objectContaining({
        method: "PUT"
      })
    );
    expect(result.projectBrief?.projectGoal).toContain("桌面低压演示版");
  });

  it("confirms the active project brief", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          owner: {
            id: "user-1",
            displayName: "Solo Builder",
            createdAt: "2026-05-08T05:00:00.000Z",
            updatedAt: "2026-05-08T05:00:00.000Z"
          },
          project: {
            id: "project-1",
            ownerUserId: "user-1",
            name: "Confirmed brief",
            description: "做一个会提示环境变化的小装置",
            createdAt: "2026-05-08T05:00:00.000Z",
            updatedAt: "2026-05-08T05:08:00.000Z"
          },
          currentVersion: {
            id: "version-1",
            projectId: "project-1",
            versionNumber: 1,
            currentStep: "brief_confirmed",
            createdAt: "2026-05-08T05:00:00.000Z",
            updatedAt: "2026-05-08T05:08:00.000Z"
          },
          versions: [],
          projectBrief: null,
          projectContext: {
            contextId: "context-1",
            projectId: "project-1",
            projectVersionId: "version-1",
            sourceBriefId: "brief-1",
            confirmedAt: "2026-05-08T05:08:00.000Z",
            createdAt: "2026-05-08T05:08:00.000Z",
            updatedAt: "2026-05-08T05:08:00.000Z"
          },
          manualConfirmations: [],
          clarificationConversation: null,
          events: []
        }),
        {
          status: 200,
          headers: {
            "content-type": "application/json"
          }
        }
      )
    );

    const result = await confirmProjectBrief(
      "http://localhost:4000",
      "project-1",
      fetchMock
    );

    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:4000/projects/project-1/brief/confirm",
      expect.objectContaining({
        method: "POST"
      })
    );
    expect(result.currentVersion.currentStep).toBe("brief_confirmed");
    expect(result.projectContext?.contextId).toBe("context-1");
  });

  it("sends a clarification message and returns conversation history", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          owner: {
            id: "user-1",
            displayName: "Solo Builder",
            createdAt: "2026-05-08T05:00:00.000Z",
            updatedAt: "2026-05-08T05:00:00.000Z"
          },
          project: {
            id: "project-1",
            ownerUserId: "user-1",
            name: "Conversation brief",
            description: "做一个会提示环境变化的小装置",
            createdAt: "2026-05-08T05:00:00.000Z",
            updatedAt: "2026-05-08T05:10:00.000Z"
          },
          currentVersion: {
            id: "version-1",
            projectId: "project-1",
            versionNumber: 1,
            currentStep: "requirements_clarification",
            createdAt: "2026-05-08T05:00:00.000Z",
            updatedAt: "2026-05-08T05:10:00.000Z"
          },
          versions: [],
          projectBrief: null,
          projectContext: null,
          manualConfirmations: [],
          clarificationConversation: {
            conversationId: "conversation-1",
            projectId: "project-1",
            projectVersionId: "version-1",
            currentStep: "requirements_clarification",
            suggestedQuestions: ["还需要再补充一条核心功能吗？"],
            messages: [
              {
                messageId: "message-1",
                role: "user",
                content: "这个作品会放在教室桌面上。",
                createdAt: "2026-05-08T05:09:00.000Z"
              },
              {
                messageId: "message-2",
                role: "assistant",
                content: "还需要补充至少一条核心功能，才能稳定确认 Brief。",
                createdAt: "2026-05-08T05:10:00.000Z"
              }
            ],
            createdAt: "2026-05-08T05:09:00.000Z",
            updatedAt: "2026-05-08T05:10:00.000Z"
          },
          events: []
        }),
        {
          status: 200,
          headers: {
            "content-type": "application/json"
          }
        }
      )
    );

    const result = await sendClarificationMessage(
      "http://localhost:4000",
      "project-1",
      {
        message: "这个作品会放在教室桌面上。"
      },
      fetchMock
    );

    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:4000/projects/project-1/clarification/messages",
      expect.objectContaining({
        method: "POST"
      })
    );
    expect(result.clarificationConversation?.messages).toHaveLength(2);
    expect(result.clarificationConversation?.messages[1]?.role).toBe("assistant");
  });
});