"use client";

import {
  mapTaskEventToViewModel,
  type TaskEventRecord
} from "@mcu-ai-platform/contracts";
import React from "react";
import {
  advanceProjectWorkflow,
  confirmProjectBrief,
  createProject,
  fetchProjectDetail,
  formatProjectStepLabel,
  formatTimestampLabel,
  generateProjectBrief,
  sendClarificationMessage,
  type ClarificationConversationRecord,
  type CreateProjectInput,
  type ManualConfirmationRecord,
  type ProjectBriefRecord,
  type ProjectDetailResponse,
  type ProjectContextRecord,
  type ProjectListItem,
  type SendClarificationMessageInput,
  type UpdateProjectBriefInput,
  updateProjectBrief,
  toProjectListItem
} from "../src/projects-api";
import {
  getProjectEventsStore,
  subscribeToProjectEvents
} from "../src/project-events-store";

type ProjectWorkspaceProps = {
  cloudBaseUrl: string;
  initialProjects: ProjectListItem[];
  initialDetail: ProjectDetailResponse | null;
  loadError: string | null;
};

type BriefDraftState = {
  projectGoal: string;
  coreFeatures: string;
  keyConstraints: string;
  riskPoints: string;
  pendingConfirmations: string;
  clarifyingQuestions: string;
};

