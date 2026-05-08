import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException
} from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { AIOrchestratorService } from "../ai/ai-orchestrator.service";
import { ProjectEventsStreamService } from "./project-events-stream.service";
import { ProjectsStore } from "./projects.store";
import { WorkflowOrchestrator } from "./workflow-orchestrator";
import type {
  ClarificationConversationMessageRecord,
  CreateProjectRequest,
  ManualConfirmationListResponse,
  ManualConfirmationRecord,
  ProjectBriefRecord,
  ProjectContextRecord,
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
  constructor(
    @Inject(ProjectsStore) private readonly store: ProjectsStore,
    @Inject(AIOrchestratorService)
    private readonly aiOrchestrator: AIOrchestratorService,
    @Inject(ProjectEventsStreamService)
    private readonly projectEventsStream: ProjectEventsStreamService,
    @Inject(WorkflowOrchestrator)
    private readonly workflowOrchestrator: WorkflowOrchestrator
  ) {}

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
    const project = getProject(state, projectId);

    return buildProjectDetailResponse(state, project);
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

    this.projectEventsStream.publish(project.id, event);

    return buildProjectDetailResponse(state, project);
  }

  advanceWorkflow(projectId: string): ProjectDetailResponse {
    const state = this.store.snapshot();
    const project = getProject(state, projectId);
    const versions = getProjectVersions(state, project.id);
    const currentVersion = getCurrentVersion(versions, project.id);
    const transition = this.workflowOrchestrator.advance(
      currentVersion.currentStep
    );

    if (!transition) {
      throw new BadRequestException(
        `Current step ${currentVersion.currentStep} cannot advance in the Sprint 5 workflow skeleton`
      );
    }

    const now = new Date().toISOString();

    currentVersion.currentStep = transition.toStep;
    currentVersion.updatedAt = now;
    project.updatedAt = now;

    const event: TaskEventRecord = {
      id: randomUUID(),
      projectId: project.id,
      projectVersionId: currentVersion.id,
      sequence: getNextEventSequence(state, project.id),
      type: transition.eventType,
      step: transition.toStep,
      createdAt: now,
      payload: transition.payload
    };

    state.taskEvents.push(event);
    this.store.commit(state);
    this.projectEventsStream.publish(project.id, event);

    return buildProjectDetailResponse(state, project);
  }

  async executeCurrentAiStep(projectId: string): Promise<ProjectDetailResponse> {
    const state = this.store.snapshot();
    const project = getProject(state, projectId);
    const detail = buildProjectDetailResponse(state, project);

    if (detail.currentVersion.currentStep !== "requirements_clarification") {
      throw new BadRequestException(
        `Current step ${detail.currentVersion.currentStep} does not support the Sprint 6 AI runtime skeleton`
      );
    }

    const execution = await this.aiOrchestrator.executeCurrentStep(detail);
    const now = new Date().toISOString();

    detail.project.updatedAt = now;
    detail.currentVersion.updatedAt = now;

    const event: TaskEventRecord = {
      id: randomUUID(),
      projectId: detail.project.id,
      projectVersionId: detail.currentVersion.id,
      sequence: getNextEventSequence(state, detail.project.id),
      type: "ai.requirements.clarified",
      step: detail.currentVersion.currentStep,
      createdAt: now,
      payload: {
        skillId: execution.skill.id,
        provider: execution.route.provider,
        model: execution.route.model,
        summary: execution.output.summary,
        firstQuestion: execution.output.firstQuestion,
        rationale: execution.output.rationale,
        audience: execution.output.audience
      }
    };

    state.taskEvents.push(event);
    this.store.commit(state);
    this.projectEventsStream.publish(detail.project.id, event);

    return buildProjectDetailResponse(state, detail.project);
  }

  async generateProjectBrief(projectId: string): Promise<ProjectDetailResponse> {
    const state = this.store.snapshot();
    const project = getProject(state, projectId);
    const detail = buildProjectDetailResponse(state, project);

    if (detail.currentVersion.currentStep !== "requirements_clarification") {
      throw new BadRequestException(
        `Current step ${detail.currentVersion.currentStep} does not support ProjectBrief generation`
      );
    }

    const generationStartedAt = new Date().toISOString();
    const startedEvent: TaskEventRecord = {
      id: randomUUID(),
      projectId: detail.project.id,
      projectVersionId: detail.currentVersion.id,
      sequence: getNextEventSequence(state, detail.project.id),
      type: "brief.generation.started",
      step: detail.currentVersion.currentStep,
      createdAt: generationStartedAt,
      payload: {
        status: "generating",
        phase: "project_brief"
      }
    };

    state.taskEvents.push(startedEvent);
    this.store.commit(state);
    this.projectEventsStream.publish(detail.project.id, startedEvent);

    const riskAssessment = evaluateProjectRisk(
      [detail.project.name, detail.project.description].join(" ")
    );

    if (riskAssessment.level === "high") {
      const blockedAt = new Date().toISOString();
      const blockedBrief = upsertProjectBrief(state, {
        id: randomUUID(),
        projectId: detail.project.id,
        projectVersionId: detail.currentVersion.id,
        sourceSkillId: "clarify_requirement",
        status: "blocked",
        summary: riskAssessment.message,
        projectGoal: `当前需求涉及 ${riskAssessment.matchedKeywords.join("、")}，已超出平台默认支持边界。`,
        coreFeatures: [
          "先把高风险动作拆掉，只保留低压、低功率的传感和提示演示。"
        ],
        keyConstraints: [
          "平台当前不提供可直接执行的高风险教程式方案。",
          "如果继续探索，必须先缩小到低风险替代实现。"
        ],
        riskPoints: [riskAssessment.message],
        pendingConfirmations: [
          "是否改为低压桌面演示版，例如只检测状态并输出提示，而不直接驱动高风险负载。"
        ],
        clarifyingQuestions: [
          "你能否先把目标缩小为低压、低功率的课堂演示版本？"
        ],
        glossary: [
          {
            term: "高风险场景",
            explanation: "可能涉及人身安全、设备损坏或超出当前教学平台能力边界的需求。"
          }
        ],
        audience: "student-maker",
        rationale:
          "先拦截高风险需求，避免把不安全的目标包装成可直接照做的教程。",
        riskLevel: "high",
        matchedRiskKeywords: riskAssessment.matchedKeywords,
        createdAt: blockedAt,
        updatedAt: blockedAt
      });
      const blockedEvent: TaskEventRecord = {
        id: randomUUID(),
        projectId: detail.project.id,
        projectVersionId: detail.currentVersion.id,
        sequence: getNextEventSequence(state, detail.project.id),
        type: "brief.generation.blocked",
        step: detail.currentVersion.currentStep,
        createdAt: blockedAt,
        payload: {
          status: blockedBrief.status,
          riskLevel: blockedBrief.riskLevel,
          matchedKeywords: blockedBrief.matchedRiskKeywords.join(","),
          message: riskAssessment.message
        }
      };

      detail.project.updatedAt = blockedAt;
      detail.currentVersion.updatedAt = blockedAt;
      state.taskEvents.push(blockedEvent);
      this.store.commit(state);
      this.projectEventsStream.publish(detail.project.id, blockedEvent);

      return buildProjectDetailResponse(state, detail.project);
    }

    const execution = await this.aiOrchestrator.executeCurrentStep(detail);
    const completedAt = new Date().toISOString();
    const brief = upsertProjectBrief(state, {
      id: randomUUID(),
      projectId: detail.project.id,
      projectVersionId: detail.currentVersion.id,
      sourceSkillId: execution.skill.id,
      status: "draft",
      summary: execution.output.summary,
      projectGoal: execution.output.projectGoal,
      coreFeatures: execution.output.coreFeatures,
      keyConstraints: execution.output.keyConstraints,
      riskPoints: execution.output.riskPoints,
      pendingConfirmations: execution.output.pendingConfirmations,
      clarifyingQuestions: execution.output.clarifyingQuestions,
      glossary: execution.output.glossary,
      audience: execution.output.audience,
      rationale: execution.output.rationale,
      riskLevel: "none",
      matchedRiskKeywords: [],
      createdAt: completedAt,
      updatedAt: completedAt
    });

    detail.project.updatedAt = completedAt;
    detail.currentVersion.updatedAt = completedAt;

    const deltaEvent: TaskEventRecord = {
      id: randomUUID(),
      projectId: detail.project.id,
      projectVersionId: detail.currentVersion.id,
      sequence: getNextEventSequence(state, detail.project.id),
      type: "brief.generation.delta",
      step: detail.currentVersion.currentStep,
      createdAt: completedAt,
      payload: {
        status: "streaming",
        chunkIndex: "1",
        chunk: brief.projectGoal.slice(0, 96)
      }
    };
    const generatedEvent: TaskEventRecord = {
      id: randomUUID(),
      projectId: detail.project.id,
      projectVersionId: detail.currentVersion.id,
      sequence: getNextEventSequence(
        {
          ...state,
          taskEvents: [...state.taskEvents, deltaEvent]
        },
        detail.project.id
      ),
      type: "project.brief.generated",
      step: detail.currentVersion.currentStep,
      createdAt: completedAt,
      payload: {
        briefId: brief.id,
        status: brief.status,
        riskLevel: brief.riskLevel,
        projectGoal: brief.projectGoal,
        firstQuestion: brief.clarifyingQuestions[0] ?? ""
      }
    };

    state.taskEvents.push(deltaEvent, generatedEvent);
    this.store.commit(state);
    this.projectEventsStream.publish(detail.project.id, deltaEvent);
    this.projectEventsStream.publish(detail.project.id, generatedEvent);

    return buildProjectDetailResponse(state, detail.project);
  }

  updateProjectBrief(
    projectId: string,
    input: unknown
  ): ProjectDetailResponse {
    const state = this.store.snapshot();
    const project = getProject(state, projectId);
    const detail = buildProjectDetailResponse(state, project);
    const currentBrief = getLatestProjectBrief(state, detail.currentVersion.id);

    if (!currentBrief) {
      throw new BadRequestException(
        `Project ${projectId} does not have a ProjectBrief draft yet`
      );
    }

    const payload = parseUpdateProjectBriefRequest(input);
    const now = new Date().toISOString();
    const updatedBrief = upsertProjectBrief(state, {
      ...currentBrief,
      projectGoal: payload.projectGoal,
      coreFeatures: payload.coreFeatures,
      keyConstraints: payload.keyConstraints,
      riskPoints: payload.riskPoints,
      pendingConfirmations: payload.pendingConfirmations,
      clarifyingQuestions: payload.clarifyingQuestions,
      summary: payload.projectGoal,
      updatedAt: now
    });
    const updatedEvent: TaskEventRecord = {
      id: randomUUID(),
      projectId: detail.project.id,
      projectVersionId: detail.currentVersion.id,
      sequence: getNextEventSequence(state, detail.project.id),
      type: "project.brief.updated",
      step: detail.currentVersion.currentStep,
      createdAt: now,
      payload: {
        briefId: updatedBrief.id,
        projectGoal: updatedBrief.projectGoal,
        status: updatedBrief.status,
        questionCount: String(updatedBrief.clarifyingQuestions.length)
      }
    };

    detail.project.updatedAt = now;
    detail.currentVersion.updatedAt = now;
    state.taskEvents.push(updatedEvent);
    this.store.commit(state);
    this.projectEventsStream.publish(detail.project.id, updatedEvent);

    return buildProjectDetailResponse(state, detail.project);
  }

  confirmProjectBrief(projectId: string): ProjectDetailResponse {
    const state = this.store.snapshot();
    const project = getProject(state, projectId);
    const detail = buildProjectDetailResponse(state, project);
    const currentBrief = getLatestProjectBrief(state, detail.currentVersion.id);

    if (detail.currentVersion.currentStep !== "requirements_clarification") {
      throw new BadRequestException(
        `Current step ${detail.currentVersion.currentStep} does not support ProjectBrief confirmation`
      );
    }

    if (!currentBrief) {
      throw new BadRequestException(
        `Project ${projectId} does not have a ProjectBrief draft yet`
      );
    }

    const now = new Date().toISOString();

    if (currentBrief.status === "blocked" || currentBrief.riskLevel === "high") {
      const manualConfirmation = upsertManualConfirmation(
        state,
        buildManualConfirmation(project, detail.currentVersion, currentBrief, now)
      );
      const createdEvent: TaskEventRecord = {
        id: randomUUID(),
        projectId: project.id,
        projectVersionId: detail.currentVersion.id,
        sequence: getNextEventSequence(state, project.id),
        type: "manual.confirmation.created",
        step: detail.currentVersion.currentStep,
        createdAt: now,
        payload: {
          confirmationId: manualConfirmation.confirmationId,
          reasonCode: manualConfirmation.reasonCode,
          summary: manualConfirmation.summary
        }
      };

      detail.project.updatedAt = now;
      detail.currentVersion.updatedAt = now;
      state.taskEvents.push(createdEvent);
      this.store.commit(state);
      this.projectEventsStream.publish(project.id, createdEvent);

      return buildProjectDetailResponse(state, detail.project);
    }

    const followUpQuestions = evaluateBriefFollowUpQuestions(currentBrief);

    if (followUpQuestions.length > 0) {
      const refreshedBrief = upsertProjectBrief(state, {
        ...currentBrief,
        clarifyingQuestions: mergeUniqueStrings(
          currentBrief.clarifyingQuestions,
          followUpQuestions
        ),
        updatedAt: now
      });
      const assistantMessage = createClarificationMessage(
        project.id,
        detail.currentVersion.id,
        detail.currentVersion.currentStep,
        "assistant",
        buildClarificationAssistantReply(followUpQuestions),
        now
      );
      const followUpEvent: TaskEventRecord = {
        id: randomUUID(),
        projectId: project.id,
        projectVersionId: detail.currentVersion.id,
        sequence: getNextEventSequence(state, project.id),
        type: "brief.confirmation.followup_required",
        step: detail.currentVersion.currentStep,
        createdAt: now,
        payload: {
          briefId: refreshedBrief.id,
          summary: followUpQuestions[0] ?? ""
        }
      };

      state.clarificationConversationMessages.push(assistantMessage);
      detail.project.updatedAt = now;
      detail.currentVersion.updatedAt = now;
      state.taskEvents.push(followUpEvent);
      this.store.commit(state);
      this.projectEventsStream.publish(project.id, followUpEvent);

      return buildProjectDetailResponse(state, detail.project);
    }

    const projectContext = upsertProjectContext(state, {
      contextId: randomUUID(),
      projectId: project.id,
      projectVersionId: detail.currentVersion.id,
      sourceBriefId: currentBrief.id,
      summary: currentBrief.summary,
      projectGoal: currentBrief.projectGoal,
      coreFeatures: currentBrief.coreFeatures,
      keyConstraints: currentBrief.keyConstraints,
      confirmedAt: now,
      createdAt: now,
      updatedAt: now
    });
    const confirmedEvent: TaskEventRecord = {
      id: randomUUID(),
      projectId: project.id,
      projectVersionId: detail.currentVersion.id,
      sequence: getNextEventSequence(state, project.id),
      type: "project.brief.confirmed",
      step: "brief_confirmed",
      createdAt: now,
      payload: {
        briefId: currentBrief.id,
        projectContextId: projectContext.contextId,
        confirmedStep: "brief_confirmed"
      }
    };

    detail.currentVersion.currentStep = "brief_confirmed";
    detail.currentVersion.updatedAt = now;
    detail.project.updatedAt = now;
    state.taskEvents.push(confirmedEvent);
    this.store.commit(state);
    this.projectEventsStream.publish(project.id, confirmedEvent);

    return buildProjectDetailResponse(state, detail.project);
  }

  listManualConfirmations(projectId: string): ManualConfirmationListResponse {
    const state = this.store.snapshot();
    const project = getProject(state, projectId);
    const currentVersion = getCurrentVersion(
      getProjectVersions(state, project.id),
      project.id
    );

    return {
      items: getManualConfirmations(state, currentVersion.id)
    };
  }

  sendClarificationMessage(
    projectId: string,
    input: unknown
  ): ProjectDetailResponse {
    const state = this.store.snapshot();
    const project = getProject(state, projectId);
    const detail = buildProjectDetailResponse(state, project);
    const currentBrief = getLatestProjectBrief(state, detail.currentVersion.id);

    if (detail.currentVersion.currentStep !== "requirements_clarification") {
      throw new BadRequestException(
        `Current step ${detail.currentVersion.currentStep} does not support clarification conversation`
      );
    }

    if (!currentBrief) {
      throw new BadRequestException(
        `Project ${projectId} does not have a ProjectBrief draft yet`
      );
    }

    const payload = parseClarificationMessageRequest(input);
    const now = new Date().toISOString();
    const userMessage = createClarificationMessage(
      project.id,
      detail.currentVersion.id,
      detail.currentVersion.currentStep,
      "user",
      payload.message,
      now
    );
    const followUpQuestions = evaluateBriefFollowUpQuestions(currentBrief);
    const assistantMessage = createClarificationMessage(
      project.id,
      detail.currentVersion.id,
      detail.currentVersion.currentStep,
      "assistant",
      followUpQuestions.length > 0
        ? buildClarificationAssistantReply(followUpQuestions)
        : "已记录这条补充，当前 Brief 已满足基础完整性，可以继续确认。",
      now
    );
    const updatedBrief = upsertProjectBrief(state, {
      ...currentBrief,
      pendingConfirmations: mergeUniqueStrings(currentBrief.pendingConfirmations, [
        `用户补充：${payload.message}`
      ]),
      clarifyingQuestions: mergeUniqueStrings(
        currentBrief.clarifyingQuestions,
        followUpQuestions
      ),
      updatedAt: now
    });
    const repliedEvent: TaskEventRecord = {
      id: randomUUID(),
      projectId: project.id,
      projectVersionId: detail.currentVersion.id,
      sequence: getNextEventSequence(state, project.id),
      type: "clarification.message.responded",
      step: detail.currentVersion.currentStep,
      createdAt: now,
      payload: {
        message: truncateForEvent(payload.message),
        reply: truncateForEvent(assistantMessage.content),
        briefId: updatedBrief.id
      }
    };

    state.clarificationConversationMessages.push(userMessage, assistantMessage);
    detail.project.updatedAt = now;
    detail.currentVersion.updatedAt = now;
    state.taskEvents.push(repliedEvent);
    this.store.commit(state);
    this.projectEventsStream.publish(project.id, repliedEvent);

    return buildProjectDetailResponse(state, detail.project);
  }
}

