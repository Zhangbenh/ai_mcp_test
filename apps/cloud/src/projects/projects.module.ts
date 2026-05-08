import { Module } from "@nestjs/common";
import { AIOrchestratorService } from "../ai/ai-orchestrator.service";
import { ModelRouterService } from "../ai/model-router.service";
import { OutputValidationService } from "../ai/output-validation.service";
import { PromptTemplateRegistry } from "../ai/prompt-template-registry";
import { RetrievalService } from "../ai/retrieval.service";
import { SkillRegistry } from "../ai/skill-registry";
import { ProjectEventsStreamService } from "./project-events-stream.service";
import { ProjectsController } from "./projects.controller";
import { ProjectsService } from "./projects.service";
import { ProjectsStore } from "./projects.store";
import { WorkflowOrchestrator } from "./workflow-orchestrator";

@Module({
  controllers: [ProjectsController],
  providers: [
    ProjectsStore,
    SkillRegistry,
    PromptTemplateRegistry,
    ModelRouterService,
    RetrievalService,
    OutputValidationService,
    AIOrchestratorService,
    ProjectEventsStreamService,
    WorkflowOrchestrator,
    ProjectsService
  ]
})
export class ProjectsModule {}