export function ProjectWorkspace({
  cloudBaseUrl,
  initialProjects,
  initialDetail,
  loadError
}: ProjectWorkspaceProps) {
  const [projects, setProjects] = React.useState(initialProjects);
  const [activeProjectId, setActiveProjectId] = React.useState<string | null>(
    initialDetail?.project.id ?? initialProjects[0]?.id ?? null
  );
  const [activeProject, setActiveProject] =
    React.useState<ProjectDetailResponse | null>(initialDetail);
  const [selectionError, setSelectionError] = React.useState<string | null>(
    null
  );
  const [creationError, setCreationError] = React.useState<string | null>(null);
  const [workflowError, setWorkflowError] = React.useState<string | null>(null);
  const [isSelecting, startSelecting] = React.useTransition();
  const [isCreating, startCreating] = React.useTransition();
  const [isAdvancing, startAdvancing] = React.useTransition();
  const [isGeneratingBrief, startGeneratingBrief] = React.useTransition();
  const [isSavingBrief, startSavingBrief] = React.useTransition();
  const [isConfirmingBrief, startConfirmingBrief] = React.useTransition();
  const [isSendingClarification, startSendingClarification] = React.useTransition();
  const [clarificationMessage, setClarificationMessage] = React.useState("");
  const [briefDraft, setBriefDraft] = React.useState<BriefDraftState>(() =>
    createBriefDraftState(initialDetail?.projectBrief ?? null)
  );

  const projectEventsStore = React.useMemo(() => getProjectEventsStore(), []);
  const eventState = React.useSyncExternalStore(
    projectEventsStore.subscribe,
    projectEventsStore.getState,
    projectEventsStore.getState
  );

  const eventViewModels = React.useMemo(() => {
    if (eventState.activeProjectId === activeProject?.project.id) {
      return eventState.viewModels;
    }

    return (activeProject?.events ?? []).map((event) =>
      mapTaskEventToViewModel(event as TaskEventRecord)
    );
  }, [activeProject?.events, activeProject?.project.id, eventState]);

  const currentStep =
    eventState.activeProjectId === activeProject?.project.id
      ? eventState.currentStep ?? activeProject?.currentVersion.currentStep ?? null
      : activeProject?.currentVersion.currentStep ?? null;

  React.useEffect(() => {
    if (!activeProjectId || activeProject?.project.id === activeProjectId) {
      return;
    }

    startSelecting(() => {
      void fetchProjectDetail(cloudBaseUrl, activeProjectId)
        .then((detail) => {
          setActiveProject(detail);
          setSelectionError(null);
          setWorkflowError(null);
        })
        .catch((error) => {
          setSelectionError(readErrorMessage(error));
        });
    });
  }, [activeProject?.project.id, activeProjectId, cloudBaseUrl]);

  React.useEffect(() => {
    if (!activeProject) {
      projectEventsStore.getState().reset();
      return;
    }

    projectEventsStore.getState().hydrate(activeProject);
  }, [activeProject, projectEventsStore]);

  React.useEffect(() => {
    setBriefDraft(createBriefDraftState(activeProject?.projectBrief ?? null));
  }, [activeProject?.projectBrief]);

  React.useEffect(() => {
    if (!activeProjectId) {
      return;
    }

    return subscribeToProjectEvents({
      cloudBaseUrl,
      projectId: activeProjectId,
      onEvent: (event) => {
        projectEventsStore.getState().applyEvent(event);
        setProjects((current) =>
          current.map((project) => {
            if (project.id !== event.projectId) {
              return project;
            }

            return {
              ...project,
              currentStep: event.step,
              eventCount: Math.max(project.eventCount, event.sequence)
            };
          })
        );
      },
      onError: (message) => {
        setSelectionError((current) => current ?? message);
      }
    });
  }, [activeProjectId, cloudBaseUrl, projectEventsStore]);

  function handleSelectProject(projectId: string) {
    if (projectId === activeProjectId) {
      return;
    }

    setActiveProjectId(projectId);
    setActiveProject(null);
    setSelectionError(null);
    setWorkflowError(null);
  }

  function handleCreateProject(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = event.currentTarget;
    const formData = new FormData(form);
    const payload: CreateProjectInput = {
      name: String(formData.get("name") ?? ""),
      ownerName: String(formData.get("ownerName") ?? ""),
      description: String(formData.get("description") ?? "")
    };

    startCreating(() => {
      void createProject(cloudBaseUrl, payload)
        .then((detail) => {
          const nextItem = toProjectListItem(detail);

          setProjects((current) => {
            const remaining = current.filter((item) => item.id !== nextItem.id);

            return [nextItem, ...remaining];
          });
          setActiveProject(detail);
          setActiveProjectId(detail.project.id);
          setCreationError(null);
          setSelectionError(null);
          setWorkflowError(null);
          form.reset();
        })
        .catch((error) => {
          setCreationError(readErrorMessage(error));
        });
    });
  }

  function handleAdvanceWorkflow() {
    if (!activeProjectId) {
      return;
    }

    startAdvancing(() => {
      void advanceProjectWorkflow(cloudBaseUrl, activeProjectId)
        .then((detail) => {
          const nextItem = toProjectListItem(detail);

          setActiveProject(detail);
          setProjects((current) => {
            const remaining = current.filter((item) => item.id !== nextItem.id);

            return [nextItem, ...remaining];
          });
          setWorkflowError(null);
          setSelectionError(null);
        })
        .catch((error) => {
          setWorkflowError(readErrorMessage(error));
        });
    });
  }

  function handleGenerateProjectBrief() {
    if (!activeProjectId) {
      return;
    }

    startGeneratingBrief(() => {
      void generateProjectBrief(cloudBaseUrl, activeProjectId)
        .then((detail) => {
          const nextItem = toProjectListItem(detail);

          setActiveProject(detail);
          setProjects((current) => {
            const remaining = current.filter((item) => item.id !== nextItem.id);

            return [nextItem, ...remaining];
          });
          setWorkflowError(null);
          setSelectionError(null);
        })
        .catch((error) => {
          setWorkflowError(readErrorMessage(error));
        });
    });
  }

  function handleBriefDraftChange(
    field: keyof BriefDraftState,
    value: string
  ) {
    setBriefDraft((current) => ({
      ...current,
      [field]: value
    }));
  }

  function handleSaveProjectBrief(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!activeProjectId || !activeProject?.projectBrief) {
      return;
    }

    const payload: UpdateProjectBriefInput = {
      projectGoal: briefDraft.projectGoal.trim(),
      coreFeatures: splitMultilineField(briefDraft.coreFeatures),
      keyConstraints: splitMultilineField(briefDraft.keyConstraints),
      riskPoints: splitMultilineField(briefDraft.riskPoints),
      pendingConfirmations: splitMultilineField(briefDraft.pendingConfirmations),
      clarifyingQuestions: splitMultilineField(briefDraft.clarifyingQuestions)
    };

    startSavingBrief(() => {
      void updateProjectBrief(cloudBaseUrl, activeProjectId, payload)
        .then((detail) => {
          const nextItem = toProjectListItem(detail);

          setActiveProject(detail);
          setProjects((current) => {
            const remaining = current.filter((item) => item.id !== nextItem.id);

            return [nextItem, ...remaining];
          });
          setWorkflowError(null);
          setSelectionError(null);
        })
        .catch((error) => {
          setWorkflowError(readErrorMessage(error));
        });
    });
  }

  function handleConfirmProjectBrief() {
    if (!activeProjectId) {
      return;
    }

    startConfirmingBrief(() => {
      void confirmProjectBrief(cloudBaseUrl, activeProjectId)
        .then((detail) => {
          const nextItem = toProjectListItem(detail);

          setActiveProject(detail);
          setProjects((current) => {
            const remaining = current.filter((item) => item.id !== nextItem.id);

            return [nextItem, ...remaining];
          });
          setWorkflowError(null);
          setSelectionError(null);
        })
        .catch((error) => {
          setWorkflowError(readErrorMessage(error));
        });
    });
  }

  function handleSendClarificationMessage(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!activeProjectId || clarificationMessage.trim().length === 0) {
      return;
    }

    const payload: SendClarificationMessageInput = {
      message: clarificationMessage.trim()
    };

    startSendingClarification(() => {
      void sendClarificationMessage(cloudBaseUrl, activeProjectId, payload)
        .then((detail) => {
          const nextItem = toProjectListItem(detail);

          setActiveProject(detail);
          setProjects((current) => {
            const remaining = current.filter((item) => item.id !== nextItem.id);

            return [nextItem, ...remaining];
          });
          setClarificationMessage("");
          setWorkflowError(null);
          setSelectionError(null);
        })
        .catch((error) => {
          setWorkflowError(readErrorMessage(error));
        });
    });
  }

  const activityCount = eventViewModels.length;
  const activeBrief = activeProject?.projectBrief ?? null;
  const activeProjectContext: ProjectContextRecord | null =
    activeProject?.projectContext ?? null;
  const activeManualConfirmations: ManualConfirmationRecord[] =
    activeProject?.manualConfirmations ?? [];
  const activeConversation: ClarificationConversationRecord | null =
    activeProject?.clarificationConversation ??
    createConversationFallback(
      activeProject?.project.id ?? null,
      activeProject?.currentVersion.id ?? null,
      currentStep,
      activeBrief
    );
  const hasBriefDraft = activeBrief !== null;
  const isBlockedBrief = activeBrief?.status === "blocked";

  return (
    <section className="workspace-shell" aria-label="project workspace">
      <article className="workspace-panel form-panel">
        <div className="panel-header">
          <p className="eyebrow">Sprint 8</p>
          <h2>创建项目</h2>
          <p>
            先建立项目、首个版本和初始事件，作为当前 Sprint 8 需求澄清、Brief 确认、人工确认与对话侧边栏的起点。
          </p>
        </div>

        <form className="project-form" onSubmit={handleCreateProject}>
          <label>
            项目名称
            <input name="name" placeholder="例如：Blink monitor" required />
          </label>
          <label>
            创建人
            <input name="ownerName" placeholder="例如：Solo Builder" required />
          </label>
          <label>
            项目说明
            <textarea
              name="description"
              placeholder="描述这个单片机项目要解决的问题或演示场景。"
              rows={5}
            />
          </label>

          {creationError ? (
            <p className="status-copy error-copy">{creationError}</p>
          ) : null}

          <button
            className="primary-button"
            disabled={isCreating}
            type="submit"
          >
            {isCreating ? "正在创建..." : "创建项目"}
          </button>
        </form>
      </article>

      <article className="workspace-panel list-panel">
        <div className="panel-header compact-header">
          <h2>项目列表</h2>
          <p>{projects.length} 个项目已进入 Sprint 8 需求澄清闭环。</p>
        </div>

        {loadError ? (
          <p className="status-copy error-copy">{loadError}</p>
        ) : null}

        {projects.length === 0 ? (
          <div className="empty-state">
            <strong>暂无项目</strong>
            <p>
              先创建一个项目，云端会同时生成首个 project version 和初始 task
              event。
            </p>
          </div>
        ) : (
          <div className="project-list" role="list">
            {projects.map((project) => {
              const isActive = project.id === activeProjectId;

              return (
                <button
                  className={
                    isActive ? "project-card is-active" : "project-card"
                  }
                  key={project.id}
                  onClick={() => handleSelectProject(project.id)}
                  type="button"
                >
                  <div className="project-card-row">
                    <strong>{project.name}</strong>
                    <span className="step-badge">
                      {formatProjectStepLabel(project.currentStep)}
                    </span>
                  </div>
                  <p>{project.description || "当前项目还没有补充描述。"}</p>
                  <div className="project-meta">
                    <span>{project.ownerName}</span>
                    <span>v{project.versionNumber}</span>
                    <span>{project.eventCount} 个事件</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </article>

      <article className="workspace-panel detail-panel">
        <div className="panel-header compact-header">
          <h2>当前项目</h2>
          <p>{activityCount} 条活动事件已写入追加式流。</p>
        </div>

        {selectionError ? (
          <p className="status-copy error-copy">{selectionError}</p>
        ) : null}

        {workflowError ? (
          <p className="status-copy error-copy">{workflowError}</p>
        ) : null}

        {!activeProject && projects.length === 0 ? (
          <div className="empty-state detail-empty">
            <strong>等待首个项目</strong>
            <p>创建项目后，这里会展示当前版本、步骤状态和事件摘要。</p>
          </div>
        ) : null}

        {!activeProject && projects.length > 0 ? (
          <div className="empty-state detail-empty">
            <strong>
              {isSelecting ? "正在读取项目详情..." : "选择一个项目"}
            </strong>
            <p>项目详情会展示当前版本、步骤状态和最小事件流。</p>
          </div>
        ) : null}

        {activeProject ? (
          <div className="detail-stack">
            <div className="detail-card hero-detail">
              <p className="eyebrow">Active Project</p>
              <h3>{activeProject.project.name}</h3>
              <p>
                {activeProject.project.description ||
                  "当前项目还没有补充描述。"}
              </p>
              <div className="detail-grid">
                <div>
                  <span>创建人</span>
                  <strong>{activeProject.owner.displayName}</strong>
                </div>
                <div>
                  <span>当前步骤</span>
                  <strong>
                    {formatProjectStepLabel(
                      currentStep ?? activeProject.currentVersion.currentStep
                    )}
                  </strong>
                </div>
                <div>
                  <span>当前版本</span>
                  <strong>v{activeProject.currentVersion.versionNumber}</strong>
                </div>
                <div>
                  <span>更新时间</span>
                  <strong>
                    {formatTimestampLabel(activeProject.project.updatedAt)}
                  </strong>
                </div>
              </div>

              {currentStep === "project_created" ? (
                <div className="runtime-actions inline-actions">
                  <button
                    className="secondary-button"
                    disabled={isAdvancing}
                    onClick={handleAdvanceWorkflow}
                    type="button"
                  >
                    {isAdvancing ? "正在推进..." : "推进到需求澄清"}
                  </button>
                  <p className="status-copy">
                    Sprint 5 的最小工作流骨架会把项目从“已创建”推进到“需求澄清中”，
                    并同步写入追加式事件流。
                  </p>
                </div>
              ) : null}

              {currentStep === "requirements_clarification" ? (
                <div className="runtime-actions inline-actions">
                  <button
                    className="secondary-button"
                    disabled={isGeneratingBrief}
                    onClick={handleGenerateProjectBrief}
                    type="button"
                  >
                    {isGeneratingBrief
                      ? "正在生成..."
                      : hasBriefDraft
                        ? "重新生成 Brief 草稿"
                        : "生成 ProjectBrief 草稿"}
                  </button>
                  {hasBriefDraft ? (
                    <button
                      className="primary-button"
                      disabled={isConfirmingBrief}
                      onClick={handleConfirmProjectBrief}
                      type="button"
                    >
                      {isConfirmingBrief
                        ? "正在确认..."
                        : "确认 Brief 并固化上下文"}
                    </button>
                  ) : null}
                  <p className="status-copy">
                    Sprint 8 会在保留 Sprint 7 草稿编辑的基础上，增加 Brief
                    确认、Project Context 固化和步骤内多轮澄清对话。
                  </p>
                </div>
              ) : null}

              {currentStep === "brief_confirmed" && activeProjectContext ? (
                <div className="detail-card brief-side-card">
                  <h4 className="brief-section-title">已固化的 Project Context</h4>
                  <p>{activeProjectContext.projectGoal}</p>
                  <p>
                    确认时间 {formatTimestampLabel(activeProjectContext.confirmedAt)}
                  </p>
                </div>
              ) : null}
            </div>

            {currentStep === "requirements_clarification" ? (
              <div className="detail-card brief-workspace-card">
                <div className="panel-header compact-header">
                  <p className="eyebrow">Sprint 8</p>
                  <h3>需求澄清页</h3>
                  <p>
                    在这里补齐澄清问题、编辑 ProjectBrief 草稿，并在进入下一阶段前先确认范围已经收敛到可执行的低风险原型。
                  </p>
                </div>

                {!hasBriefDraft ? (
                  <div className="empty-state">
                    <strong>尚未生成 Brief 草稿</strong>
                    <p>
                      点击上方按钮后，云端会写入生成状态事件，并返回当前版本的结构化 ProjectBrief 草稿。
                    </p>
                  </div>
                ) : (
                  <div className="brief-layout">
                    <section className="brief-support-stack">
                      {isBlockedBrief ? (
                        <article className="brief-risk-banner">
                          <h4>高风险提示</h4>
                          <p>{activeBrief.summary}</p>
                          {activeBrief.matchedRiskKeywords.length > 0 ? (
                            <div className="keyword-chip-list">
                              {activeBrief.matchedRiskKeywords.map((keyword) => (
                                <span className="keyword-chip" key={keyword}>
                                  {keyword}
                                </span>
                              ))}
                            </div>
                          ) : null}
                        </article>
                      ) : null}

                      {activeManualConfirmations.length > 0 ? (
                        <div className="detail-card brief-side-card">
                          <h4 className="brief-section-title">待处理人工确认</h4>
                          <div className="question-card-list">
                            {activeManualConfirmations.map((confirmation) => (
                              <article
                                className="question-card"
                                key={confirmation.confirmationId}
                              >
                                <strong>{confirmation.summary}</strong>
                                <p>状态：{confirmation.status}</p>
                                <div className="keyword-chip-list">
                                  {confirmation.candidateActions.map((action) => (
                                    <span className="keyword-chip" key={action.actionKey}>
                                      {action.label}
                                    </span>
                                  ))}
                                </div>
                              </article>
                            ))}
                          </div>
                        </div>
                      ) : null}

                      <div className="detail-card brief-side-card">
                        <h4 className="brief-section-title">澄清问题</h4>
                        <div className="question-card-list">
                          {activeBrief.clarifyingQuestions.map((question, index) => (
                            <article className="question-card" key={question}>
                              <strong>问题 {index + 1}</strong>
                              <p>{question}</p>
                            </article>
                          ))}
                        </div>
                      </div>

                      <div className="detail-card brief-side-card">
                        <h4 className="brief-section-title">术语解释</h4>
                        <div className="glossary-list">
                          {activeBrief.glossary.map((entry) => (
                            <article className="glossary-card" key={entry.term}>
                              <strong>{entry.term}</strong>
                              <p>{entry.explanation}</p>
                            </article>
                          ))}
                        </div>
                      </div>

                      {activeConversation ? (
                        <div className="detail-card brief-side-card">
                          <h4 className="brief-section-title">需求澄清侧边栏</h4>
                          <div className="question-card-list">
                            {activeConversation.messages.length === 0 ? (
                              <article className="question-card">
                                <strong>等待第一轮补充</strong>
                                <p>在这里继续追问，系统会保留当前步骤的上下文和历史。</p>
                              </article>
                            ) : (
                              activeConversation.messages.map((message) => (
                                <article className="question-card" key={message.messageId}>
                                  <strong>
                                    {message.role === "user" ? "你" : "系统"}
                                  </strong>
                                  <p>{message.content}</p>
                                </article>
                              ))
                            )}
                          </div>

                          {activeConversation.suggestedQuestions.length > 0 ? (
                            <div className="question-card-list">
                              {activeConversation.suggestedQuestions.map((question) => (
                                <article className="question-card" key={question}>
                                  <strong>建议继续追问</strong>
                                  <p>{question}</p>
                                </article>
                              ))}
                            </div>
                          ) : null}

                          <form onSubmit={handleSendClarificationMessage}>
                            <label>
                              继续补充需求
                              <textarea
                                onChange={(event) =>
                                  setClarificationMessage(event.target.value)
                                }
                                placeholder="例如：这个作品会放在教室桌面上，只需要 LED 提醒。"
                                rows={4}
                                value={clarificationMessage}
                              />
                            </label>
                            <button
                              className="secondary-button"
                              disabled={isSendingClarification}
                              type="submit"
                            >
                              {isSendingClarification ? "发送中..." : "发送澄清补充"}
                            </button>
                          </form>
                        </div>
                      ) : null}
                    </section>

                    <form className="brief-form" onSubmit={handleSaveProjectBrief}>
                      <label>
                        项目目标
                        <textarea
                          onChange={(event) =>
                            handleBriefDraftChange("projectGoal", event.target.value)
                          }
                          rows={4}
                          value={briefDraft.projectGoal}
                        />
                      </label>
                      <label>
                        核心功能
                        <textarea
                          onChange={(event) =>
                            handleBriefDraftChange("coreFeatures", event.target.value)
                          }
                          rows={5}
                          value={briefDraft.coreFeatures}
                        />
                      </label>
                      <label>
                        关键约束
                        <textarea
                          onChange={(event) =>
                            handleBriefDraftChange("keyConstraints", event.target.value)
                          }
                          rows={4}
                          value={briefDraft.keyConstraints}
                        />
                      </label>
                      <label>
                        风险点
                        <textarea
                          onChange={(event) =>
                            handleBriefDraftChange("riskPoints", event.target.value)
                          }
                          rows={4}
                          value={briefDraft.riskPoints}
                        />
                      </label>
                      <label>
                        待确认项
                        <textarea
                          onChange={(event) =>
                            handleBriefDraftChange(
                              "pendingConfirmations",
                              event.target.value
                            )
                          }
                          rows={4}
                          value={briefDraft.pendingConfirmations}
                        />
                      </label>
                      <label>
                        澄清问题
                        <textarea
                          onChange={(event) =>
                            handleBriefDraftChange(
                              "clarifyingQuestions",
                              event.target.value
                            )
                          }
                          rows={4}
                          value={briefDraft.clarifyingQuestions}
                        />
                      </label>

                      <button
                        className="primary-button"
                        disabled={isSavingBrief}
                        type="submit"
                      >
                        {isSavingBrief ? "保存中..." : "保存 Brief 草稿"}
                      </button>
                    </form>
                  </div>
                )}
              </div>
            ) : null}

            <div className="detail-card timeline-card">
              <h3>事件流</h3>
              <div className="timeline-list">
                {eventViewModels.map((event) => (
                  <article className="timeline-item" key={event.id}>
                    <div className="timeline-marker" aria-hidden="true" />
                    <div>
                      <div className="project-card-row">
                        <strong>{event.title}</strong>
                        <span className="step-badge">
                          {formatProjectStepLabel(event.step)}
                        </span>
                      </div>
                      <p>{event.description}</p>
                      <p>序号 {event.sequence}</p>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </article>
    </section>
  );
}

function createConversationFallback(
  projectId: string | null,
  projectVersionId: string | null,
  currentStep: ProjectDetailResponse["currentVersion"]["currentStep"] | null,
  projectBrief: ProjectBriefRecord | null
): ClarificationConversationRecord | null {
  if (
    !projectId ||
    !projectVersionId ||
    currentStep !== "requirements_clarification"
  ) {
    return null;
  }
  const stableTimestamp = projectBrief?.updatedAt ?? projectBrief?.createdAt ?? "";

  return {
    conversationId: `${projectVersionId}:${currentStep}`,
    projectId,
    projectVersionId,
    currentStep,
    suggestedQuestions: projectBrief?.clarifyingQuestions ?? [],
    messages: [],
    createdAt: stableTimestamp,
    updatedAt: stableTimestamp
  };
}

function createBriefDraftState(projectBrief: ProjectBriefRecord | null): BriefDraftState {
  if (!projectBrief) {
    return {
      projectGoal: "",
      coreFeatures: "",
      keyConstraints: "",
      riskPoints: "",
      pendingConfirmations: "",
      clarifyingQuestions: ""
    };
  }

  return {
    projectGoal: projectBrief.projectGoal,
    coreFeatures: projectBrief.coreFeatures.join("\n"),
    keyConstraints: projectBrief.keyConstraints.join("\n"),
    riskPoints: projectBrief.riskPoints.join("\n"),
    pendingConfirmations: projectBrief.pendingConfirmations.join("\n"),
    clarifyingQuestions: projectBrief.clarifyingQuestions.join("\n")
  };
}

function splitMultilineField(value: string) {
  return value
    .split(/\r?\n/)
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
}

function readErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }

  return "请求失败，请检查 cloud 服务是否可访问。";
}
