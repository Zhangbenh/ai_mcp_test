import { Injectable } from "@nestjs/common";
import { getDeepSeekRuntimeConfig } from "./deepseek.config";
import type { ModelRoute } from "./ai.types";

@Injectable()
export class ModelRouterService {
  resolve(): ModelRoute {
    const config = getDeepSeekRuntimeConfig();

    if (!config.enabled) {
      return {
        provider: "mock",
        model: config.model,
        baseUrl: config.baseUrl,
        apiKey: null
      };
    }

    return {
      provider: "deepseek",
      model: config.model,
      baseUrl: config.baseUrl,
      apiKey: config.apiKey
    };
  }
}