type UpdateProjectBriefRequest = {
  projectGoal: string;
  coreFeatures: string[];
  keyConstraints: string[];
  riskPoints: string[];
  pendingConfirmations: string[];
  clarifyingQuestions: string[];
};

type ClarificationMessageRequest = {
  message: string;
};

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

function normalizeStringArrayField(
  value: unknown,
  fieldName: string,
  minimumItems: number
): string[] {
  if (!Array.isArray(value)) {
    throw new BadRequestException(`${fieldName} must be an array`);
  }

  const normalized = value
    .filter((entry): entry is string => typeof entry === "string")
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);

  if (normalized.length < minimumItems) {
    throw new BadRequestException(
      `${fieldName} must contain at least ${minimumItems} item(s)`
    );
  }

  return normalized;
}

function parseUpdateProjectBriefRequest(input: unknown): UpdateProjectBriefRequest {
  if (!isObject(input)) {
    throw new BadRequestException("ProjectBrief payload must be an object");
  }

  return {
    projectGoal: normalizeRequiredString(input.projectGoal, "projectGoal"),
    coreFeatures: normalizeStringArrayField(input.coreFeatures, "coreFeatures", 1),
    keyConstraints: normalizeStringArrayField(
      input.keyConstraints,
      "keyConstraints",
      1
    ),
    riskPoints: normalizeStringArrayField(input.riskPoints, "riskPoints", 1),
    pendingConfirmations: normalizeStringArrayField(
      input.pendingConfirmations,
      "pendingConfirmations",
      1
    ),
    clarifyingQuestions: normalizeStringArrayField(
      input.clarifyingQuestions,
      "clarifyingQuestions",
      1
    )
  };
}

