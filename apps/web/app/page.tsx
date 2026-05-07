import { getPlatformSummary } from "../src/platform-summary";

const sections = [
  {
    title: "云端控制平面",
    description: "承载项目、AI 编排、规则门控、知识检索和事件回放。"
  },
  {
    title: "本地 Companion 执行平面",
    description: "负责工具链、板卡、串口和真实设备动作的本地优先执行。"
  },
  {
    title: "共享契约与事件模型",
    description:
      "为前端、云端和 Companion 预留统一 DTO、Schema 与结构化事件边界。"
  }
];

export default function HomePage() {
  const summary = getPlatformSummary();

  return (
    <main className="page-shell">
      <section className="hero-card">
        <p className="eyebrow">MCU AI Platform</p>
        <h1>{summary.title}</h1>
        <p className="hero-copy">{summary.description}</p>
      </section>
      <section className="grid-layout" aria-label="platform sections">
        {sections.map((section) => (
          <article className="feature-card" key={section.title}>
            <h2>{section.title}</h2>
            <p>{section.description}</p>
          </article>
        ))}
      </section>
    </main>
  );
}
