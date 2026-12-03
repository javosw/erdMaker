import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
} from "react";
import {
  Background,
  BackgroundVariant,
  ConnectionMode,
  ControlButton,
  Controls,
  MiniMap,
  ReactFlow,
  type EdgeTypes,
  type IsValidConnection,
  type NodeChangeset,
  type NodeTypes,
  type OnConnect,
  type OnNodeDrag,
  useReactFlow,
} from "@xyflow/react";
import { Box, Diamond, Type } from "lucide-react";
import { useDiagramStore } from "../store/useDiagramStore";
import { useUiStore } from "../store/useUiStore";
import { useThemeStore } from "../store/useThemeStore";
import { getAppTheme } from "../domain/theme";
import {
  buildFlowEdges,
  buildFlowNodes,
  type EerFlowEdge,
  type EerFlowNode,
  type FlowNodeCache,
} from "../lib/flowMapping";
import { statusBarTop } from "../lib/layout";
import { getCoherentDragIds } from "../domain/neighbors";
import { canConnectNodes } from "../domain/connections";
import { extensionChildSelectionId } from "../domain/edgeSelection";
import { EntityNodeView } from "./nodes/EntityNodeView";
import { RelationshipNodeView } from "./nodes/RelationshipNodeView";
import { AttributeNodeView } from "./nodes/AttributeNodeView";
import { ExtensionNodeView } from "./nodes/ExtensionNodeView";
import { LabelNodeView } from "./nodes/LabelNodeView";
import { EerEdge } from "./edges/EerEdge";
import { EerConnectionLine } from "./edges/EerConnectionLine";
import { ConnectionPopup } from "./ConnectionPopup";
import { Inspector } from "./Inspector";
import { EmptyState } from "./EmptyState";

const nodeTypes: NodeTypes = {
  entity: EntityNodeView,
  relationship: RelationshipNodeView,
  attribute: AttributeNodeView,
  extension: ExtensionNodeView,
  label: LabelNodeView,
};

const edgeTypes: EdgeTypes = {
  eer: EerEdge,
};

const MIN_ZOOM = 0.05;
const MAX_ZOOM = 2.5;
const NO_SELECTION: string[] = [];

function isMultiSelectModifier(event: {
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
}) {
  const primary = event.ctrlKey || event.metaKey;
  // Ctrl/Cmd-click is the only multi-select gesture. Shift is reserved for
  // box selection, so Shift-click and Ctrl/Cmd+Shift-click stay normal clicks.
  return primary && !event.shiftKey;
}

declare global {
  interface Window {
    __erdPinchZoom?: (factor: number, clientX: number, clientY: number) => void;
  }
}

interface DragContext {
  nodeId: string;
  startX: number;
  startY: number;
  neighborStarts: Array<{ id: string; x: number; y: number }>;
}

interface CanvasMenu {
  x: number;
  y: number;
  flowX: number;
  flowY: number;
}

type NewNodeKind = "entity" | "relationship" | "label";

