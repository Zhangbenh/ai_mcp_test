import React from "react";
import { LocalRuntimePanel } from "./local-runtime-panel";
import {
  loadLocalRuntimeSnapshot,
  loadProjectsSnapshot
} from "./workspace-data";
import {
  formatProjectStepLabel,
  formatTimestampLabel
} from "../src/projects-api";
import {
  getProjectCreatePath,
  getProjectStepPath,
  getProjectsPath
} from "../src/project-routes";

const landingCards = [
  {
    title: "先完成环境检测",
    description:
      "首页只负责登录与环境检测，不再承载全部项目步骤，确保 build、flash、serial 入口先经过本地 gating。"
  },
  {
    title: "再进入项目列表",
    description: "项目列表页负责展示继续当前步骤、最近任务和项目历史入口，而不是强行回到单页首页。"
  },
  {
    title: "最后继续当前步骤",
    description: "当前页面只读取 Workflow Orchestrator 返回值，页面跳转按项目当前步骤落到对应独立 route。"
  }
];

export default async function HomePage() {
  const [localRuntime, workspace] = await Promise.all([
    loadLocalRuntimeSnapshot(),
    loadProjectsSnapshot()
  ]);
  const latestProject = workspace.projects[0] ?? null;
  const projectCountLabel = String(workspace.projects.length).padStart(2, "0");

  return (
    <main className="page-shell">
      <section className="hero-card hero-grid">
        <div>
          <p className="eyebrow">Sprint 8.5</p>
          <h1>登录与环境检测页</h1>
          <p className="hero-copy">
            首页只承载登录、配对、环境检测和恢复入口。健康检查未通过时，编译、烧录和串口入口保持禁用，项目步骤改为落到各自独立页面。
          </p>
          <div className="hero-actions">
            <a className="primary-button" href={getProjectsPath()}>
              进入项目列表
            </a>
            <a className="secondary-button" href={getProjectCreatePath()}>
              创建新项目
            </a>
          </div>
        </div>
        <div className="metric-strip" aria-label="project metrics">
          <article className="metric-pill">
            <span>项目数</span>
            <strong>{projectCountLabel}</strong>
          </article>
          <article className="metric-pill">
            <span>当前入口</span>
            <strong>多页面工作台</strong>
          </article>
          <article className="metric-pill">
            <span>本地 gating</span>
            <strong>
              {localRuntime.health?.runtimeReady ? "已就绪" : "待完成"}
            </strong>
          </article>
        </div>
      </section>

      <section className="grid-layout" aria-label="sprint 8.5 landing focus">
        {landingCards.map((card) => (
          <article className="feature-card" key={card.title}>
            <h2>{card.title}</h2>
            <p>{card.description}</p>
          </article>
        ))}
      </section>

      {latestProject ? (
        <section className="resume-grid">
          <article className="detail-card resume-card">
            <p className="eyebrow">Resume</p>
            <h2>{latestProject.name}</h2>
            <p>
              当前步骤 {formatProjectStepLabel(latestProject.currentStep)} · 最近更新时间{" "}
              {formatTimestampLabel(latestProject.updatedAt)}
            </p>
            <div className="runtime-actions inline-actions">
              <a
                className="primary-button"
                href={getProjectStepPath(
                  latestProject.id,
                  latestProject.currentStep
                )}
              >
                继续当前步骤
              </a>
              <a className="secondary-button" href={getProjectsPath()}>
                查看全部项目
              </a>
            </div>
          </article>
        </section>
      ) : null}

      <LocalRuntimePanel
        companionBaseUrl={localRuntime.companionBaseUrl}
        initialHealth={localRuntime.health}
        initialDevices={localRuntime.devices}
        loadError={localRuntime.loadError}
      />
    </main>
  );
}
