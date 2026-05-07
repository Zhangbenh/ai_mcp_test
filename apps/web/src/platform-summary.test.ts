import { describe, expect, it } from "vitest";
import { getPlatformSummary } from "./platform-summary";

describe("getPlatformSummary", () => {
  it("returns the sprint 3 project workspace summary", () => {
    const summary = getPlatformSummary(3, 5);

    expect(summary.title).toContain("Sprint 3");
    expect(summary.metrics[0].value).toBe("03");
    expect(summary.metrics[1].value).toBe("05");
  });
});