export function Canvas() {
  const document = useDiagramStore((state) => state.document);
  const appTheme = getAppTheme(useThemeStore((state) => state.appThemeId));
  const selectedIds = useDiagramStore((state) => state.selectedIds);
  const selectedConnectionId = useDiagramStore((state) => state.selectedConnectionId);
  const selectConnection = useDiagramStore((state) => state.selectConnection);
  const viewport = useDiagramStore((state) => state.viewport);
  const setSelection = useDiagramStore((state) => state.setSelection);
  const clearSelection = useDiagramStore((state) => state.clearSelection);
  const setViewport = useDiagramStore((state) => state.setViewport);
  const updateNodePositionTransient = useDiagramStore(
    (state) => state.updateNodePositionTransient,
  );
  const updateNodeTransient = useDiagramStore((state) => state.updateNodeTransient);
  const beginTransaction = useDiagramStore((state) => state.beginTransaction);
  const endTransaction = useDiagramStore((state) => state.endTransaction);
  const addConnection = useDiagramStore((state) => state.addConnection);
  const addExtensionChild = useDiagramStore((state) => state.addExtensionChild);
  const {
    screenToFlowPosition,
    getViewport,
    zoomIn,
    zoomOut,
    zoomTo,
    setViewport: setFlowViewport,
  } = useReactFlow();
  const openInspector = useUiStore((state) => state.openInspector);
  const closeInspector = useUiStore((state) => state.closeInspector);
  const flashAddedNode = useUiStore((state) => state.flashAddedNode);
  const exportMode = useUiStore((state) => state.exportMode);
  const exportSelectionIds = useUiStore((state) => state.exportSelectionIds);
  const [canvasMenu, setCanvasMenu] = useState<CanvasMenu | null>(null);
  const [connectionPopup, setConnectionPopup] = useState<{
    connectionId: string;
    x: number;
    y: number;
  } | null>(null);
  const modifiedClickSelection = useRef<{ nodeId: string; ids: string[] } | null>(null);

  const nodeCache = useRef<FlowNodeCache>(new Map());
  const exportingSelection = exportMode === "selection";
  const capturingImage = exportMode !== null;
  const renderedSelection = exportMode ? NO_SELECTION : selectedIds;
  const renderedConnection = exportMode ? null : selectedConnectionId;
  const exportSelectionSet = useMemo(
    () => (exportingSelection ? new Set(exportSelectionIds) : undefined),
    [exportSelectionIds, exportingSelection],
  );
  const nodes = useMemo(
    () =>
      buildFlowNodes(
        document,
        renderedSelection,
        nodeCache.current,
        exportSelectionSet,
      ),
    [document, exportSelectionSet, renderedSelection],
  );
  const edges = useMemo(
    () =>
      buildFlowEdges(
        document,
        renderedSelection,
        renderedConnection,
        capturingImage,
        exportSelectionSet,
      ),
    [capturingImage, document, exportSelectionSet, renderedConnection, renderedSelection],
  );
  const dragContext = useRef<DragContext | null>(null);

  useEffect(() => {
    if (connectionPopup && connectionPopup.connectionId !== selectedConnectionId) {
      setConnectionPopup(null);
    }
  }, [connectionPopup, selectedConnectionId]);

  // The Linux shell forwards native touchpad pinch gestures through this bridge.
  // Keeping the zoom here means only the diagram scales, never the application UI.
  useEffect(() => {
    const zoomAt = (factor: number, clientX: number, clientY: number) => {
      if (!Number.isFinite(factor) || factor <= 0) return;
      const flowElement = window.document.querySelector(".react-flow");
      if (!(flowElement instanceof HTMLElement)) return;
      const rect = flowElement.getBoundingClientRect();
      if (
        clientX < rect.left ||
        clientX > rect.right ||
        clientY < rect.top ||
        clientY > rect.bottom
      ) {
        return;
      }
      const current = getViewport();
      const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, current.zoom * factor));
      if (Math.abs(zoom - current.zoom) < 0.0001) return;
      const localX = clientX - rect.left;
      const localY = clientY - rect.top;
      const flowPoint = screenToFlowPosition({ x: clientX, y: clientY });
      setFlowViewport({
        x: localX - flowPoint.x * zoom,
        y: localY - flowPoint.y * zoom,
        zoom,
      });
    };

    window.__erdPinchZoom = zoomAt;
    return () => {
      if (window.__erdPinchZoom === zoomAt) delete window.__erdPinchZoom;
    };
  }, [getViewport, screenToFlowPosition, setFlowViewport]);

  const onNodesChange = (changes: NodeChangeset<EerFlowNode>) => {
    const selected = new Set(selectedIds);
    let selectionChanged = false;
    for (const change of changes) {
      if (change.type === "position" && change.position) {
        updateNodePositionTransient(change.id, change.position.x, change.position.y);
      }
      if (change.type === "dimensions" && change.resizing && change.dimensions) {
        const node = document.nodes.find((item) => item.id === change.id);
        if (
          node?.kind === "label" &&
          (node.width !== change.dimensions.width || node.height !== change.dimensions.height)
        ) {
          updateNodeTransient(change.id, {
            width: change.dimensions.width,
            height: change.dimensions.height,
          });
        }
      }
      if (change.type === "select") {
        selectionChanged = true;
        if (change.selected) selected.add(change.id);
        else selected.delete(change.id);
      }
    }
    if (selectionChanged) setSelection([...selected]);
  };

  const isValidConnection: IsValidConnection = (connection) => {
    const source = document.nodes.find((node) => node.id === connection.source);
    const target = document.nodes.find((node) => node.id === connection.target);
    return Boolean(source && target && canConnectNodes(source, target));
  };

  const onConnect: OnConnect = (connection) => {
    const source = document.nodes.find((node) => node.id === connection.source);
    const target = document.nodes.find((node) => node.id === connection.target);
    if (!source || !target || !canConnectNodes(source, target)) return;

    if (source.kind === "relationship" && target.kind === "entity") {
      addConnection(source.id, target.id);
    } else if (source.kind === "entity" && target.kind === "relationship") {
      addConnection(target.id, source.id);
    } else if (source.kind === "extension" && target.kind === "entity") {
      addExtensionChild(source.id, target.id);
    } else if (source.kind === "entity" && target.kind === "extension") {
      addExtensionChild(target.id, source.id);
    }
  };

  const onNodeDragStart: OnNodeDrag<EerFlowNode> = (event, node) => {
    beginTransaction();
    const clusterDrag = "shiftKey" in event ? event.shiftKey : false;
    if (!clusterDrag) {
      dragContext.current = null;
      return;
    }

    const selected = new Set(selectedIds);
    const neighborIds = getCoherentDragIds(document, node.id).filter(
      (id) => !selected.has(id),
    );
    const neighborStarts = neighborIds
      .map((id) => document.nodes.find((item) => item.id === id))
      .filter((neighbor): neighbor is NonNullable<typeof neighbor> => Boolean(neighbor))
      .map((neighbor) => ({ id: neighbor.id, x: neighbor.x, y: neighbor.y }));

    dragContext.current = {
      nodeId: node.id,
      startX: node.position.x,
      startY: node.position.y,
      neighborStarts,
    };
  };

  const onNodeDrag: OnNodeDrag<EerFlowNode> = (_event, node) => {
    const context = dragContext.current;
    if (!context) return;
    const dx = node.position.x - context.startX;
    const dy = node.position.y - context.startY;
    for (const neighbor of context.neighborStarts) {
      updateNodePositionTransient(neighbor.id, neighbor.x + dx, neighbor.y + dy);
    }
  };

  const onNodeDragStop: OnNodeDrag<EerFlowNode> = () => {
    dragContext.current = null;
    endTransaction();
  };

  const onNodeClick = (
    event: ReactMouseEvent,
    node: EerFlowNode,
  ) => {
    setConnectionPopup(null);
    if (!isMultiSelectModifier(event)) return;
    const snapshot = modifiedClickSelection.current;
    modifiedClickSelection.current = null;
    if (!snapshot || snapshot.nodeId !== node.id) return;
    const next = snapshot.ids.includes(node.id)
      ? snapshot.ids.filter((id) => id !== node.id)
      : [...snapshot.ids, node.id];
    setSelection(next);
  };

  const connectionIdFromEdge = (edge: EerFlowEdge): string | null => {
    if (edge.data?.kind === "relationship") {
      return edge.data.connection?.id ?? null;
    }
    if (edge.data?.kind === "extension-child") {
      return extensionChildSelectionId(edge.source, edge.target);
    }
    return null;
  };

  const onEdgeClick = (_event: ReactMouseEvent, edge: EerFlowEdge) => {
    const connectionId = connectionIdFromEdge(edge);
    if (!connectionId || edge.data?.kind === "extension-child") return;
    selectConnection(connectionId);
    setConnectionPopup(null);
  };

  const onEdgeDoubleClick = (event: ReactMouseEvent, edge: EerFlowEdge) => {
    const connectionId = connectionIdFromEdge(edge);
    if (!connectionId) return;
    event.preventDefault();
    event.stopPropagation();
    selectConnection(connectionId);
    setConnectionPopup({
      connectionId,
      x: event.clientX,
      y: event.clientY,
    });
  };

  const openAddMenuAt = (clientX: number, clientY: number) => {
    const point = screenToFlowPosition({ x: clientX, y: clientY });
    setCanvasMenu({
      x: clientX,
      y: clientY,
      flowX: point.x,
      flowY: point.y,
    });
  };

  const handleCanvasDoubleClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    const target = event.target;
    if (!(target instanceof Element) || !target.classList.contains("react-flow__pane")) {
      return;
    }
    event.preventDefault();
    openAddMenuAt(event.clientX, event.clientY);
  };

  const addAtMenu = (kind: NewNodeKind) => {
    if (!canvasMenu) return;
    const api = useDiagramStore.getState();
    let id: string | null = null;
    if (kind === "entity") id = api.addEntity(canvasMenu.flowX, canvasMenu.flowY);
    if (kind === "relationship") {
      id = api.addRelationship(canvasMenu.flowX, canvasMenu.flowY);
    }
    if (kind === "label") id = api.addLabel(canvasMenu.flowX, canvasMenu.flowY);
    if (id) {
      flashAddedNode(id);
      openInspector(id);
    }
    setCanvasMenu(null);
  };

  // React Flow's built-in multi-selection modifier is disabled; Ctrl/Cmd-click
  // is handled here. Shift-drag is reserved for the coherent attribute-cluster
  // drag, so the click handler only toggles with Ctrl/Cmd. Capture the modifier
  // and selection before React Flow handles the click, then apply the toggle
  // after onNodeClick.
  useEffect(() => {
    const captureModifiedClick = (event: PointerEvent) => {
      if (!isMultiSelectModifier(event)) {
        modifiedClickSelection.current = null;
        return;
      }
      const target = event.target;
      const nodeElement =
        target instanceof Element ? target.closest(".react-flow__node") : null;
      const nodeId = nodeElement?.getAttribute("data-id");
      if (!nodeId) {
        modifiedClickSelection.current = null;
        return;
      }
      modifiedClickSelection.current = {
        nodeId,
        ids: [...useDiagramStore.getState().selectedIds],
      };
    };
    window.addEventListener("pointerdown", captureModifiedClick, true);
    return () => window.removeEventListener("pointerdown", captureModifiedClick, true);
  }, []);

  useEffect(() => {
    if (!canvasMenu) return;
    const closeOnPointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (target instanceof Element && target.closest(".canvas-context-menu")) {
        return;
      }
      setCanvasMenu(null);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setCanvasMenu(null);
    };
    window.addEventListener("pointerdown", closeOnPointerDown);
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      window.removeEventListener("pointerdown", closeOnPointerDown);
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [canvasMenu]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      const target = event.target as HTMLElement | null;
      const editing =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target?.isContentEditable;
      if (editing) return;

      const zoomInKey = event.key === "+" || event.key === "=";
      const zoomOutKey = event.key === "-" || event.key === "_";
      const resetKey = event.key === "0";
      if (!zoomInKey && !zoomOutKey && !resetKey) return;

      event.preventDefault();
      if (window.document.querySelector(".dialog-overlay")) return;
      if (zoomInKey) void zoomIn({ duration: 120 });
      else if (zoomOutKey) void zoomOut({ duration: 120 });
      else void zoomTo(1, { duration: 120 });
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [zoomIn, zoomOut, zoomTo]);

  const canvasMenuBottom = statusBarTop();

  return (
    <div className="canvas-shell" onDoubleClick={handleCanvasDoubleClick}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        defaultViewport={viewport}
        minZoom={MIN_ZOOM}
        maxZoom={MAX_ZOOM}
        onNodesChange={onNodesChange}
        onConnect={onConnect}
        onEdgeClick={onEdgeClick}
        onEdgeDoubleClick={onEdgeDoubleClick}
        onNodeClick={onNodeClick}
        onNodeDoubleClick={(_event, node) => {
          setConnectionPopup(null);
          openInspector(node.id);
        }}
        onNodeDragStart={onNodeDragStart}
        onNodeDrag={onNodeDrag}
        onNodeDragStop={onNodeDragStop}
        onMoveStart={() => {
          setCanvasMenu(null);
          setConnectionPopup(null);
        }}
        onMoveEnd={(_event, nextViewport) => setViewport(nextViewport)}
        onPaneContextMenu={(event) => event.preventDefault()}
        onNodeContextMenu={(event) => event.preventDefault()}
        onEdgeContextMenu={(event) => event.preventDefault()}
        onPaneClick={() => {
          clearSelection();
          closeInspector();
          setCanvasMenu(null);
          setConnectionPopup(null);
        }}
        connectionMode={ConnectionMode.Loose}
        panOnDrag={[0, 1, 2]}
        panOnScroll
        zoomOnScroll
        zoomActivationKeyCode={["Meta", "Control"]}
        selectionKeyCode={["Meta", "Control"]}
        multiSelectionKeyCode={null}
        deleteKeyCode={null}
        connectOnClick={false}
        connectionRadius={32}
        zoomOnDoubleClick={false}
        isValidConnection={isValidConnection}
        connectionLineComponent={EerConnectionLine}
        elevateNodesOnSelect={false}
        fitView={false}
        defaultEdgeOptions={{ type: "eer" }}
      >
        <div className="canvas-texture" aria-hidden="true" />
        <Background
          variant={BackgroundVariant.Dots}
          gap={22}
          size={1.4}
          color="var(--erd-grid)"
          bgColor={document.meta.theme.canvas}
        />
        <Controls showInteractive={false}>
          <ControlButton
            className="zoom-reset-button"
            title="Reset zoom to 100%"
            aria-label="Reset zoom to 100%"
            onClick={() => void zoomTo(1)}
          >
            1:1
          </ControlButton>
        </Controls>
        <MiniMap
          className="eer-minimap"
          pannable
          zoomable
          nodeColor="var(--ui-minimap-node)"
          nodeStrokeColor="transparent"
          nodeStrokeWidth={0}
          nodeBorderRadius={appTheme.uiMinimapNodeRadius}
          bgColor="var(--ui-minimap-background)"
          maskColor="var(--ui-minimap-mask)"
          maskStrokeColor="var(--ui-minimap-viewport)"
          maskStrokeWidth={appTheme.uiMinimapViewportWidth}
        />
      </ReactFlow>
      {connectionPopup && (
        <ConnectionPopup
          connectionId={connectionPopup.connectionId}
          x={connectionPopup.x}
          y={connectionPopup.y}
          onClose={() => setConnectionPopup(null)}
        />
      )}
      {document.nodes.length === 0 && <EmptyState />}
      {canvasMenu && (
        <div
          className="canvas-context-menu"
          role="menu"
          aria-label="Add diagram element"
          style={{
            left: Math.max(8, Math.min(canvasMenu.x, window.innerWidth - 208)),
            top: Math.max(8, Math.min(canvasMenu.y, canvasMenuBottom - 178)),
          }}
        >
          <span className="canvas-context-title">Add to diagram</span>
          <button
            type="button"
            className="canvas-context-item"
            role="menuitem"
            onClick={() => addAtMenu("entity")}
          >
            <Box size={15} /> New Entity
          </button>
          <button
            type="button"
            className="canvas-context-item"
            role="menuitem"
            onClick={() => addAtMenu("relationship")}
          >
            <Diamond size={15} /> New Relationship
          </button>
          <button
            type="button"
            className="canvas-context-item"
            role="menuitem"
            onClick={() => addAtMenu("label")}
          >
            <Type size={15} /> New Label
          </button>
        </div>
      )}
      <Inspector />
    </div>
  );
}
