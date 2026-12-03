import { create } from "zustand";

export type ToastKind = "success" | "error" | "info";
export type HelpView = "instructions" | "shortcuts" | "about";
export type ExportMode = "full" | "selection";

interface UiStore {
  toast: { id: number; message: string; kind: ToastKind } | null;
  sourceOpen: boolean;
  themeOpen: boolean;
  helpView: HelpView | null;
  inspectorNodeId: string | null;
  recentNodeId: string | null;
  /**
   * A non-null mode freezes the canvas rendering for an image capture. Both
   * modes rebuild the flow nodes as unselected so no selection strokes or
   * resize grips reach the PNG; `exportSelectionIds` is the snapshot used to
   * mark and filter the elements for a selection export. The real selection
   * stays in the diagram store so the editor restores it afterwards.
   */
  exportMode: ExportMode | null;
  exportSelectionIds: string[];
  showToast: (message: string, kind?: ToastKind) => void;
  dismissToast: () => void;
  setSourceOpen: (open: boolean) => void;
  setThemeOpen: (open: boolean) => void;
  setHelpView: (view: HelpView | null) => void;
  beginExport: (mode: ExportMode, selectionIds?: string[]) => void;
  endExport: () => void;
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
  inspectorNodeId: null,
  recentNodeId: null,
  exportMode: null,
  exportSelectionIds: [],
  showToast: (message, kind = "info") =>
    set({ toast: { id: Date.now(), message, kind } }),
  dismissToast: () => set({ toast: null }),
  setSourceOpen: (sourceOpen) => set({ sourceOpen }),
  setThemeOpen: (themeOpen) => set({ themeOpen }),
  setHelpView: (helpView) => set({ helpView }),
  beginExport: (exportMode, selectionIds = []) =>
    set({ exportMode, exportSelectionIds: [...selectionIds] }),
  endExport: () => set({ exportMode: null, exportSelectionIds: [] }),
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
