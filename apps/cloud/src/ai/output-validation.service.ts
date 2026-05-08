import { BadRequestException, Injectable } from "@nestjs/common";
import type {
  RequirementsClarificationOutput,
  SkillDefinition
} from "./ai.types";

@Injectable()
export class OutputValidationService {
  validateRequirementsClarification(
    skill: SkillDefinition,
    input: RequirementsClarificationOutput
  ): RequirementsClarificationOutput {
    if (skill.outputSchema !== "requirements-clarification-output-v1") {
      throw new BadRequestException(
        `Unsupported output schema: ${skill.outputSchema}`
      );
    }

    const summary = normalizeRequiredField(input.summary, "summary", 12);
    const firstQuestion = normalizeRequiredField(
      input.firstQuestion,
      "firstQuestion",
      8
    );
    const rationale = normalizeRequiredField(input.rationale, "rationale", 12);
    const audience = normalizeRequiredField(input.audience, "audience", 3);
    const projectGoal = normalizeRequiredField(
      input.projectGoal,
      "projectGoal",
      12
    );
    const coreFeatures = normalizeRequiredList(
      input.coreFeatures,
      "coreFeatures",
      2,
      4
    );
    const keyConstraints = normalizeRequiredList(
      input.keyConstraints,
      "keyConstraints",
      2,
      6
    );
    const riskPoints = normalizeOptionalList(input.riskPoints, "riskPoints");
    const pendingConfirmations = normalizeRequiredList(
      input.pendingConfirmations,
      "pendingConfirmations",
      1,
      6
    );
    const clarifyingQuestions = normalizeRequiredList(
      input.clarifyingQuestions,
      "clarifyingQuestions",
      1,
      8
    );
    const glossary = normalizeGlossary(input.glossary);

    return {
      summary,
      firstQuestion,
      rationale,
      audience,
      projectGoal,
      coreFeatures,
      keyConstraints,
      riskPoints,
      pendingConfirmations,
      clarifyingQuestions,
      glossary
    };
  }
}

function normalizeRequiredField(
  value: unknown,
  fieldName: string,
  minimumLength: number
) {
  if (typeof value !== "string") {
    throw new BadRequestException(
      `AI output field ${fieldName} must be a string`
    );
  }

  const normalized = value.trim();

  if (normalized.length < minimumLength) {
    throw new BadRequestException(
      `AI output field ${fieldName} must be at least ${minimumLength} characters long`
    );
  }

  return normalized;
}

function normalizeRequiredList(
  value: unknown,
  fieldName: string,
  minimumItems: number,
  minimumLength: number
) {
  if (!Array.isArray(value)) {
    throw new BadRequestException(
      `AI output field ${fieldName} must be an array`
    );
  }

  const normalized = value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter((item) => item.length >= minimumLength);

  if (normalized.length < minimumItems) {
    throw new BadRequestException(
      `AI output field ${fieldName} must include at least ${minimumItems} valid items`
    );
  }

  return normalized;
}

function normalizeOptionalList(value: unknown, fieldName: string) {
  if (value === undefined) {
    return [];
  }

  if (!Array.isArray(value)) {
    throw new BadRequestException(
      `AI output field ${fieldName} must be an array when provided`
    );
  }

  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

function normalizeGlossary(value: unknown) {
  if (!Array.isArray(value)) {
    throw new BadRequestException("AI output field glossary must be an array");
  }

  const normalized = value
    .filter(
      (
        item
      ): item is {
        term: string;
        explanation: string;
      } =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as { term?: unknown }).term === "string" &&
        typeof (item as { explanation?: unknown }).explanation === "string"
    )
    .map((item) => ({
      term: item.term.trim(),
      explanation: item.explanation.trim()
    }))
    .filter(
      (item) => item.term.length >= 2 && item.explanation.length >= 6
    );

  if (normalized.length === 0) {
    throw new BadRequestException(
      "AI output field glossary must include at least one valid entry"
    );
  }

  return normalized;
}