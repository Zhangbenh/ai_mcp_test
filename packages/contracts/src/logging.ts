import { z } from "zod";

export const logLevelSchema = z.enum(["debug", "info", "warn", "error"]);

export const runtimeEnvironmentSchema = z.enum(["dev", "staging", "prod"]);

export const logSourceSchema = z.enum([
  "web",
  "cloud",
  "companion",
  "workflow",
  "external"
]);

export const logObjectTypeSchema = z.enum([
  "project",
  "project_version",
  "task_event",
  "build_job",
  "flash_job",
  "serial_session",
  "manual_confirmation",
  "companion_session"
]);

export const baseLogFieldsSchema = z.object({
  timestamp: z.string().datetime(),
  level: logLevelSchema,
  service: z.string().min(1),
  environment: runtimeEnvironmentSchema,
  source: logSourceSchema,
  message: z.string().min(1),
  projectId: z.string().uuid().optional(),
  projectVersionId: z.string().uuid().optional(),
  correlationId: z.string().uuid().optional(),
  companionId: z.string().min(1).optional(),
  deviceId: z.string().min(1).optional(),
  port: z.string().min(1).optional(),
  toolchain: z.string().min(1).optional(),
  boardId: z.string().min(1).optional(),
  objectType: logObjectTypeSchema.optional(),
  objectId: z.string().min(1).optional(),
  eventType: z.string().min(1).optional(),
  traceId: z.string().min(1).optional(),
  spanId: z.string().min(1).optional(),
  metadata: z.record(z.any()).optional()
});

export const taskLogFieldsSchema = baseLogFieldsSchema.extend({
  projectId: z.string().uuid(),
  projectVersionId: z.string().uuid(),
  correlationId: z.string().uuid()
});

export const companionLogFieldsSchema = taskLogFieldsSchema.extend({
  companionId: z.string().min(1)
});

export type BaseLogFields = z.infer<typeof baseLogFieldsSchema>;
export type TaskLogFields = z.infer<typeof taskLogFieldsSchema>;
export type CompanionLogFields = z.infer<typeof companionLogFieldsSchema>;
