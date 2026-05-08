import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ProjectsPage from "./page";
import {
  createCompanionHealthResponse,
  createProjectListResponse
} from "../test-support";

describe("ProjectsPage", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("React", React);
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders project list, current-step continue links and history entrypoints", async () => {
    fetchMock
      .mockResolvedValueOnce(createProjectListResponse("requirements_clarification"))
      .mockResolvedValueOnce(createCompanionHealthResponse({ runtimeReady: false }));

    const markup = renderToStaticMarkup(await ProjectsPage());

    expect(markup).toContain("项目列表页");
    expect(markup).toContain("继续当前步骤");
    expect(markup).toContain("/projects/project-1/clarify");
    expect(markup).toContain("最近任务");
    expect(markup).toContain("/projects/project-1/history");
    expect(markup).toContain("本地运行时未完全就绪");
  });
});