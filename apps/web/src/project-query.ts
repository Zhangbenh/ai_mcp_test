export const projectQueryKeys = {
  list: (cloudBaseUrl: string) => ["cloud", cloudBaseUrl, "projects"] as const,
  detail: (cloudBaseUrl: string, projectId: string) =>
    ["cloud", cloudBaseUrl, "projects", projectId] as const,
  conversation: (
    cloudBaseUrl: string,
    projectId: string,
    currentStep: string
  ) =>
    [
      "cloud",
      cloudBaseUrl,
      "projects",
      projectId,
      "conversation",
      currentStep
    ] as const
};

export const companionQueryKeys = {
  health: (companionBaseUrl: string) =>
    ["companion", companionBaseUrl, "health"] as const,
  devices: (companionBaseUrl: string) =>
    ["companion", companionBaseUrl, "devices"] as const
};