function parseClarificationMessageRequest(
  input: unknown
): ClarificationMessageRequest {
  if (!isObject(input)) {
    throw new BadRequestException(
      "Clarification message payload must be an object"
    );
  }

  return {
    message: normalizeRequiredString(input.message, "message")
  };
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

function getProject(
  state: ProjectStoreState,
  projectId: string
): ProjectRecord {
  const project = state.projects.find((entry) => entry.id === projectId);

  if (!project) {
    throw new NotFoundException(`Project ${projectId} was not found`);
  }

  return project;
}

function getProjectVersions(
  state: ProjectStoreState,
  projectId: string
): ProjectVersionRecord[] {
  return state.projectVersions
    .filter((entry) => entry.projectId === projectId)
    .sort((left, right) => left.versionNumber - right.versionNumber);
}

function buildProjectDetailResponse(
  state: ProjectStoreState,
  project: ProjectRecord
): ProjectDetailResponse {
  const owner = getOwner(state, project.ownerUserId);
  const versions = getProjectVersions(state, project.id);
  const currentVersion = getCurrentVersion(versions, project.id);
  const projectBrief = getLatestProjectBrief(state, currentVersion.id);
  const events = state.taskEvents
    .filter((entry) => entry.projectId === project.id)
    .sort((left, right) => left.sequence - right.sequence);

  return {
    owner,
    project,
    currentVersion,
    versions,
    projectBrief,
    projectContext: getLatestProjectContext(state, currentVersion.id),
    manualConfirmations: getManualConfirmations(state, currentVersion.id),
    clarificationConversation: getClarificationConversation(
      state,
      currentVersion.id,
      currentVersion.currentStep,
      projectBrief
    ),
    events
  };
}

function getLatestProjectBrief(
  state: ProjectStoreState,
  projectVersionId: string
): ProjectBriefRecord | null {
  const briefs = state.projectBriefs
    .filter((entry) => entry.projectVersionId === projectVersionId)
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));

  return briefs[0] ?? null;
}

