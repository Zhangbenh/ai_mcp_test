import { Injectable } from "@nestjs/common";
import type { ProjectStep } from "../projects/projects.types";
import type { SkillDefinition } from "./ai.types";

const skillDefinitions: SkillDefinition[] = [
  {
    id: "clarify_requirement",
    version: "v1",
    supportedStep: "requirements_clarification",
    systemPromptTemplateId: "requirements-clarification-v1",
    retrievalProfile: "project-context-minimal",
    outputSchema: "requirements-clarification-output-v1",
    modelTier: "fast"
  }
];

@Injectable()
export class SkillRegistry {
  resolveForStep(step: ProjectStep) {
    return skillDefinitions.find((skill) => skill.supportedStep === step) ?? null;
  }
}