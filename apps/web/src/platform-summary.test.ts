import { describe, expect, it } from "vitest";
import { getPlatformSummary } from "./platform-summary";

describe("getPlatformSummary", () => {
  it("returns the sprint 1 placeholder summary", () => {
    expect(getPlatformSummary().title).toContain("Sprint 1");
  });
});