function getLatestProjectContext(
  state: ProjectStoreState,
  projectVersionId: string
): ProjectContextRecord | null {
  const contexts = state.projectContexts
    .filter((entry) => entry.projectVersionId === projectVersionId)
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));

  return contexts[0] ?? null;
}

function getManualConfirmations(
  state: ProjectStoreState,
  projectVersionId: string
): ManualConfirmationRecord[] {
  return state.manualConfirmations
    .filter((entry) => entry.projectVersionId === projectVersionId)
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
}

function getClarificationConversation(
  state: ProjectStoreState,
  projectVersionId: string,
  currentStep: ProjectStep,
  projectBrief: ProjectBriefRecord | null
) {
  const messages = state.clarificationConversationMessages
    .filter(
      (entry) =>
        entry.projectVersionId === projectVersionId && entry.step === currentStep
    )
    .sort((left, right) => left.createdAt.localeCompare(right.createdAt));

  if (messages.length === 0) {
    return null;
  }

  return {
    conversationId: `${projectVersionId}:${currentStep}`,
    projectId: messages[0].projectId,
    projectVersionId,
    currentStep,
    suggestedQuestions: projectBrief?.clarifyingQuestions ?? [],
    messages,
    createdAt: messages[0].createdAt,
    updatedAt: messages.at(-1)?.createdAt ?? messages[0].createdAt
  };
}

