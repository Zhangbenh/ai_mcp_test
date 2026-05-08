import { describe, expect, it } from "vitest";
import { getPlatformSummary } from "./platform-summary";

describe("getPlatformSummary", () => {
  it("returns the sprint 8 workspace summary", () => {
    const summary = getPlatformSummary(3, 5);

    expect(summary.title).toContain("Sprint 8");
    expect(summary.metrics[0].value).toBe("03");
    expect(summary.metrics[1].value).toBe("05");
    expect(summary.metrics[2].value).toBe("Sprint 8");
  });
});
