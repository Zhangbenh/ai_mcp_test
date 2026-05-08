import { BadRequestException, Inject, Injectable } from "@nestjs/common";
import type { ProjectDetailResponse } from "../projects/projects.types";
import {
  getDeepSeekChatCompletionsUrl
} from "./deepseek.config";
import { ModelRouterService } from "./model-router.service";
import { OutputValidationService } from "./output-validation.service";
import { PromptTemplateRegistry } from "./prompt-template-registry";
import { RetrievalService } from "./retrieval.service";
import { SkillRegistry } from "./skill-registry";
import type { AIExecutionResult, RequirementsClarificationOutput } from "./ai.types";

type DeepSeekChatCompletionResponse = {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
};

@Injectable()
export class AIOrchestratorService {
  constructor(
    @Inject(SkillRegistry)
    private readonly skillRegistry: SkillRegistry,
    @Inject(PromptTemplateRegistry)
    private readonly promptTemplateRegistry: PromptTemplateRegistry,
    @Inject(ModelRouterService)
    private readonly modelRouter: ModelRouterService,
    @Inject(RetrievalService)
    private readonly retrievalService: RetrievalService,
    @Inject(OutputValidationService)
    private readonly outputValidationService: OutputValidationService
  ) {}

  async executeCurrentStep(project: ProjectDetailResponse): Promise<AIExecutionResult> {
    const skill = this.skillRegistry.resolveForStep(
      project.currentVersion.currentStep
    );

    if (!skill) {
      throw new BadRequestException(
        `No Sprint 6 skill is registered for step ${project.currentVersion.currentStep}`
      );
    }

    const retrieval = this.retrievalService.retrieve(project, skill);
    const prompt = this.promptTemplateRegistry.render({
      project,
      skill,
      retrieval
    });
    const route = this.modelRouter.resolve();
    const rawOutput =
      route.provider === "deepseek"
        ? await this.executeDeepSeek(route, prompt)
        : createSimulatedRequirementsClarification(project);
    const output = this.outputValidationService.validateRequirementsClarification(
      skill,
      rawOutput
    );

    return {
      skill,
      route,
      retrieval,
      prompt,
      output
    };
  }

  private async executeDeepSeek(
    route: AIExecutionResult["route"],
    prompt: AIExecutionResult["prompt"]
  ) {
    if (!route.apiKey) {
      throw new BadRequestException("DeepSeek API key is required");
    }

    const response = await fetch(getDeepSeekChatCompletionsUrl(route.baseUrl), {
      method: "POST",
      headers: {
        Authorization: `Bearer ${route.apiKey}`,
        "content-type": "application/json"
      },
      body: JSON.stringify({
        model: route.model,
        messages: [
          {
            role: "system",
            content: prompt.systemPrompt
          },
          {
            role: "user",
            content: prompt.userPrompt
          }
        ],
        stream: false
      })
    });

    if (!response.ok) {
      throw new BadRequestException(
        `DeepSeek request failed with status ${response.status}`
      );
    }

    const body = (await response.json()) as DeepSeekChatCompletionResponse;
    const content = body.choices?.[0]?.message?.content?.trim();

    if (!content) {
      throw new BadRequestException(
        "DeepSeek response did not include structured message content"
      );
    }

    return parseRequirementsClarificationContent(content);
  }
}

function createSimulatedRequirementsClarification(
  project: ProjectDetailResponse
): RequirementsClarificationOutput {
  const projectGoal = `围绕 ${project.project.name} 搭建一个适合课堂演示的低风险单片机原型，并先明确第一次演示要观察到的现象。`;
  const clarifyingQuestions = [
    `你希望 ${project.project.name} 在第一次演示时最先展示什么可观察结果？`,
    "这个作品是放在桌面环境演示，还是需要接触真实浇水/户外场景？",
    "你更希望它通过灯光、蜂鸣器还是屏幕来提醒用户？"
  ];

  return {
    summary: `项目 ${project.project.name} 需要先澄清核心演示目标、输入输出和课堂场景，再进入结构化 ProjectBrief 草稿。`,
    firstQuestion: clarifyingQuestions[0],
    rationale:
      "先补齐场景目标、输入输出和成功标准，才能在下一阶段稳定生成结构化 ProjectBrief 草稿。",
    audience: "student-maker",
    projectGoal,
    coreFeatures: [
      "采集一个与作品目标直接相关的输入信号或环境状态。",
      "在检测到关键状态后输出学生可以直接观察到的反馈。",
      "保留一个便于后续扩展成硬件选型和接线方案的最小功能闭环。"
    ],
    keyConstraints: [
      "优先选择适合初中学生创客上手的低风险实现路径。",
      "当前仍缺少板卡、供电、预算和安装环境等关键约束。"
    ],
    riskPoints: [
      "如果后续需要驱动真实水泵或继电器，必须继续确认供电、电流和隔离方式。"
    ],
    pendingConfirmations: [
      "待确认第一次演示时要观察的现象。",
      "待确认设备放置环境、供电方式和是否需要接触真实水源。"
    ],
    clarifyingQuestions,
    glossary: [
      {
        term: "输入",
        explanation: "作品先读取到的信号，比如土壤湿度、按钮状态或温度变化。"
      },
      {
        term: "输出",
        explanation: "作品最终呈现给用户的反馈，比如灯亮、蜂鸣器响或屏幕显示提示。"
      }
    ]
  };
}

function parseRequirementsClarificationContent(content: string) {
  const normalized = content
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim();

  try {
    return JSON.parse(normalized) as RequirementsClarificationOutput;
  } catch {
    throw new BadRequestException(
      "DeepSeek response was not valid JSON for the requirements clarification schema"
    );
  }
}