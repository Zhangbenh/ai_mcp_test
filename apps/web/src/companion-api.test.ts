import { describe, expect, it, vi } from "vitest";
import {
  confirmPairingSession,
  createPairingSession,
  formatCloudStatusLabel,
  formatPairingStatusLabel,
  getCompanionApiBaseUrl
} from "./companion-api";

describe("companion api", () => {
  it("creates a pairing session and returns a pairing code", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          sessionId: "pair-1",
          sessionToken: "token-1",
          status: "pending_confirmation",
          requestedBy: "web",
          deviceLabel: "MCU AI Platform Web",
          pairingCode: "CP-123456",
          expiresAt: "2026-05-07T12:10:00.000Z"
        }),
        {
          status: 201,
          headers: {
            "content-type": "application/json"
          }
        }
      )
    );

    const result = await createPairingSession(
      "http://localhost:4400",
      {
        requestedBy: "web",
        deviceLabel: "MCU AI Platform Web"
      },
      fetchMock
    );

    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:4400/local/pairing/session",
      expect.objectContaining({
        method: "POST"
      })
    );
    expect(result.pairingCode).toBe("CP-123456");
    expect(result.status).toBe("pending_confirmation");
  });

  it("formats connected and degraded cloud status", () => {
    expect(formatCloudStatusLabel("connected")).toBe("已连接");
    expect(formatCloudStatusLabel("degraded")).toBe("连接异常");
  });

  it("confirms a pairing session with a one-time token", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          sessionId: "pair-1",
          status: "paired",
          confirmedAt: "2026-05-07T12:06:00.000Z"
        }),
        {
          status: 200,
          headers: {
            "content-type": "application/json"
          }
        }
      )
    );

    const result = await confirmPairingSession(
      "http://localhost:4400",
      {
        sessionId: "pair-1",
        sessionToken: "token-1"
      },
      fetchMock
    );

    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:4400/local/pairing/session/confirm",
      expect.objectContaining({
        method: "POST"
      })
    );
    expect(result.status).toBe("paired");
  });

  it("formats paired pairing status", () => {
    expect(formatPairingStatusLabel("paired")).toBe("已配对");
  });

  it("uses the default companion base url", () => {
    expect(getCompanionApiBaseUrl()).toBe("http://localhost:4400");
  });
});
