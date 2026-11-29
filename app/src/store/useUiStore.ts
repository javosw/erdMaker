import { create } from "zustand";

export type ToastKind = "success" | "error" | "info";

interface UiStore {
  toast: { id: number; message: string; kind: ToastKind } | null;
  sourceOpen: boolean;
  themeOpen: boolean;
  inspectorNodeId: string | null;
  recentNodeId: string | null;
  showToast: (message: string, kind?: ToastKind) => void;
  dismissToast: () => void;
  setSourceOpen: (open: boolean) => void;
  setThemeOpen: (open: boolean) => void;
  flashAddedNode: (nodeId: string) => void;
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
  showToast: (message, kind = "info") =>
    set({ toast: { id: Date.now(), message, kind } }),
  dismissToast: () => set({ toast: null }),
  setSourceOpen: (sourceOpen) => set({ sourceOpen }),
  setThemeOpen: (themeOpen) => set({ themeOpen }),
  flashAddedNode: (nodeId) => {
    set({ recentNodeId: nodeId });
    if (addedTimer !== null) window.clearTimeout(addedTimer);
    addedTimer = window.setTimeout(() => {
      set((state) => (state.recentNodeId === nodeId ? { recentNodeId: null } : state));
      addedTimer = null;
    }, 900);
  },
  openInspector: (inspectorNodeId) => set({ inspectorNodeId }),
  closeInspector: () => set({ inspectorNodeId: null }),
}));
