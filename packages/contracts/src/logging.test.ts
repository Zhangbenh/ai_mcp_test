import { describe, expect, it } from "vitest";
import {
  baseLogFieldsSchema,
  companionLogFieldsSchema,
  taskLogFieldsSchema
} from "./logging";

describe("logging schemas", () => {
  it("accepts a base structured log record", () => {
    const record = baseLogFieldsSchema.parse({
      timestamp: "2026-05-07T10:00:00.000Z",
      level: "info",
      service: "cloud-api",
      environment: "dev",
      source: "cloud",
      message: "health check succeeded"
    });

    expect(record.level).toBe("info");
  });

  it("requires correlation fields for task scoped logs", () => {
    expect(() =>
      taskLogFieldsSchema.parse({
        timestamp: "2026-05-07T10:00:00.000Z",
        level: "info",
        service: "workflow",
        environment: "dev",
        source: "workflow",
        message: "task created"
      })
    ).toThrow();
  });

  it("requires companionId for companion scoped logs", () => {
    const record = companionLogFieldsSchema.parse({
      timestamp: "2026-05-07T10:00:00.000Z",
      level: "info",
      service: "companion",
      environment: "dev",
      source: "companion",
      message: "toolchain check completed",
      projectId: "11111111-1111-1111-1111-111111111111",
      projectVersionId: "22222222-2222-2222-2222-222222222222",
      correlationId: "33333333-3333-3333-3333-333333333333",
      companionId: "companion-dev-macbook"
    });

    expect(record.companionId).toBe("companion-dev-macbook");
  });
});
