import { create } from "zustand";

export type ToastKind = "success" | "error" | "info";

interface UiStore {
  toast: { id: number; message: string; kind: ToastKind } | null;
  sourceOpen: boolean;
  themeOpen: boolean;
  inspectorNodeId: string | null;
  recentNodeId: string | null;
  recentInspectorId: string | null;
  recentAction: string | null;
  showToast: (message: string, kind?: ToastKind) => void;
  dismissToast: () => void;
  setSourceOpen: (open: boolean) => void;
  setThemeOpen: (open: boolean) => void;
  flashAddedNode: (nodeId: string, action: string, inspectorId: string) => void;
  openInspector: (nodeId: string) => void;
  closeInspector: () => void;
}

let addedTimer: number | null = null;

export const useUiStore = create<UiStore>((set) => ({
  toast: null,
  sourceOpen: false,
  themeOpen: false,
  inspectorNodeId: null,
  recentNodeId: null,
  recentInspectorId: null,
  recentAction: null,
  showToast: (message, kind = "info") =>
    set({ toast: { id: Date.now(), message, kind } }),
  dismissToast: () => set({ toast: null }),
  setSourceOpen: (sourceOpen) => set({ sourceOpen }),
  setThemeOpen: (themeOpen) => set({ themeOpen }),
  flashAddedNode: (nodeId, action, inspectorId) => {
    set({ recentNodeId: nodeId, recentInspectorId: inspectorId, recentAction: action });
    if (addedTimer !== null) window.clearTimeout(addedTimer);
    addedTimer = window.setTimeout(() => {
      set((state) =>
        state.recentNodeId === nodeId
          ? { recentNodeId: null, recentInspectorId: null, recentAction: null }
          : state,
      );
      addedTimer = null;
    }, 1400);
  },
  openInspector: (inspectorNodeId) => set({ inspectorNodeId }),
  closeInspector: () => set({ inspectorNodeId: null }),
}));
