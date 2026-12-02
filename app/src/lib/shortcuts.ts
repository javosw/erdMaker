export const SHORTCUT_KEYS = {
  newDocument: ["Ctrl/Cmd", "N"],
  open: ["Ctrl/Cmd", "O"],
  save: ["Ctrl/Cmd", "S"],
  saveAs: ["Ctrl/Cmd", "Shift", "S"],
  undo: ["Ctrl/Cmd", "Z"],
  redo: ["Ctrl/Cmd", "Shift", "Z"],
  redoAlternative: ["Ctrl/Cmd", "Y"],
  multiSelectPrimary: ["Ctrl/Cmd", "Click"],
  boxSelect: ["Ctrl/Cmd", "Drag"],
  moveCluster: ["Shift", "Drag"],
  escape: ["Escape"],
  deleteSelection: ["Delete"],
  deleteSelectionAlternative: ["Backspace"],
  zoomIn: ["Ctrl/Cmd", "+"],
  zoomOut: ["Ctrl/Cmd", "-"],
  resetZoom: ["Ctrl/Cmd", "0"],
} as const;

export type ShortcutGroup = {
  id: string;
  title: string;
  items: Array<{ keys: readonly string[]; label: string }>;
};

export const SHORTCUT_GROUPS: ShortcutGroup[] = [
  {
    id: "file",
    title: "File",
    items: [
      { keys: SHORTCUT_KEYS.newDocument, label: "New document" },
      { keys: SHORTCUT_KEYS.open, label: "Open YAML" },
      { keys: SHORTCUT_KEYS.save, label: "Save" },
      { keys: SHORTCUT_KEYS.saveAs, label: "Save as" },
    ],
  },
  {
    id: "history",
    title: "History and editing",
    items: [
      { keys: SHORTCUT_KEYS.undo, label: "Undo" },
      { keys: SHORTCUT_KEYS.redo, label: "Redo" },
      { keys: SHORTCUT_KEYS.redoAlternative, label: "Redo (alternative)" },
      { keys: SHORTCUT_KEYS.deleteSelection, label: "Delete selection" },
      { keys: SHORTCUT_KEYS.deleteSelectionAlternative, label: "Delete selection" },
    ],
  },
  {
    id: "selection",
    title: "Selection",
    items: [
      {
        keys: SHORTCUT_KEYS.multiSelectPrimary,
        label: "Add or remove a node from the selection",
      },
      { keys: SHORTCUT_KEYS.boxSelect, label: "Box selection on empty canvas" },
      {
        keys: SHORTCUT_KEYS.moveCluster,
        label: "Move the coherent attribute cluster",
      },
      { keys: SHORTCUT_KEYS.escape, label: "Clear selection or close a popup" },
    ],
  },
  {
    id: "view",
    title: "View",
    items: [
      { keys: SHORTCUT_KEYS.zoomIn, label: "Zoom in" },
      { keys: SHORTCUT_KEYS.zoomOut, label: "Zoom out" },
      { keys: SHORTCUT_KEYS.resetZoom, label: "Reset zoom to 100%" },
    ],
  },
];

export const CANVAS_GESTURES: ShortcutGroup = {
  id: "canvas",
  title: "Canvas gestures",
  items: [
    { keys: ["Double-click", "Canvas"], label: "Open the add menu" },
    { keys: ["Double-click", "Element"], label: "Open the inspector" },
    { keys: ["Drag", "Canvas"], label: "Pan the diagram" },
    { keys: ["Wheel"], label: "Zoom the diagram" },
  ],
};

export function shortcutLabel(keys: readonly string[]): string {
  return keys.join(" + ");
}
