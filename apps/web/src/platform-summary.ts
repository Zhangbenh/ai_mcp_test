export function getPlatformSummary(projectCount = 0, activeEventCount = 0) {
  return {
    title: "单片机 AI 开发平台 Sprint 8 需求澄清闭环",
    description:
      "当前前端已将 Sprint 4 的 Companion 本地运行时、Sprint 5 的工作流与事件投影，以及 Sprint 7-8 的 ProjectBrief 生成、风险拦截、上下文固化、人工确认和多轮澄清对话合并到同一工作台，可直接演示需求澄清闭环。",
    metrics: [
      {
        label: "项目数",
        value: String(projectCount).padStart(2, "0")
      },
      {
        label: "活动事件",
        value: String(activeEventCount).padStart(2, "0")
      },
      {
        label: "当前阶段",
        value: "Sprint 8"
      }
    ]
  };
}
