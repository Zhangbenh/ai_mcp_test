import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import BuildPage from "./page";
import {
  createCompanionHealthResponse,
  createProjectDetailResponse
} from "../../../test-support";

describe("BuildPage", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("React", React);
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("keeps build and flash actions gated when the local runtime is not ready", async () => {
    fetchMock
      .mockResolvedValueOnce(createProjectDetailResponse("build_preparation"))
      .mockResolvedValueOnce(createCompanionHealthResponse({ runtimeReady: false }));

    const markup = renderToStaticMarkup(
      await BuildPage({
        params: Promise.resolve({ projectId: "project-1" })
      })
    );

    expect(markup).toContain("编译烧录页");
    expect(markup).toContain("本地运行时尚未就绪");
    expect(markup).toContain("开始配对");
    expect(markup).toContain("禁用真实设备烧录入口");
  });
});