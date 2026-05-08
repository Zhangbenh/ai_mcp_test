import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import HardwarePage from "./page";
import { createProjectDetailResponse } from "../../../test-support";

describe("HardwarePage", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("React", React);
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders a route guard when the workflow has not yet reached hardware planning", async () => {
    fetchMock.mockResolvedValueOnce(
      createProjectDetailResponse("requirements_clarification")
    );

    const markup = renderToStaticMarkup(
      await HardwarePage({
        params: Promise.resolve({ projectId: "project-1" })
      })
    );

    expect(markup).toContain("当前还不能进入硬件选型页");
    expect(markup).toContain("/projects/project-1/clarify");
    expect(markup).toContain("页面当前步骤只读取 Workflow Orchestrator 返回值");
  });
});