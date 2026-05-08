import { Injectable } from "@nestjs/common";
import type { ProjectStep } from "./projects.types";

export type WorkflowTransition = {
  fromStep: ProjectStep;
  toStep: ProjectStep;
  eventType: string;
  payload: Record<string, string>;
};

@Injectable()
export class WorkflowOrchestrator {
  advance(currentStep: ProjectStep): WorkflowTransition | null {
    if (currentStep === "project_created") {
      return {
        fromStep: currentStep,
        toStep: "requirements_clarification",
        eventType: "workflow.step.advanced",
        payload: {
          fromStep: currentStep,
          toStep: "requirements_clarification",
          transition: "project_created_to_requirements_clarification"
        }
      };
    }

    return null;
  }
}