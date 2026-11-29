import { create } from "zustand";

export type ToastKind = "success" | "error" | "info";

interface UiStore {
  toast: { id: number; message: string; kind: ToastKind } | null;
  sourceOpen: boolean;
  themeOpen: boolean;
  inspectorNodeId: string | null;
  showToast: (message: string, kind?: ToastKind) => void;
  dismissToast: () => void;
  setSourceOpen: (open: boolean) => void;
  setThemeOpen: (open: boolean) => void;
  openInspector: (nodeId: string) => void;
  closeInspector: () => void;
}

export const useUiStore = create<UiStore>((set) => ({
  toast: null,
  sourceOpen: false,
  themeOpen: false,
  inspectorNodeId: null,
  showToast: (message, kind = "info") =>
    set({ toast: { id: Date.now(), message, kind } }),
  dismissToast: () => set({ toast: null }),
  setSourceOpen: (sourceOpen) => set({ sourceOpen }),
  setThemeOpen: (themeOpen) => set({ themeOpen }),
  openInspector: (inspectorNodeId) => set({ inspectorNodeId }),
  closeInspector: () => set({ inspectorNodeId: null }),
}));
