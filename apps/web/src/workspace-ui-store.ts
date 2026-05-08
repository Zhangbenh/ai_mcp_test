"use client";

import React from "react";
import { createStore } from "zustand/vanilla";

type WorkspaceUiState = {
  conversationSidebarOpen: boolean;
  detailPanel: "events" | "history";
  lastVisitedPathByProject: Record<string, string>;
  setConversationSidebarOpen: (open: boolean) => void;
  setDetailPanel: (panel: "events" | "history") => void;
  rememberProjectPath: (projectId: string, path: string) => void;
};

export function createWorkspaceUiStore() {
  return createStore<WorkspaceUiState>()((set) => ({
    conversationSidebarOpen: true,
    detailPanel: "events",
    lastVisitedPathByProject: {},
    setConversationSidebarOpen: (open) => {
      set({ conversationSidebarOpen: open });
    },
    setDetailPanel: (panel) => {
      set({ detailPanel: panel });
    },
    rememberProjectPath: (projectId, path) => {
      set((state) => ({
        lastVisitedPathByProject: {
          ...state.lastVisitedPathByProject,
          [projectId]: path
        }
      }));
    }
  }));
}

export const workspaceUiStore = createWorkspaceUiStore();

export function getWorkspaceUiStore() {
  return workspaceUiStore;
}

export function useWorkspaceUiStore() {
  return React.useSyncExternalStore(
    workspaceUiStore.subscribe,
    workspaceUiStore.getState,
    workspaceUiStore.getState
  );
}