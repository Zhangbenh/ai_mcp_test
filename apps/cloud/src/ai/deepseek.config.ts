export type DeepSeekModel = "deepseek-v4-flash" | "deepseek-v4-pro";

export type DeepSeekRuntimeConfig = {
  apiKey: string | null;
  baseUrl: string;
  model: DeepSeekModel;
  enabled: boolean;
};

export const defaultDeepSeekBaseUrl = "https://api.deepseek.com";
export const defaultDeepSeekModel: DeepSeekModel = "deepseek-v4-flash";

export function getDeepSeekRuntimeConfig(
  env: NodeJS.ProcessEnv = process.env
): DeepSeekRuntimeConfig {
  const apiKey = normalizeSecret(env.DEEPSEEK_API_KEY);

  return {
    apiKey,
    baseUrl: normalizeBaseUrl(env.DEEPSEEK_BASE_URL),
    model: resolveDeepSeekModel(env.DEEPSEEK_MODEL),
    enabled: apiKey !== null
  };
}

export function getDeepSeekChatCompletionsUrl(baseUrl = defaultDeepSeekBaseUrl) {
  return `${baseUrl.replace(/\/+$/, "")}/chat/completions`;
}

function normalizeSecret(value: string | undefined) {
  const normalized = value?.trim();

  return normalized ? normalized : null;
}

function normalizeBaseUrl(value: string | undefined) {
  const normalized = value?.trim();

  return normalized ? normalized : defaultDeepSeekBaseUrl;
}

function resolveDeepSeekModel(value: string | undefined): DeepSeekModel {
  const normalized = value?.trim();

  if (!normalized) {
    return defaultDeepSeekModel;
  }

  if (normalized === "deepseek-v4-flash" || normalized === "deepseek-v4-pro") {
    return normalized;
  }

  throw new Error(`Unsupported DeepSeek model: ${normalized}`);
}