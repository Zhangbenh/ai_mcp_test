"use client";

import React from "react";
import {
  createProject,
  fetchProjectDetail,
  formatProjectStepLabel,
  formatTimestampLabel,
  type CreateProjectInput,
  type ProjectDetailResponse,
  type ProjectListItem,
  toProjectListItem
} from "../src/projects-api";

type ProjectWorkspaceProps = {
  cloudBaseUrl: string;
  initialProjects: ProjectListItem[];
  initialDetail: ProjectDetailResponse | null;
  loadError: string | null;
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
  const [isSelecting, startSelecting] = React.useTransition();
  const [isCreating, startCreating] = React.useTransition();

  React.useEffect(() => {
    if (!activeProjectId || activeProject?.project.id === activeProjectId) {
      return;
    }

    startSelecting(() => {
      void fetchProjectDetail(cloudBaseUrl, activeProjectId)
        .then((detail) => {
          setActiveProject(detail);
          setSelectionError(null);
        })
        .catch((error) => {
          setSelectionError(readErrorMessage(error));
        });
    });
  }, [activeProject?.project.id, activeProjectId, cloudBaseUrl]);

  function handleSelectProject(projectId: string) {
    if (projectId === activeProjectId) {
      return;
    }

    setActiveProjectId(projectId);
    setActiveProject(null);
    setSelectionError(null);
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
          form.reset();
        })
        .catch((error) => {
          setCreationError(readErrorMessage(error));
        });
    });
  }

  const activityCount = activeProject?.events.length ?? 0;

  return (
    <section className="workspace-shell" aria-label="project workspace">
      <article className="workspace-panel form-panel">
        <div className="panel-header">
          <p className="eyebrow">Sprint 3</p>
          <h2>创建项目</h2>
          <p>
            先建立项目、首个版本和初始事件，作为后续需求澄清与工作流推进的起点。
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
          <p>{projects.length} 个项目已进入 Sprint 3 主线。</p>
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
                      activeProject.currentVersion.currentStep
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
            </div>

            <div className="detail-card timeline-card">
              <h3>事件流</h3>
              <div className="timeline-list">
                {activeProject.events.map((event) => (
                  <article className="timeline-item" key={event.id}>
                    <div className="timeline-marker" aria-hidden="true" />
                    <div>
                      <div className="project-card-row">
                        <strong>{event.type}</strong>
                        <span className="step-badge">
                          {formatProjectStepLabel(event.step)}
                        </span>
                      </div>
                      <p>
                        版本 {event.projectVersionId.slice(0, 8)} · 序号{" "}
                        {event.sequence}
                      </p>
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

function readErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }

  return "请求失败，请检查 cloud 服务是否可访问。";
}
