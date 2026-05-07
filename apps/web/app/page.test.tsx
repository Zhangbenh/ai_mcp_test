import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import HomePage from "./page";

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

  it("renders a create-project entrypoint and empty state", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ items: [] }));

    const markup = renderToStaticMarkup(await HomePage());

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(markup).toContain("创建项目");
    expect(markup).toContain("项目列表");
    expect(markup).toContain("暂无项目");
  });

  it("renders project list and the active project summary", async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({
          items: [
            {
              id: "project-1",
              name: "Blink monitor",
              description: "Track LED patterns for a classroom demo",
              ownerName: "Solo Builder",
              currentVersionId: "version-1",
              currentStep: "project_created",
              versionNumber: 1,
              updatedAt: "2026-05-07T12:00:00.000Z",
              eventCount: 1
            }
          ]
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          owner: {
            id: "user-1",
            displayName: "Solo Builder",
            createdAt: "2026-05-07T12:00:00.000Z",
            updatedAt: "2026-05-07T12:00:00.000Z"
          },
          project: {
            id: "project-1",
            ownerUserId: "user-1",
            name: "Blink monitor",
            description: "Track LED patterns for a classroom demo",
            createdAt: "2026-05-07T12:00:00.000Z",
            updatedAt: "2026-05-07T12:00:00.000Z"
          },
          currentVersion: {
            id: "version-1",
            projectId: "project-1",
            versionNumber: 1,
            currentStep: "project_created",
            createdAt: "2026-05-07T12:00:00.000Z",
            updatedAt: "2026-05-07T12:00:00.000Z"
          },
          versions: [
            {
              id: "version-1",
              projectId: "project-1",
              versionNumber: 1,
              currentStep: "project_created",
              createdAt: "2026-05-07T12:00:00.000Z",
              updatedAt: "2026-05-07T12:00:00.000Z"
            }
          ],
          events: [
            {
              id: "event-1",
              projectId: "project-1",
              projectVersionId: "version-1",
              sequence: 1,
              type: "project.created",
              step: "project_created",
              createdAt: "2026-05-07T12:00:00.000Z",
              payload: {
                name: "Blink monitor",
                description: "Track LED patterns for a classroom demo",
                ownerName: "Solo Builder"
              }
            }
          ]
        })
      );

    const markup = renderToStaticMarkup(await HomePage());

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(markup).toContain("Blink monitor");
    expect(markup).toContain("Solo Builder");
    expect(markup).toContain("项目已创建");
    expect(markup).toContain("project.created");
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
