import { create } from "zustand";

export type ToastKind = "success" | "error" | "info";
export type HelpView = "instructions" | "shortcuts" | "about";

interface UiStore {
  toast: { id: number; message: string; kind: ToastKind } | null;
  sourceOpen: boolean;
  themeOpen: boolean;
  helpView: HelpView | null;
  capturingImage: boolean;
  inspectorNodeId: string | null;
  recentNodeId: string | null;
  /**
   * While a clean export is being captured, React Flow must not paint the
   * interactive selection styling into the PNG. The selection itself is kept
   * in the diagram store so the inspector and status bar do not flicker.
   */
  exporting: boolean;
  showToast: (message: string, kind?: ToastKind) => void;
  dismissToast: () => void;
  setSourceOpen: (open: boolean) => void;
  setThemeOpen: (open: boolean) => void;
  setHelpView: (view: HelpView | null) => void;
  setCapturingImage: (capturingImage: boolean) => void;
  setExporting: (exporting: boolean) => void;
  flashAddedNode: (nodeId: string) => void;
  openInspector: (nodeId: string) => void;
  closeInspector: () => void;
}

/** Keep in sync with the `.is-just-added` animation in `styles.css`. */
export const ADDED_NODE_PULSE_MS = 240;
export const ADDED_NODE_STATE_MS = 320;

let addedTimer: number | null = null;

export const useUiStore = create<UiStore>((set) => ({
  toast: null,
  sourceOpen: false,
  themeOpen: false,
  helpView: null,
  capturingImage: false,
  inspectorNodeId: null,
  recentNodeId: null,
  exporting: false,
  showToast: (message, kind = "info") =>
    set({ toast: { id: Date.now(), message, kind } }),
  dismissToast: () => set({ toast: null }),
  setSourceOpen: (sourceOpen) => set({ sourceOpen }),
  setThemeOpen: (themeOpen) => set({ themeOpen }),
  setHelpView: (helpView) => set({ helpView }),
  setCapturingImage: (capturingImage) => set({ capturingImage }),
  setExporting: (exporting) => set({ exporting }),
  flashAddedNode: (nodeId) => {
    set({ recentNodeId: nodeId });
    if (addedTimer !== null) window.clearTimeout(addedTimer);
    addedTimer = window.setTimeout(() => {
      set((state) => (state.recentNodeId === nodeId ? { recentNodeId: null } : state));
      addedTimer = null;
    }, ADDED_NODE_STATE_MS);
  },
  openInspector: (inspectorNodeId) => set({ inspectorNodeId }),
  closeInspector: () => set({ inspectorNodeId: null }),
}));
