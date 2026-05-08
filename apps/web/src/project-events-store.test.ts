import { describe, expect, it, vi } from "vitest";
import {
  createProjectEventsStore,
  subscribeToProjectEvents
} from "./project-events-store";
import type { ProjectDetailResponse } from "./projects-api";

describe("project events store", () => {
  it("hydrates detail payloads and applies streamed workflow events", () => {
    const store = createProjectEventsStore();

    store.getState().hydrate(createProjectDetailResponse());

    expect(store.getState().currentStep).toBe("project_created");
    expect(store.getState().viewModels[0]?.title).toBe("项目创建完成");

    store.getState().applyEvent(createAdvancedEvent());

    expect(store.getState().currentStep).toBe(
      "requirements_clarification"
    );
    expect(store.getState().viewModels.at(-1)?.title).toBe("进入需求澄清");
  });

  it("subscribes to project.event messages over EventSource", () => {
    const source = new FakeEventSource();
    const onError = vi.fn();
    const receivedSteps: string[] = [];
    const unsubscribe = subscribeToProjectEvents({
      cloudBaseUrl: "http://localhost:4000",
      projectId: "project-1",
      eventSourceFactory: () => source,
      onEvent: (event) => {
        receivedSteps.push(event.step);
      },
      onError
    });

    source.dispatch("project.event", JSON.stringify(createAdvancedEvent()));

    expect(receivedSteps).toEqual(["requirements_clarification"]);
    expect(onError).not.toHaveBeenCalled();

    unsubscribe();

    expect(source.closed).toBe(true);
  });
});

function createProjectDetailResponse(): ProjectDetailResponse {
  return {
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
    projectBrief: null,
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
          ownerName: "Solo Builder"
        }
      }
    ]
  };
}

function createAdvancedEvent() {
  return {
    id: "event-2",
    projectId: "project-1",
    projectVersionId: "version-1",
    sequence: 2,
    type: "workflow.step.advanced",
    step: "requirements_clarification" as const,
    createdAt: "2026-05-07T12:10:00.000Z",
    payload: {
      fromStep: "project_created",
      toStep: "requirements_clarification"
    }
  };
}

class FakeEventSource {
  closed = false;

  private listeners = new Map<
    string,
    Array<(event: { data: string }) => void>
  >();

  onerror: ((event: unknown) => void) | null = null;

  addEventListener(type: string, listener: (event: { data: string }) => void) {
    const existing = this.listeners.get(type) ?? [];
    existing.push(listener);
    this.listeners.set(type, existing);
  }

  close() {
    this.closed = true;
  }

  dispatch(type: string, data: string) {
    const listeners = this.listeners.get(type) ?? [];

    for (const listener of listeners) {
      listener({ data });
    }
  }
}