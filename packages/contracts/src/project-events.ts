import { z } from "zod";

export const projectStepSchema = z.enum([
  "project_created",
  "requirements_clarification",
  "brief_confirmed",
  "hardware_planning",
  "wiring_planning",
  "code_generation",
  "build_preparation",
  "flash_preparation",
  "debugging"
]);

export type ProjectStep = z.infer<typeof projectStepSchema>;

export const taskEventRecordSchema = z.object({
  id: z.string(),
  projectId: z.string(),
  projectVersionId: z.string(),
  sequence: z.number().int().positive(),
  type: z.string(),
  step: projectStepSchema,
  createdAt: z.string(),
  payload: z.record(z.string(), z.string())
});

export type TaskEventRecord = z.infer<typeof taskEventRecordSchema>;

export const projectEventViewModelSchema = z.object({
  id: z.string(),
  kind: z.enum(["project", "workflow", "system"]),
  title: z.string(),
  description: z.string(),
  step: projectStepSchema,
  sequence: z.number().int().positive(),
  createdAt: z.string()
});

export type ProjectEventViewModel = z.infer<typeof projectEventViewModelSchema>;

export function mapTaskEventToViewModel(
  event: TaskEventRecord
): ProjectEventViewModel {
  if (event.type === "project.created") {
    return {
      id: event.id,
      kind: "project",
      title: "项目创建完成",
      description: `已为 ${event.payload.name ?? "当前项目"} 建立首个版本和初始事件。`,
      step: event.step,
      sequence: event.sequence,
      createdAt: event.createdAt
    };
  }

  if (event.type === "workflow.step.advanced") {
    const fromStep = event.payload.fromStep ?? "unknown";
    const toStep = event.payload.toStep ?? event.step;

    return {
      id: event.id,
      kind: "workflow",
      title:
        toStep === "requirements_clarification"
          ? "进入需求澄清"
          : "推进工作流步骤",
      description: `工作流已从 ${fromStep} 推进到 ${toStep}。`,
      step: event.step,
      sequence: event.sequence,
      createdAt: event.createdAt
    };
  }

  if (event.type === "ai.requirements.clarified") {
    return {
      id: event.id,
      kind: "system",
      title: "AI 需求澄清完成",
      description:
        event.payload.summary ?? "AI 已写回一条最小需求澄清结果事件。",
      step: event.step,
      sequence: event.sequence,
      createdAt: event.createdAt
    };
  }

  if (event.type === "brief.generation.started") {
    return {
      id: event.id,
      kind: "system",
      title: "开始生成 Brief 草稿",
      description: "云端已进入需求澄清草稿生成阶段，正在返回结构化内容。",
      step: event.step,
      sequence: event.sequence,
      createdAt: event.createdAt
    };
  }

  if (event.type === "brief.generation.delta") {
    return {
      id: event.id,
      kind: "system",
      title: "Brief 草稿流式返回中",
      description:
        event.payload.chunk ?? "云端正在持续返回 ProjectBrief 草稿片段。",
      step: event.step,
      sequence: event.sequence,
      createdAt: event.createdAt
    };
  }

  if (event.type === "project.brief.generated") {
    return {
      id: event.id,
      kind: "system",
      title: "ProjectBrief 草稿已生成",
      description:
        event.payload.projectGoal ?? "结构化 ProjectBrief 草稿已经写回当前项目。",
      step: event.step,
      sequence: event.sequence,
      createdAt: event.createdAt
    };
  }

  if (event.type === "project.brief.updated") {
    return {
      id: event.id,
      kind: "system",
      title: "ProjectBrief 草稿已更新",
      description:
        event.payload.projectGoal ?? "用户已经更新当前 ProjectBrief 草稿。",
      step: event.step,
      sequence: event.sequence,
      createdAt: event.createdAt
    };
  }

  if (event.type === "project.brief.confirmed") {
    return {
      id: event.id,
      kind: "workflow",
      title: "ProjectBrief 已确认",
      description:
        event.payload.projectContextId
          ? `当前 ProjectBrief 已固化为 Project Context ${event.payload.projectContextId}。`
          : "当前 ProjectBrief 已完成确认，并进入下一阶段前的上下文固化。",
      step: event.step,
      sequence: event.sequence,
      createdAt: event.createdAt
    };
  }

  if (event.type === "manual.confirmation.created") {
    return {
      id: event.id,
      kind: "system",
      title: "需要人工确认",
      description:
        event.payload.summary ?? "当前步骤已创建人工确认事项，流程暂时挂起。",
      step: event.step,
      sequence: event.sequence,
      createdAt: event.createdAt
    };
  }

  if (event.type === "clarification.message.responded") {
    return {
      id: event.id,
      kind: "system",
      title: "已生成新的澄清追问",
      description:
        event.payload.reply ?? "系统已根据当前补充内容生成下一轮澄清提示。",
      step: event.step,
      sequence: event.sequence,
      createdAt: event.createdAt
    };
  }

  if (event.type === "brief.generation.blocked") {
    return {
      id: event.id,
      kind: "system",
      title: "高风险需求已拦截",
      description:
        event.payload.message ?? "检测到高风险需求，已暂停默认方案生成。",
      step: event.step,
      sequence: event.sequence,
      createdAt: event.createdAt
    };
  }

  return {
    id: event.id,
    kind: "system",
    title: event.type,
    description: `步骤 ${event.step} 收到一条未分类事件。`,
    step: event.step,
    sequence: event.sequence,
    createdAt: event.createdAt
  };
}