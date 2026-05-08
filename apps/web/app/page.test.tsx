import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import HomePage from "./page";
import {
  createCompanionDevicesResponse,
  createCompanionHealthResponse,
  createProjectListResponse
} from "./test-support";

describe("HomePage", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("React", React);
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders the environment detection landing shell instead of the old single-page workspace", async () => {
    fetchMock
      .mockResolvedValueOnce(createCompanionHealthResponse())
      .mockResolvedValueOnce(createCompanionDevicesResponse())
      .mockResolvedValueOnce(jsonResponse({ items: [] }));

    const markup = renderToStaticMarkup(await HomePage());

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(markup).toContain("登录与环境检测页");
    expect(markup).toContain("进入项目列表");
    expect(markup).toContain("创建新项目");
    expect(markup).toContain("本地运行时");
    expect(markup).toContain("健康检查未通过时，编译、烧录和串口入口保持禁用");
  });

  it("shows the environment shell with a direct path back to the active project step", async () => {
    fetchMock
      .mockResolvedValueOnce(createCompanionHealthResponse())
      .mockResolvedValueOnce(createCompanionDevicesResponse())
      .mockResolvedValueOnce(createProjectListResponse("requirements_clarification"));

    const markup = renderToStaticMarkup(await HomePage());

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(markup).toContain("Blink monitor");
    expect(markup).toContain("继续当前步骤");
    expect(markup).toContain("/projects/project-1/clarify");
    expect(markup).toContain("Blink monitor");
    expect(markup).toContain("/dev/cu.usbmodem1101");
  });
});

function jsonResponse(body: unknown) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: {
      "content-type": "application/json"
    }
  });
}

function createCompanionHealthResponse() {
  return jsonResponse({
    service: "companion-local-api",
    status: "ok",
    version: "0.1.0",
    checkedAt: "2026-05-07T12:00:00.000Z",
    runtimeReady: false,
    pairing: {
      status: "unpaired",
      activeSessionId: null,
      expiresAt: null,
      confirmedAt: null
    },
    cloud: {
      status: "connected",
      gatewayUrl: "ws://localhost:4000/companion-gateway",
      configured: true,
      heartbeatAt: "2026-05-07T12:00:00.000Z",
      lastConnectedAt: "2026-05-07T12:00:00.000Z",
      lastError: ""
    },
    supportedRoutes: [
      "/local/health",
      "/local/devices",
      "/local/pairing/session",
      "/local/pairing/session/confirm"
    ]
  });
}

function createCompanionDevicesResponse() {
  return jsonResponse({
    scanStatus: "ready",
    scannedAt: "2026-05-07T12:00:00.000Z",
    devices: [
      {
        id: "device-arduino-usbmodem1101",
        label: "Arduino USB CDC device",
        platform: "arduino",
        connectionState: "connected",
        portPath: "/dev/cu.usbmodem1101",
        transport: "usb-serial",
        lastSeenAt: "2026-05-07T12:00:00.000Z"
      }
    ],
    issues: []
  });
}
