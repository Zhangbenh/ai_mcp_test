import { describe, expect, it } from "vitest";
import {
  defaultDeepSeekBaseUrl,
  defaultDeepSeekModel,
  getDeepSeekChatCompletionsUrl,
  getDeepSeekRuntimeConfig
} from "../src/ai/deepseek.config";

describe("deepseek runtime config", () => {
  it("returns a disabled config when no api key is configured", () => {
    const config = getDeepSeekRuntimeConfig({});

    expect(config.enabled).toBe(false);
    expect(config.apiKey).toBeNull();
    expect(config.baseUrl).toBe(defaultDeepSeekBaseUrl);
    expect(config.model).toBe(defaultDeepSeekModel);
  });

  it("uses configured api key, base url and model", () => {
    const config = getDeepSeekRuntimeConfig({
      DEEPSEEK_API_KEY: "  test-key  ",
      DEEPSEEK_BASE_URL: "https://api.deepseek.com/",
      DEEPSEEK_MODEL: "deepseek-v4-pro"
    });

    expect(config.enabled).toBe(true);
    expect(config.apiKey).toBe("test-key");
    expect(config.baseUrl).toBe("https://api.deepseek.com/");
    expect(config.model).toBe("deepseek-v4-pro");
    expect(getDeepSeekChatCompletionsUrl(config.baseUrl)).toBe(
      "https://api.deepseek.com/chat/completions"
    );
  });

  it("rejects unsupported configured models", () => {
    expect(() =>
      getDeepSeekRuntimeConfig({
        DEEPSEEK_MODEL: "deepseek-chat"
      })
    ).toThrow("Unsupported DeepSeek model: deepseek-chat");
  });
});