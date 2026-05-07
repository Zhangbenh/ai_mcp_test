export function getPlatformSummary(projectCount = 0, activeEventCount = 0) {
  return {
    title: "单片机 AI 开发平台 Sprint 3 项目主线",
    description:
      "当前前端已经围绕项目创建、项目列表和项目详情构建 Sprint 3 工作台，并直接消费 cloud 控制平面的基础数据模型与事件流。",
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
        value: "Sprint 3"
      }
    ]
  };
}
