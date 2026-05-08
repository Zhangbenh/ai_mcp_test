import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import PairingConfirmPage from "./page";

describe("PairingConfirmPage", () => {
  it("renders the confirmation entrypoint for a pending pairing session", async () => {
    vi.stubGlobal("React", React);

    const markup = renderToStaticMarkup(
      await PairingConfirmPage({
        searchParams: Promise.resolve({
          sessionId: "pair-1",
          sessionToken: "token-1",
          pairingCode: "CP-123456",
          expiresAt: "2026-05-07T12:10:00.000Z"
        })
      })
    );

    expect(markup).toContain("配对确认");
    expect(markup).toContain("CP-123456");
    expect(markup).toContain("确认本机配对");

    vi.unstubAllGlobals();
  });
});
