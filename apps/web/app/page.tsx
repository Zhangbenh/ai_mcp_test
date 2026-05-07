import React from "react";
import { ProjectWorkspace } from "./project-workspace";
import {
  fetchProjectDetail,
  fetchProjects,
  getCloudApiBaseUrl
} from "../src/projects-api";
import { getPlatformSummary } from "../src/platform-summary";

const workstreamCards = [
  {
    title: "云端基础模型",
    description:
      "users、projects、project_versions、task_events 已有最小持久化承载位。"
  },
  {
    title: "项目主线 API",
    description: "前端可创建项目、读取项目列表，并查看当前版本与事件摘要。"
  },
  {
    title: "Sprint 5 预备面",
    description: "当前步骤枚举与追加式事件流已经为后续工作流推进留出边界。"
  }
];

export default async function HomePage() {
  const cloudBaseUrl = getCloudApiBaseUrl();
  const workspace = await loadWorkspace(cloudBaseUrl);
  const summary = getPlatformSummary(
    workspace.projects.length,
    workspace.activeProject?.events.length ?? 0
  );

  return (
    <main className="page-shell">
      <section className="hero-card hero-grid">
        <div>
          <p className="eyebrow">MCU AI Platform</p>
          <h1>{summary.title}</h1>
          <p className="hero-copy">{summary.description}</p>
        </div>
        <div className="metric-strip" aria-label="project metrics">
          {summary.metrics.map((metric) => (
            <article className="metric-pill" key={metric.label}>
              <span>{metric.label}</span>
              <strong>{metric.value}</strong>
            </article>
          ))}
        </div>
      </section>

      <section className="grid-layout" aria-label="sprint 3 workstreams">
        {workstreamCards.map((card) => (
          <article className="feature-card" key={card.title}>
            <h2>{card.title}</h2>
            <p>{card.description}</p>
          </article>
        ))}
      </section>

      <ProjectWorkspace
        cloudBaseUrl={cloudBaseUrl}
        initialProjects={workspace.projects}
        initialDetail={workspace.activeProject}
        loadError={workspace.loadError}
      />
    </main>
  );
}

async function loadWorkspace(cloudBaseUrl: string) {
  try {
    const projectsResponse = await fetchProjects(cloudBaseUrl);
    const activeProject = projectsResponse.items[0]
      ? await fetchProjectDetail(cloudBaseUrl, projectsResponse.items[0].id)
      : null;

    return {
      projects: projectsResponse.items,
      activeProject,
      loadError: null as string | null
    };
  } catch {
    return {
      projects: [],
      activeProject: null,
      loadError: "未能连接云端控制平面，请确认 cloud 服务已启动。"
    };
  }
}
