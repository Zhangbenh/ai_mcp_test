"use client";

import React from "react";
import { createStore } from "zustand/vanilla";

import type {
  CompanionDevicesResponse,
  CompanionHealthResponse
} from "./companion-api";

type LocalRuntimeEvent =
  | {
      type: "health.snapshot";
      health: CompanionHealthResponse | null;
    }
  | {
      type: "devices.snapshot";
      devices: CompanionDevicesResponse | null;
    }
  | {
      type: "serial.line";
      sessionId: string;
      line: string;
    }
  | {
      type: "load-error";
      message: string | null;
    };

type LocalRuntimeState = {
  health: CompanionHealthResponse | null;
  devices: CompanionDevicesResponse | null;
  loadError: string | null;
  serialLinesBySession: Record<string, string[]>;
  hydrateSnapshot: (snapshot: {
    health: CompanionHealthResponse | null;
    devices: CompanionDevicesResponse | null;
    loadError: string | null;
  }) => void;
  applyEvent: (event: LocalRuntimeEvent) => void;
};

export function createLocalRuntimeStore() {
  return createStore<LocalRuntimeState>()((set) => ({
    health: null,
    devices: null,
    loadError: null,
    serialLinesBySession: {},
    hydrateSnapshot: (snapshot) => {
      set({
        health: snapshot.health,
        devices: snapshot.devices,
        loadError: snapshot.loadError
      });
    },
    applyEvent: (event) => {
      set((state) => {
        if (event.type === "health.snapshot") {
          return {
            ...state,
            health: event.health
          };
        }

        if (event.type === "devices.snapshot") {
          return {
            ...state,
            devices: event.devices
          };
        }

        if (event.type === "load-error") {
          return {
            ...state,
            loadError: event.message
          };
        }

        return {
          ...state,
          serialLinesBySession: {
            ...state.serialLinesBySession,
            [event.sessionId]: [
              ...(state.serialLinesBySession[event.sessionId] ?? []),
              event.line
            ]
          }
        };
      });
    }
  }));
}

export const localRuntimeStore = createLocalRuntimeStore();

export function useLocalRuntimeStore() {
  return React.useSyncExternalStore(
    localRuntimeStore.subscribe,
    localRuntimeStore.getState,
    localRuntimeStore.getState
  );
}