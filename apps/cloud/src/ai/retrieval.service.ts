import { Injectable } from "@nestjs/common";
import type { ProjectDetailResponse } from "../projects/projects.types";
import type { RetrievalResult, SkillDefinition } from "./ai.types";

@Injectable()
export class RetrievalService {
  retrieve(
    project: ProjectDetailResponse,
    skill: SkillDefinition
  ): RetrievalResult {
    return {
      profile: skill.retrievalProfile,
      sections: [
        {
          title: "project_context",
          content: `项目 ${project.project.name} 当前位于 ${project.currentVersion.currentStep}，创建人是 ${project.owner.displayName}。`
        },
        {
          title: "project_description",
          content:
            project.project.description ||
            "当前项目尚未补充详细说明，需要先澄清演示目标、输入输出和成功标准。"
        },
        {
          title: "sprint_goal",
          content:
            "当前 Sprint 7 要把需求澄清结果升级为结构化 ProjectBrief 草稿，并保留澄清问题与风险提示。"
        }
      ]
    };
  }
}