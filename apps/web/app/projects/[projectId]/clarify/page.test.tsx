import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ClarifyPage from "./page";
import { createProjectDetailResponse } from "../../../test-support";

describe("ClarifyPage", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("React", React);
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders the clarification page as a dialogue-first layout with a shared sidebar", async () => {
    fetchMock.mockResolvedValueOnce(
      createProjectDetailResponse("requirements_clarification")
    );

    const markup = renderToStaticMarkup(
      await ClarifyPage({
        params: Promise.resolve({ projectId: "project-1" })
      })
    );

    expect(markup).toContain("需求澄清页");
    expect(markup).toContain("对话主面板");
    expect(markup).toContain("ProjectBrief 辅助区");
    expect(markup).toContain("风险与人工确认");
    expect(markup).toContain("需求澄清侧边栏");
    expect(markup).toContain("projectVersionId");
  });
});