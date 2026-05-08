"use client";

import React from "react";
import { createStore } from "zustand/vanilla";

type StepConversationState = {
  draftByContext: Record<string, string>;
  setDraft: (contextKey: string, value: string) => void;
  clearDraft: (contextKey: string) => void;
};

export function buildStepConversationKey(
  projectVersionId: string,
  currentStep: string
) {
  return `${projectVersionId}:${currentStep}`;
}

export function createStepConversationStore() {
  return createStore<StepConversationState>()((set) => ({
    draftByContext: {},
    setDraft: (contextKey, value) => {
      set((state) => ({
        draftByContext: {
          ...state.draftByContext,
          [contextKey]: value
        }
      }));
    },
    clearDraft: (contextKey) => {
      set((state) => {
        const nextDraftByContext = { ...state.draftByContext };

        delete nextDraftByContext[contextKey];

        return {
          draftByContext: nextDraftByContext
        };
      });
    }
  }));
}

export const stepConversationStore = createStepConversationStore();

export function useStepConversationDraft(contextKey: string) {
  const snapshot = React.useSyncExternalStore(
    stepConversationStore.subscribe,
    stepConversationStore.getState,
    stepConversationStore.getState
  );

  return {
    draft: snapshot.draftByContext[contextKey] ?? "",
    setDraft: (value: string) => {
      stepConversationStore.getState().setDraft(contextKey, value);
    },
    clearDraft: () => {
      stepConversationStore.getState().clearDraft(contextKey);
    }
  };
}