function mapProjectListItem(
  state: ProjectStoreState,
  project: ProjectRecord
): ProjectListItem | null {
  const owner = getOwner(state, project.ownerUserId);
  const versions = getProjectVersions(state, project.id);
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

function getNextEventSequence(
  state: ProjectStoreState,
  projectId: string
): number {
  const currentSequence = state.taskEvents
    .filter((entry) => entry.projectId === projectId)
    .reduce((maxSequence, entry) => Math.max(maxSequence, entry.sequence), 0);

  return currentSequence + 1;
}

export function createInitialProjectStep(): ProjectStep {
  return "project_created";
}

function upsertProjectBrief(
  state: ProjectStoreState,
  nextBrief: ProjectBriefRecord
): ProjectBriefRecord {
  const existingIndex = state.projectBriefs.findIndex(
    (entry) => entry.projectVersionId === nextBrief.projectVersionId
  );

  if (existingIndex >= 0) {
    const current = state.projectBriefs[existingIndex];
    const merged: ProjectBriefRecord = {
      ...current,
      ...nextBrief,
      id: current.id,
      createdAt: current.createdAt,
      updatedAt: nextBrief.updatedAt
    };

    state.projectBriefs.splice(existingIndex, 1, merged);

    return merged;
  }

  state.projectBriefs.push(nextBrief);

  return nextBrief;
}

function upsertProjectContext(
  state: ProjectStoreState,
  nextContext: ProjectContextRecord
): ProjectContextRecord {
  const existingIndex = state.projectContexts.findIndex(
    (entry) => entry.projectVersionId === nextContext.projectVersionId
  );

  if (existingIndex >= 0) {
    const current = state.projectContexts[existingIndex];
    const merged: ProjectContextRecord = {
      ...current,
      ...nextContext,
      contextId: current.contextId,
      createdAt: current.createdAt
    };

    state.projectContexts.splice(existingIndex, 1, merged);

    return merged;
  }

  state.projectContexts.push(nextContext);

  return nextContext;
}

function upsertManualConfirmation(
  state: ProjectStoreState,
  nextConfirmation: ManualConfirmationRecord
): ManualConfirmationRecord {
  const existingIndex = state.manualConfirmations.findIndex(
    (entry) =>
      entry.projectVersionId === nextConfirmation.projectVersionId &&
      entry.sourceObjectId === nextConfirmation.sourceObjectId &&
      entry.reasonCode === nextConfirmation.reasonCode &&
      entry.status === "pending"
  );

  if (existingIndex >= 0) {
    const current = state.manualConfirmations[existingIndex];
    const merged: ManualConfirmationRecord = {
      ...current,
      ...nextConfirmation,
      confirmationId: current.confirmationId,
      createdAt: current.createdAt
    };

    state.manualConfirmations.splice(existingIndex, 1, merged);

    return merged;
  }

  state.manualConfirmations.push(nextConfirmation);

  return nextConfirmation;
}

function evaluateProjectRisk(input: string): {
  level: "none" | "high";
  matchedKeywords: string[];
  message: string;
} {
  const riskKeywords = [
    "高压",
    "市电",
    "大功率",
    "大电流",
    "锂电池",
    "充放电",
    "医疗",
    "车规"
  ];
  const matchedKeywords = riskKeywords.filter((keyword) => input.includes(keyword));

  if (matchedKeywords.length === 0) {
    return {
      level: "none",
      matchedKeywords: [],
      message: ""
    };
  }

  return {
    level: "high",
    matchedKeywords,
    message:
      "检测到高压、市电、电池充放电或其他高风险关键词，当前平台应暂停默认方案生成，并优先建议改成更低风险的课堂演示路径；该需求已超出平台当前可直接提供的教程式支持边界。"
  };
}

function evaluateBriefFollowUpQuestions(brief: ProjectBriefRecord): string[] {
  const followUpQuestions: string[] = [];

  if (brief.projectGoal.trim().length === 0) {
    followUpQuestions.push("还需要明确这次演示最想达成的项目目标。");
  }

  if (brief.coreFeatures.length < 2) {
    followUpQuestions.push(
      "还需要补充至少一条核心功能，让系统知道作品除了当前描述还要做什么。"
    );
  }

  if (brief.pendingConfirmations.length === 0) {
    followUpQuestions.push("还需要留下一条待确认项，避免后续默认替你做决定。");
  }

  return followUpQuestions;
}

function buildClarificationAssistantReply(followUpQuestions: string[]): string {
  return `已记录这条补充。${followUpQuestions.join(" ")}`;
}

function createClarificationMessage(
  projectId: string,
  projectVersionId: string,
  step: ProjectStep,
  role: ClarificationConversationMessageRecord["role"],
  content: string,
  createdAt: string
): ClarificationConversationMessageRecord {
  return {
    messageId: randomUUID(),
    projectId,
    projectVersionId,
    step,
    role,
    content,
    createdAt
  };
}

function buildManualConfirmation(
  project: ProjectRecord,
  currentVersion: ProjectVersionRecord,
  brief: ProjectBriefRecord,
  now: string
): ManualConfirmationRecord {
  return {
    confirmationId: randomUUID(),
    projectId: project.id,
    projectVersionId: currentVersion.id,
    recordOrigin: "cloud",
    syncState: "synced",
    status: "pending",
    triggerStep: "clarify_requirement",
    reasonCode: "brief_confirmation_requires_manual_review",
    summary: "高风险需求需要人工确认后再继续。",
    sourceObjectType: "project_brief",
    sourceObjectId: brief.id,
    policySnapshotVersion: "sprint-8",
    candidateActions: [
      {
        actionKey: "revise_brief",
        label: "回到低风险桌面演示范围",
        requiresComment: false,
        nextStep: "requirements_clarification"
      }
    ],
    evidenceRefs: brief.matchedRiskKeywords,
    expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
    createdAt: now,
    updatedAt: now
  };
}

function mergeUniqueStrings(current: string[], additions: string[]): string[] {
  const unique = new Set(current);

  for (const value of additions.map((entry) => entry.trim()).filter(Boolean)) {
    unique.add(value);
  }

  return Array.from(unique);
}

function truncateForEvent(value: string): string {
  return value.length > 120 ? `${value.slice(0, 117)}...` : value;
}
