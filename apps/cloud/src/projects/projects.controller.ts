import {
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  Put,
  type MessageEvent,
  Param,
  Post,
  Sse
} from "@nestjs/common";
import type { Observable } from "rxjs";
import { ProjectEventsStreamService } from "./project-events-stream.service";
import { ProjectsService } from "./projects.service";

@Controller("projects")
export class ProjectsController {
  constructor(
    @Inject(ProjectsService)
    private readonly projectsService: ProjectsService,
    @Inject(ProjectEventsStreamService)
    private readonly projectEventsStream: ProjectEventsStreamService
  ) {}

  @Get()
  listProjects() {
    return this.projectsService.listProjects();
  }

  @Post()
  createProject(@Body() body: unknown) {
    return this.projectsService.createProject(body);
  }

  @Get(":projectId")
  getProject(@Param("projectId") projectId: string) {
    return this.projectsService.getProjectDetail(projectId);
  }

  @Post(":projectId/workflow/advance")
  @HttpCode(200)
  advanceWorkflow(@Param("projectId") projectId: string) {
    return this.projectsService.advanceWorkflow(projectId);
  }

  @Post(":projectId/ai/execute")
  @HttpCode(200)
  executeCurrentAiStep(@Param("projectId") projectId: string) {
    return this.projectsService.executeCurrentAiStep(projectId);
  }

  @Post(":projectId/brief/generate")
  @HttpCode(200)
  generateProjectBrief(@Param("projectId") projectId: string) {
    return this.projectsService.generateProjectBrief(projectId);
  }

  @Post(":projectId/brief/confirm")
  @HttpCode(200)
  confirmProjectBrief(@Param("projectId") projectId: string) {
    return this.projectsService.confirmProjectBrief(projectId);
  }

  @Put(":projectId/brief")
  @HttpCode(200)
  updateProjectBrief(
    @Param("projectId") projectId: string,
    @Body() body: unknown
  ) {
    return this.projectsService.updateProjectBrief(projectId, body);
  }

  @Get(":projectId/manual-confirmations")
  listManualConfirmations(@Param("projectId") projectId: string) {
    return this.projectsService.listManualConfirmations(projectId);
  }

  @Post(":projectId/clarification/messages")
  @HttpCode(200)
  sendClarificationMessage(
    @Param("projectId") projectId: string,
    @Body() body: unknown
  ) {
    return this.projectsService.sendClarificationMessage(projectId, body);
  }

  @Sse(":projectId/events/stream")
  streamProjectEvents(
    @Param("projectId") projectId: string
  ): Observable<MessageEvent> {
    return this.projectEventsStream.stream(projectId);
  }
}
