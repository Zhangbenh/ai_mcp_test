import type { ProjectDetailResponse, ProjectStep } from "../projects/projects.types";

export type SkillId = "clarify_requirement";

export type SkillDefinition = {
  id: SkillId;
  version: string;
  supportedStep: ProjectStep;
  systemPromptTemplateId: "requirements-clarification-v1";
  retrievalProfile: "project-context-minimal";
  outputSchema: "requirements-clarification-output-v1";
  modelTier: "fast" | "quality";
};

export type RetrievalContextSection = {
  title: string;
  content: string;
};

export type RetrievalResult = {
  profile: string;
  sections: RetrievalContextSection[];
};

export type RequirementsClarificationOutput = {
  summary: string;
  firstQuestion: string;
  rationale: string;
  audience: string;
  projectGoal: string;
  coreFeatures: string[];
  keyConstraints: string[];
  riskPoints: string[];
  pendingConfirmations: string[];
  clarifyingQuestions: string[];
  glossary: Array<{
    term: string;
    explanation: string;
  }>;
};

export type ModelRoute = {
  provider: "mock" | "deepseek";
  model: string;
  baseUrl: string;
  apiKey: string | null;
};

export type RenderedPrompt = {
  systemPrompt: string;
  userPrompt: string;
};

export type AIExecutionResult = {
  skill: SkillDefinition;
  route: ModelRoute;
  retrieval: RetrievalResult;
  prompt: RenderedPrompt;
  output: RequirementsClarificationOutput;
};

export type ProjectScopedSkillInput = {
  project: ProjectDetailResponse;
  skill: SkillDefinition;
  retrieval: RetrievalResult;
};