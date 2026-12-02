import { create } from "zustand";
import { produce } from "immer";
import type {
  AttributeFlags,
  Connection,
  DiagramDocument,
  DiagramNode,
  DiagramTheme,
  EntityKind,
  ExtensionCardinality,
  ExtensionKind,
  LabelNode,
  Participation,
  Viewport,
} from "../domain/types";
import { DEFAULT_VIEWPORT } from "../domain/types";
import { normalizeDiagramTheme } from "../domain/theme";
import { canConnectNodes } from "../domain/connections";
import { radialChildSpawn } from "../lib/spawn";
import {
  ATTRIBUTE_DEFAULT_FLAGS,
  addConnectionToDocument,
  createEmptyDocument,
  deleteNodes,
  descendantAttributeIds,
  getNode,
  nextConnectionId,
  nextNodeId,
  removeConnectionFromDocument,
  removeExtensionChildFromDocument,
  updateConnectionInDocument,
} from "../domain/document";
import {
  extensionChildSelectionId,
  parseExtensionChildSelectionId,
} from "../domain/edgeSelection";

const STORAGE_KEY = "erdmaker.offline.workspace.v1";
const HISTORY_LIMIT = 100;

export interface NodePatch {
  x?: number;
  y?: number;
  name?: string;
  entityKind?: EntityKind;
  weak?: boolean;
  parentId?: string | null;
  flags?: Partial<AttributeFlags>;
  extensionKind?: ExtensionKind;
  participation?: Participation;
  cardinality?: ExtensionCardinality;
  childIds?: string[];
  text?: string;
  width?: number;
  height?: number;
  wrapText?: boolean;
}

interface PersistedWorkspace {
  document: DiagramDocument;
  viewport: Viewport;
  fileName: string;
}

interface DiagramStore {
  document: DiagramDocument;
  selectedIds: string[];
  selectedConnectionId: string | null;
  viewport: Viewport;
  fileName: string;
  fileDirty: boolean;
  lastSavedAt: number | null;
  past: DiagramDocument[];
  future: DiagramDocument[];
  transactionStart: DiagramDocument | null;
  transactionDirty: boolean;

  setSelection: (ids: string[]) => void;
  selectOnly: (id: string | null) => void;
  toggleSelection: (id: string) => void;
  selectConnection: (id: string | null) => void;
  clearSelection: () => void;
  deleteSelected: () => void;
  setViewport: (viewport: Viewport) => void;
  setFileName: (fileName: string) => void;
  markSaved: (fileName?: string) => void;

  beginTransaction: () => void;
  updateNodePositionTransient: (id: string, x: number, y: number) => void;
  endTransaction: () => void;

  addEntity: (x: number, y: number) => string;
  addRelationship: (x: number, y: number) => string;
  addAttribute: (
    parentId: string,
    x?: number,
    y?: number,
    selectNew?: boolean,
  ) => string | null;
  addExtension: (
    parentId: string,
    x?: number,
    y?: number,
    selectNew?: boolean,
  ) => string | null;
  addLabel: (x: number, y: number) => string;
  updateNode: (id: string, patch: NodePatch) => void;
  updateNodeTransient: (id: string, patch: NodePatch) => void;
  deleteNodes: (ids: string[]) => void;

  addConnection: (relationshipId: string, entityId: string) => void;
  addExtensionChild: (extensionId: string, entityId: string) => void;
  updateConnection: (
    id: string,
    patch: Partial<Omit<Connection, "id" | "relationshipId" | "entityId">>,
  ) => void;
  deleteConnection: (id: string) => void;
  deleteExtensionChild: (extensionId: string, entityId: string) => void;

  setTitle: (title: string) => void;
  setDescription: (description: string) => void;
  setTheme: (theme: DiagramTheme) => void;
  replaceDocument: (document: DiagramDocument) => void;
  newDocument: (document?: DiagramDocument, fileName?: string, dirty?: boolean) => void;
  undo: () => void;
  redo: () => void;
}

function loadPersistedWorkspace(): PersistedWorkspace | null {
  if (typeof window === "undefined") return null;
  try {
    const serialized = window.localStorage.getItem(STORAGE_KEY);
    if (!serialized) return null;
    const parsed = JSON.parse(serialized) as Partial<PersistedWorkspace>;
    const document = parsed.document;
    if (
      !document ||
      document.version !== 1 ||
      !Array.isArray(document.nodes) ||
      !Array.isArray(document.connections) ||
      !document.meta?.theme
    ) {
      return null;
    }
    return {
      document: {
        ...document,
        meta: {
          ...document.meta,
          theme: normalizeDiagramTheme(document.meta.theme),
        },
        nodes: document.nodes.map((node) =>
          node.kind === "label" ? { ...node, wrapText: node.wrapText ?? true } : node,
        ),
      },
      viewport: parsed.viewport ?? DEFAULT_VIEWPORT,
      fileName: parsed.fileName || "untitled.erd.yaml",
    };
  } catch {
    return null;
  }
}

