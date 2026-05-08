import {
  mapTaskEventToViewModel,
  taskEventRecordSchema,
  validateWithSchema,
  type ProjectEventViewModel,
  type TaskEventRecord
} from "@mcu-ai-platform/contracts";
import { createStore } from "zustand/vanilla";

import type { ProjectDetailResponse, ProjectStep } from "./projects-api";

type ProjectEventsState = {
  activeProjectId: string | null;
  currentStep: ProjectStep | null;
  rawEvents: TaskEventRecord[];
  viewModels: ProjectEventViewModel[];
  hydrate: (detail: ProjectDetailResponse) => void;
  applyEvent: (event: TaskEventRecord) => void;
  reset: () => void;
};

type ProjectEventsStore = ReturnType<typeof createProjectEventsStore>;

type ProjectEventSource = {
  addEventListener: (
    type: string,
    listener: (event: { data: string }) => void
  ) => void;
  close: () => void;
  onerror: ((event: unknown) => void) | null;
};

type SubscribeToProjectEventsOptions = {
  cloudBaseUrl: string;
  projectId: string;
  onEvent: (event: TaskEventRecord) => void;
  onError?: (message: string) => void;
  eventSourceFactory?: (url: string) => ProjectEventSource;
};

export function createProjectEventsStore() {
  return createStore<ProjectEventsState>()((set) => ({
    ...createEmptyState(),
    hydrate: (detail) => {
      const projection = buildProjection(
        detail.project.id,
        detail.events,
        detail.currentVersion.currentStep
      );

      set(projection);
    },
    applyEvent: (event) => {
      set((state) => {
        if (state.activeProjectId && state.activeProjectId !== event.projectId) {
          return state;
        }

        return buildProjection(
          event.projectId,
          [...state.rawEvents, event],
          event.step
        );
      });
    },
    reset: () => {
      set(createEmptyState());
    }
  }));
}

export function subscribeToProjectEvents({
  cloudBaseUrl,
  projectId,
  onEvent,
  onError,
  eventSourceFactory = (url) => new EventSource(url) as ProjectEventSource
}: SubscribeToProjectEventsOptions) {
  const eventSource = eventSourceFactory(
    `${cloudBaseUrl}/projects/${projectId}/events/stream`
  );

  eventSource.addEventListener("project.event", (event) => {
    try {
      const parsed = validateWithSchema(
        taskEventRecordSchema,
        JSON.parse(event.data),
        "project SSE event"
      );

      onEvent(parsed);
    } catch (error) {
      onError?.(readErrorMessage(error));
    }
  });

  eventSource.onerror = () => {
    onError?.("事件流连接中断，页面将保留最近一次同步结果。");
  };

  return () => {
    eventSource.close();
  };
}

function createEmptyState() {
  return {
    activeProjectId: null,
    currentStep: null,
    rawEvents: [] as TaskEventRecord[],
    viewModels: [] as ProjectEventViewModel[]
  };
}

function buildProjection(
  projectId: string,
  events: TaskEventRecord[],
  fallbackStep: ProjectStep
) {
  const sortedEvents = dedupeAndSortEvents(events);

  return {
    activeProjectId: projectId,
    currentStep: sortedEvents.at(-1)?.step ?? fallbackStep,
    rawEvents: sortedEvents,
    viewModels: sortedEvents.map((event) => mapTaskEventToViewModel(event))
  };
}

function dedupeAndSortEvents(events: TaskEventRecord[]) {
  const deduped = new Map<string, TaskEventRecord>();

  for (const event of events) {
    deduped.set(event.id, event);
  }

  return [...deduped.values()].sort((left, right) => left.sequence - right.sequence);
}

function readErrorMessage(error: unknown) {
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }

  return "读取项目事件流失败。";
}

export const projectEventsStore = createProjectEventsStore();

export function getProjectEventsStore(): ProjectEventsStore {
  return projectEventsStore;
}