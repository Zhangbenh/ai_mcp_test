import { Injectable } from "@nestjs/common";
import type { ProjectScopedSkillInput, RenderedPrompt } from "./ai.types";

@Injectable()
export class PromptTemplateRegistry {
  render(input: ProjectScopedSkillInput): RenderedPrompt {
    if (input.skill.systemPromptTemplateId !== "requirements-clarification-v1") {
      throw new Error(
        `Unsupported prompt template: ${input.skill.systemPromptTemplateId}`
      );
    }

    const retrievalSummary = input.retrieval.sections
      .map((section) => `${section.title}: ${section.content}`)
      .join("\n");

    return {
      systemPrompt:
        "你是 MCU AI Platform 的需求澄清助手。请只输出 JSON，对项目意图做最小澄清，不要编造硬件型号或实现细节。JSON 必须包含 summary、firstQuestion、rationale、audience、projectGoal、coreFeatures、keyConstraints、riskPoints、pendingConfirmations、clarifyingQuestions、glossary 这些字段。",
      userPrompt: [
        `项目名称: ${input.project.project.name}`,
        `项目说明: ${input.project.project.description || "当前项目还没有补充描述。"}`,
        `当前步骤: ${input.project.currentVersion.currentStep}`,
        `检索上下文:\n${retrievalSummary}`,
        "请返回一个需求澄清 JSON，帮助后续生成结构化 ProjectBrief 草稿。coreFeatures、keyConstraints、pendingConfirmations 和 clarifyingQuestions 至少各返回 2 条，glossary 至少返回 1 条适合初中学生理解的术语解释。"
      ].join("\n\n")
    };
  }
}