function defaultLabel(x: number, y: number, nodes: DiagramNode[]): LabelNode {
  return {
    id: nextNodeId("label", nodes),
    kind: "label",
    text: "<New>",
    x,
    y,
    width: 150,
    height: 40,
    wrapText: true,
  };
}

const persisted = loadPersistedWorkspace();

export const useDiagramStore = create<DiagramStore>((set, get) => {
  const commit = (mutator: (draft: DiagramDocument) => void) => {
    set((state) => {
      const next = produce(state.document, mutator);
      return {
        document: next,
        past: [...state.past, state.document].slice(-HISTORY_LIMIT),
        future: [],
        fileDirty: true,
      };
    });
  };

  const commitAndSelect = (mutator: (draft: DiagramDocument) => string | null) => {
    let selected: string | null = null;
    set((state) => {
      const next = produce(state.document, (draft) => {
        selected = mutator(draft);
      });
      return {
        document: next,
        past: [...state.past, state.document].slice(-HISTORY_LIMIT),
        future: [],
        selectedIds: selected ? [selected] : state.selectedIds,
        selectedConnectionId: null,
        fileDirty: true,
      };
    });
    return selected;
  };

  return {
    document: persisted?.document ?? createEmptyDocument(),
    selectedIds: [],
    selectedConnectionId: null,
    viewport: persisted?.viewport ?? DEFAULT_VIEWPORT,
    fileName: persisted?.fileName ?? "untitled.erd.yaml",
    fileDirty: false,
    lastSavedAt: null,
    past: [],
    future: [],
    transactionStart: null,
    transactionDirty: false,

    setSelection: (ids) =>
      set((state) => {
        const next = [...new Set(ids)];
        if (
          state.selectedConnectionId === null &&
          next.length === state.selectedIds.length &&
          next.every((id, index) => id === state.selectedIds[index])
        ) {
          return state;
        }
        return { selectedIds: next, selectedConnectionId: null };
      }),
    selectOnly: (id) =>
      set((state) => {
        const next = id ? [id] : [];
        if (
          state.selectedConnectionId === null &&
          next.length === state.selectedIds.length &&
          next.every((selected, index) => selected === state.selectedIds[index])
        ) {
          return state;
        }
        return { selectedIds: next, selectedConnectionId: null };
      }),
    toggleSelection: (id) =>
      set((state) => ({
        selectedIds: state.selectedIds.includes(id)
          ? state.selectedIds.filter((selected) => selected !== id)
          : [...state.selectedIds, id],
        selectedConnectionId: null,
      })),
    selectConnection: (id) =>
      set({
        selectedIds: [],
        selectedConnectionId: id,
      }),
    clearSelection: () => set({ selectedIds: [], selectedConnectionId: null }),
    deleteSelected: () => {
      const { selectedConnectionId, selectedIds } = get();
      if (selectedConnectionId) {
        const extensionChild = parseExtensionChildSelectionId(selectedConnectionId);
        if (extensionChild) {
          commit((draft) =>
            removeExtensionChildFromDocument(
              draft,
              extensionChild.extensionId,
              extensionChild.entityId,
            ),
          );
        } else {
          commit((draft) => removeConnectionFromDocument(draft, selectedConnectionId));
        }
        set({ selectedConnectionId: null });
        return;
      }
      if (!selectedIds.length) return;
      commit((draft) => deleteNodes(draft, selectedIds));
      set({ selectedIds: [], selectedConnectionId: null });
    },
    setViewport: (viewport) => set({ viewport }),
    setFileName: (fileName) => set({ fileName }),
    markSaved: (fileName) =>
      set((state) => ({
        fileName: fileName ?? state.fileName,
        fileDirty: false,
        lastSavedAt: Date.now(),
      })),

    beginTransaction: () =>
      set((state) =>
        state.transactionStart
          ? state
          : { transactionStart: state.document, transactionDirty: false },
      ),
    updateNodePositionTransient: (id, x, y) =>
      set((state) => {
        const node = getNode(state.document, id);
        if (!node || (node.x === x && node.y === y)) return state;
        return {
          document: produce(state.document, (draft) => {
            const next = getNode(draft, id);
            if (next) {
              next.x = x;
              next.y = y;
            }
          }),
          transactionDirty: true,
          fileDirty: true,
        };
      }),
    endTransaction: () =>
      set((state) => {
        if (!state.transactionStart) return state;
        if (!state.transactionDirty) return { transactionStart: null };
        return {
          past: [...state.past, state.transactionStart].slice(-HISTORY_LIMIT),
          future: [],
          transactionStart: null,
          transactionDirty: false,
        };
      }),

    addEntity: (x, y) => {
      let id = "";
      set((state) => {
        id = nextNodeId("entity", state.document.nodes);
        const next = produce(state.document, (draft) => {
          draft.nodes.push({
            id,
            kind: "entity",
            name: "<New>",
            entityKind: "regular",
            x,
            y,
          });
        });
        return {
          document: next,
          past: [...state.past, state.document].slice(-HISTORY_LIMIT),
          future: [],
          selectedIds: [id],
          selectedConnectionId: null,
          fileDirty: true,
        };
      });
      return id;
    },
    addRelationship: (x, y) => {
      let id = "";
      set((state) => {
        id = nextNodeId("relationship", state.document.nodes);
        const next = produce(state.document, (draft) => {
          draft.nodes.push({
            id,
            kind: "relationship",
            name: "<New>",
            weak: false,
            x,
            y,
          });
        });
        return {
          document: next,
          past: [...state.past, state.document].slice(-HISTORY_LIMIT),
          future: [],
          selectedIds: [id],
          selectedConnectionId: null,
          fileDirty: true,
        };
      });
      return id;
    },
    addAttribute: (parentId, x, y, selectNew = true) => {
      const parent = getNode(get().document, parentId);
      if (!parent) return null;
      const siblings = get().document.nodes.filter(
        (node) =>
          (node.kind === "attribute" || node.kind === "extension") &&
          node.parentId === parentId,
      );
      const spawn = radialChildSpawn(parent.x, parent.y, siblings.length);
      const spawnX = x ?? spawn.x;
      const spawnY = y ?? spawn.y;
      const previousSelection = get().selectedIds;
      const newId = commitAndSelect((draft) => {
        const id = nextNodeId("attribute", draft.nodes);
        draft.nodes.push({
          id,
          kind: "attribute",
          name: "<New>",
          parentId,
          flags: { ...ATTRIBUTE_DEFAULT_FLAGS },
          x: spawnX,
          y: spawnY,
        });
        return id;
      });
      // Callers that want to keep the current inspector open while the new
      // node pulses must not change the selection yet.
      if (!selectNew) set({ selectedIds: previousSelection, selectedConnectionId: null });
      return newId;
    },
    addExtension: (parentId, x, y, selectNew = true) => {
      const parent = getNode(get().document, parentId);
      if (!parent || parent.kind !== "entity") return null;
      const siblings = get().document.nodes.filter(
        (node) =>
          (node.kind === "attribute" || node.kind === "extension") &&
          node.parentId === parentId,
      );
      const spawn = radialChildSpawn(parent.x, parent.y, siblings.length);
      const previousSelection = get().selectedIds;
      const id = commitAndSelect((draft) => {
        const newId = nextNodeId("extension", draft.nodes);
        draft.nodes.push({
          id: newId,
          kind: "extension",
          parentId,
          extensionKind: "undefined",
          participation: "partial",
          cardinality: "disjoint",
          childIds: [],
          x: x ?? spawn.x,
          y: y ?? spawn.y,
        });
        return newId;
      });
      // Keep the current inspector open while the new node pulses.
      if (!selectNew) set({ selectedIds: previousSelection, selectedConnectionId: null });
      return id;
    },
    addLabel: (x, y) => {
      let id = "";
      set((state) => {
        const label = defaultLabel(x, y, state.document.nodes);
        id = label.id;
        const next = produce(state.document, (draft) => {
          draft.nodes.push(label);
        });
        return {
          document: next,
          past: [...state.past, state.document].slice(-HISTORY_LIMIT),
          future: [],
          selectedIds: [id],
          selectedConnectionId: null,
          fileDirty: true,
        };
      });
      return id;
    },
    updateNode: (id, patch) => {
      let removedIds: string[] = [];
      commit((draft) => {
        const node = getNode(draft, id);
        if (!node) return;
        Object.assign(node, patch);
        if (node.kind === "attribute" && patch.flags) {
          node.flags = { ...node.flags, ...patch.flags };
          if (patch.flags.composite === false) {
            removedIds = descendantAttributeIds(draft.nodes, node.id);
            if (removedIds.length) deleteNodes(draft, removedIds);
          }
        }
      });
      if (removedIds.length) {
        const removed = new Set(removedIds);
        set((state) => ({
          selectedIds: state.selectedIds.filter((selectedId) => !removed.has(selectedId)),
        }));
      }
    },
    updateNodeTransient: (id, patch) => {
      set((state) => ({
        document: produce(state.document, (draft) => {
          const node = getNode(draft, id);
          if (!node) return;
          Object.assign(node, patch);
          if (node.kind === "attribute" && patch.flags) {
            node.flags = { ...node.flags, ...patch.flags };
          }
        }),
        transactionDirty: true,
        fileDirty: true,
      }));
    },
    deleteNodes: (ids) => {
      if (!ids.length) return;
      commit((draft) => deleteNodes(draft, ids));
      set((state) => ({
        selectedIds: state.selectedIds.filter((id) => !ids.includes(id)),
        selectedConnectionId: null,
      }));
    },
    addConnection: (relationshipId, entityId) => {
      commit((draft) => {
        addConnectionToDocument(draft, relationshipId, entityId);
      });
    },
    addExtensionChild: (extensionId, entityId) => {
      const source = getNode(get().document, extensionId);
      const target = getNode(get().document, entityId);
      if (!source || !target || !canConnectNodes(source, target)) return;
      commit((draft) => {
        const extension = getNode(draft, extensionId);
        if (extension?.kind === "extension" && !extension.childIds.includes(entityId)) {
          extension.childIds.push(entityId);
        }
      });
    },
    updateConnection: (id, patch) => {
      commit((draft) => updateConnectionInDocument(draft, id, patch));
    },
    deleteConnection: (id) => {
      commit((draft) => removeConnectionFromDocument(draft, id));
      set((state) => ({
        selectedConnectionId:
          state.selectedConnectionId === id ? null : state.selectedConnectionId,
      }));
    },
    deleteExtensionChild: (extensionId, entityId) => {
      const selectionId = extensionChildSelectionId(extensionId, entityId);
      commit((draft) => removeExtensionChildFromDocument(draft, extensionId, entityId));
      set((state) => ({
        selectedConnectionId:
          state.selectedConnectionId === selectionId ? null : state.selectedConnectionId,
      }));
    },

    setTitle: (title) => commit((draft) => void (draft.meta.title = title)),
    setDescription: (description) =>
      commit((draft) => void (draft.meta.description = description)),
    setTheme: (theme) => commit((draft) => void (draft.meta.theme = { ...theme })),
    replaceDocument: (document) => {
      set((state) => ({
        document,
        past: [...state.past, state.document].slice(-HISTORY_LIMIT),
        future: [],
        selectedIds: state.selectedIds.filter((id) =>
          document.nodes.some((node) => node.id === id),
        ),
        selectedConnectionId: null,
        fileDirty: true,
      }));
    },
    newDocument: (document, fileName, dirty = false) => {
      const next = document ?? createEmptyDocument();
      set({
        document: next,
        selectedIds: [],
        selectedConnectionId: null,
        past: [],
        future: [],
        transactionStart: null,
        transactionDirty: false,
        fileName: fileName ?? "untitled.erd.yaml",
        fileDirty: dirty,
        lastSavedAt: null,
      });
    },
    undo: () =>
      set((state) => {
        const previous = state.past[state.past.length - 1];
        if (!previous) return state;
        return {
          document: previous,
          past: state.past.slice(0, -1),
          future: [state.document, ...state.future].slice(0, HISTORY_LIMIT),
          selectedIds: state.selectedIds.filter((id) =>
            previous.nodes.some((node) => node.id === id),
          ),
          selectedConnectionId: null,
          fileDirty: true,
        };
      }),
    redo: () =>
      set((state) => {
        const next = state.future[0];
        if (!next) return state;
        return {
          document: next,
          past: [...state.past, state.document].slice(-HISTORY_LIMIT),
          future: state.future.slice(1),
          selectedIds: state.selectedIds.filter((id) =>
            next.nodes.some((node) => node.id === id),
          ),
          selectedConnectionId: null,
          fileDirty: true,
        };
      }),
  };
});

if (typeof window !== "undefined") {
  let saveTimer: ReturnType<typeof setTimeout> | undefined;
  const persistNow = () => {
    const workspace: PersistedWorkspace = {
      document: useDiagramStore.getState().document,
      viewport: useDiagramStore.getState().viewport,
      fileName: useDiagramStore.getState().fileName,
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace));
    } catch {
      // Ignore storage quota errors; the explicit file save remains the source of truth.
    }
  };

  useDiagramStore.subscribe((state, previous) => {
    if (
      state.document === previous.document &&
      state.viewport === previous.viewport &&
      state.fileName === previous.fileName
    ) {
      return;
    }
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(persistNow, 250);
  });

  window.addEventListener("beforeunload", persistNow);
  window.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") persistNow();
  });
}

export function documentHasNode(document: DiagramDocument, id: string): boolean {
  return document.nodes.some((node) => node.id === id);
}

export function makeConnectionId(connections: Connection[]): string {
  return nextConnectionId(connections);
}
