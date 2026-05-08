export function jsonResponse(body: unknown) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: {
      "content-type": "application/json"
    }
  });
}

export function createCompanionHealthResponse(
  overrides: Partial<{
    runtimeReady: boolean;
    pairingStatus: "unpaired" | "pending_confirmation" | "paired";
    cloudStatus: "disconnected" | "connecting" | "connected" | "degraded";
    lastError: string;
  }> = {}
) {
  return jsonResponse({
    service: "companion-local-api",
    status: "ok",
    version: "0.1.0",
    checkedAt: "2026-05-08T12:00:00.000Z",
    runtimeReady: overrides.runtimeReady ?? false,
    pairing: {
      status: overrides.pairingStatus ?? "unpaired",
      activeSessionId: null,
      expiresAt: null,
      confirmedAt: null
    },
    cloud: {
      status: overrides.cloudStatus ?? "connected",
      gatewayUrl: "ws://localhost:4000/companion-gateway",
      configured: true,
      heartbeatAt: "2026-05-08T12:00:00.000Z",
      lastConnectedAt: "2026-05-08T12:00:00.000Z",
      lastError: overrides.lastError ?? ""
    },
    supportedRoutes: [
      "/local/health",
      "/local/devices",
      "/local/pairing/session",
      "/local/pairing/session/confirm"
    ]
  });
}

export function createCompanionDevicesResponse() {
  return jsonResponse({
    scanStatus: "ready",
    scannedAt: "2026-05-08T12:00:00.000Z",
    devices: [
      {
        id: "device-arduino-usbmodem1101",
        label: "Arduino USB CDC device",
        platform: "arduino",
        connectionState: "connected",
        portPath: "/dev/cu.usbmodem1101",
        transport: "usb-serial",
        lastSeenAt: "2026-05-08T12:00:00.000Z"
      }
    ],
    issues: []
  });
}

export function createProjectListResponse(step: string = "project_created") {
  return jsonResponse({
    items: [
      {
        id: "project-1",
        name: "Blink monitor",
        description: "Track LED patterns for a classroom demo",
        ownerName: "Solo Builder",
        currentVersionId: "version-1",
        currentStep: step,
        versionNumber: 1,
        updatedAt: "2026-05-08T12:00:00.000Z",
        eventCount: 3
      }
    ]
  });
}

export function createProjectDetailResponse(
  step: string = "requirements_clarification"
) {
  return jsonResponse({
    owner: {
      id: "user-1",
      displayName: "Solo Builder",
      createdAt: "2026-05-08T12:00:00.000Z",
      updatedAt: "2026-05-08T12:00:00.000Z"
    },
    project: {
      id: "project-1",
      ownerUserId: "user-1",
      name: "Blink monitor",
      description: "Track LED patterns for a classroom demo",
      createdAt: "2026-05-08T12:00:00.000Z",
      updatedAt: "2026-05-08T12:00:00.000Z"
    },
    currentVersion: {
      id: "version-1",
      projectId: "project-1",
      versionNumber: 1,
      currentStep: step,
      createdAt: "2026-05-08T12:00:00.000Z",
      updatedAt: "2026-05-08T12:00:00.000Z"
    },
    versions: [
      {
        id: "version-1",
        projectId: "project-1",
        versionNumber: 1,
        currentStep: step,
        createdAt: "2026-05-08T12:00:00.000Z",
        updatedAt: "2026-05-08T12:00:00.000Z"
      }
    ],
    projectBrief:
      step === "project_created"
        ? null
        : {
            id: "brief-1",
            projectId: "project-1",
            projectVersionId: "version-1",
            sourceSkillId: "clarify_requirement",
            status: "draft",
            summary: "先澄清课堂演示目标，再进入后续步骤。",
            projectGoal: "做一个适合课堂演示的 LED 监测原型。",
            coreFeatures: ["检测输入变化。", "用 LED 给出反馈。"],
            keyConstraints: ["保持低压桌面演示范围。"],
            riskPoints: ["未来若接高压负载需要重新评估。"],
            pendingConfirmations: ["待确认首次演示的反馈方式。"],
            clarifyingQuestions: ["第一次演示时最希望观察到什么结果？"],
            glossary: [
              {
                term: "输入",
                explanation: "作品先读取到的传感器或按钮信号。"
              }
            ],
            audience: "student-maker",
            rationale: "先把演示目标和边界说清楚。",
            riskLevel: "none",
            matchedRiskKeywords: [],
            createdAt: "2026-05-08T12:00:00.000Z",
            updatedAt: "2026-05-08T12:00:00.000Z"
          },
    projectContext:
      step === "brief_confirmed" ||
      step === "hardware_planning" ||
      step === "wiring_planning" ||
      step === "code_generation" ||
      step === "build_preparation" ||
      step === "flash_preparation" ||
      step === "debugging"
        ? {
            contextId: "context-1",
            projectId: "project-1",
            projectVersionId: "version-1",
            sourceBriefId: "brief-1",
            summary: "确认后的项目上下文。",
            projectGoal: "做一个适合课堂演示的 LED 监测原型。",
            coreFeatures: ["检测输入变化。", "用 LED 给出反馈。"],
            keyConstraints: ["保持低压桌面演示范围。"],
            confirmedAt: "2026-05-08T12:05:00.000Z",
            createdAt: "2026-05-08T12:05:00.000Z",
            updatedAt: "2026-05-08T12:05:00.000Z"
          }
        : null,
    manualConfirmations: [
      {
        confirmationId: "confirmation-1",
        projectId: "project-1",
        projectVersionId: "version-1",
        recordOrigin: "cloud",
        syncState: "synced",
        status: "pending",
        triggerStep: "clarify_requirement",
        reasonCode: "brief_confirmation_requires_manual_review",
        summary: "如超出低压课堂演示范围，需要先人工确认。",
        sourceObjectType: "project_brief",
        sourceObjectId: "brief-1",
        policySnapshotVersion: "sprint-8",
        candidateActions: [
          {
            actionKey: "revise_brief",
            label: "回到低风险桌面演示范围",
            requiresComment: false,
            nextStep: "requirements_clarification"
          }
        ],
        evidenceRefs: [],
        expiresAt: "2026-05-09T12:00:00.000Z",
        createdAt: "2026-05-08T12:00:00.000Z",
        updatedAt: "2026-05-08T12:00:00.000Z"
      }
    ],
    clarificationConversation: {
      conversationId: "conversation-1",
      projectId: "project-1",
      projectVersionId: "version-1",
      currentStep: step === "project_created" ? "requirements_clarification" : step,
      suggestedQuestions: ["第一次演示时最希望观察到什么结果？"],
      messages: [
        {
          messageId: "message-1",
          role: "user",
          content: "这个作品会放在教室桌面上。",
          createdAt: "2026-05-08T12:00:00.000Z"
        },
        {
          messageId: "message-2",
          role: "assistant",
          content: "已记录桌面演示约束，接下来继续补齐第一次演示目标。",
          createdAt: "2026-05-08T12:01:00.000Z"
        }
      ],
      createdAt: "2026-05-08T12:00:00.000Z",
      updatedAt: "2026-05-08T12:01:00.000Z"
    },
    events: [
      {
        id: "event-1",
        projectId: "project-1",
        projectVersionId: "version-1",
        sequence: 1,
        type: "project.created",
        step: "project_created",
        createdAt: "2026-05-08T12:00:00.000Z",
        payload: {
          name: "Blink monitor"
        }
      }
    ]
  });
}