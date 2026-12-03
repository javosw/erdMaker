import type { Edge, Node } from "@xyflow/react";
import type {
  AttributeNode,
  Connection,
  DiagramDocument,
  DiagramNode,
  EntityNode,
  ExtensionKind,
  ExtensionNode,
  LabelNode,
  Participation,
  RelationshipNode,
} from "../domain/types";
import { getNode } from "../domain/document";
import { connectionLabel } from "../domain/schema";
import { extensionChildSelectionId } from "../domain/edgeSelection";

export const NODE_SIZE: Record<DiagramNode["kind"], { width: number; height: number }> = {
  entity: { width: 105, height: 52.5 },
  relationship: { width: 144, height: 84 },
  attribute: { width: 120, height: 64.8 },
  extension: { width: 48, height: 48 },
  label: { width: 150, height: 40 },
};

export interface EerFlowNodeData extends Record<string, unknown> {
  node: DiagramNode;
  /** True when an attribute is a direct child of a weak entity (partial key). */
  parentWeak?: boolean;
}

export type EerFlowNode = Node<EerFlowNodeData>;

export type EerEdgeKind = "relationship" | "attribute" | "extension-parent" | "extension-child";

export interface EerEdgeData extends Record<string, unknown> {
  kind: EerEdgeKind;
  connection?: Connection;
  label?: string;
  dashed?: boolean;
  participation?: Participation;
  extensionKind?: ExtensionKind;
  hideHalo?: boolean;
}

export type EerFlowEdge = Edge<EerEdgeData>;

export function nodeSize(node: DiagramNode): { width: number; height: number } {
  if (node.kind === "label") {
    return { width: node.width, height: node.height };
  }
  return NODE_SIZE[node.kind];
}

export interface FlowNodeCacheEntry {
  node: DiagramNode;
  selected: boolean;
  exportSelected: boolean;
  parentWeak: boolean;
  flowNode: EerFlowNode;
}

export type FlowNodeCache = Map<string, FlowNodeCacheEntry>;

export function buildFlowNodes(
  document: DiagramDocument,
  selectedIds: string[],
  cache?: FlowNodeCache,
  exportSelectionIds?: ReadonlySet<string>,
): EerFlowNode[] {
  const selected = new Set(selectedIds);
  const seen = new Set<string>();
  const nodesById = new Map(document.nodes.map((node) => [node.id, node]));
  // A selection export renders only its snapshot. CSS visibility cannot be
  // trusted here because html-to-image does not preserve all descendant styles.
  const sourceNodes = exportSelectionIds
    ? document.nodes.filter((node) => exportSelectionIds.has(node.id))
    : document.nodes;
  const flowNodes = sourceNodes.map((node) => {
    seen.add(node.id);
    const isSelected = selected.has(node.id);
    const isExportSelected = exportSelectionIds?.has(node.id) ?? false;
    const parent =
      node.kind === "attribute" && node.parentId
        ? nodesById.get(node.parentId)
        : undefined;
    const parentWeak = parent?.kind === "entity" && parent.entityKind === "weak";
    const cached = cache?.get(node.id);
    if (
      cached &&
      cached.node === node &&
      cached.selected === isSelected &&
      cached.exportSelected === isExportSelected &&
      cached.parentWeak === parentWeak
    ) {
      return cached.flowNode;
    }

    const size = nodeSize(node);
    const flowNode: EerFlowNode = {
      id: node.id,
      type: node.kind,
      position: { x: node.x, y: node.y },
      data: { node, parentWeak },
      selected: isSelected,
      draggable: true,
      selectable: true,
      width: size.width,
      height: size.height,
      className: `eer-flow-node eer-flow-node-${node.kind}${
        isExportSelected ? " export-selected" : ""
      }`,
    };
    cache?.set(node.id, {
      node,
      selected: isSelected,
      exportSelected: isExportSelected,
      parentWeak,
      flowNode,
    });
    return flowNode;
  });

  if (cache) {
    for (const id of cache.keys()) {
      if (!seen.has(id)) cache.delete(id);
    }
  }

  return flowNodes;
}

export function buildFlowEdges(
  document: DiagramDocument,
  selectedIds: string[] = [],
  selectedConnectionId: string | null = null,
  hideHalos = false,
  exportSelectionIds?: ReadonlySet<string>,
): EerFlowEdge[] {
  const selected = new Set(selectedIds);
  const nodesById = new Map(document.nodes.map((node) => [node.id, node]));
  const edges: EerFlowEdge[] = [];

  const isExportSelected = (sourceId: string, targetId: string) =>
    !exportSelectionIds ||
    (exportSelectionIds.has(sourceId) && exportSelectionIds.has(targetId));
  const edgeClass = (sourceId: string, targetId: string) =>
    exportSelectionIds || (selected.has(sourceId) && selected.has(targetId))
      ? "export-selected"
      : undefined;

  for (const connection of document.connections) {
    const relationship = nodesById.get(connection.relationshipId);
    const entity = nodesById.get(connection.entityId);
    if (relationship?.kind !== "relationship" || entity?.kind !== "entity") {
      continue;
    }
    if (!isExportSelected(relationship.id, entity.id)) continue;
    edges.push({
      id: `relationship-${connection.id}`,
      type: "eer",
      source: relationship.id,
      target: entity.id,
      sourceHandle: "halo",
      targetHandle: "halo",
      data: {
        kind: "relationship",
        connection,
        label: connectionLabel(connection),
        hideHalo: hideHalos,
      },
      selected: connection.id === selectedConnectionId,
      selectable: true,
      focusable: false,
      className: edgeClass(relationship.id, entity.id),
    });
  }

  for (const node of document.nodes) {
    if (node.kind === "attribute" && node.parentId) {
      const parent = nodesById.get(node.parentId);
      if (!parent) continue;
      if (!isExportSelected(node.id, parent.id)) continue;
      edges.push({
        id: `attribute-${node.id}`,
        type: "eer",
        source: node.id,
        target: parent.id,
        sourceHandle: "halo",
        targetHandle: "halo",
        data: {
          kind: "attribute",
          dashed: node.flags.optional,
        },
        selectable: false,
        focusable: false,
        className: edgeClass(node.id, parent.id),
      });
    }
  }

  for (const node of document.nodes) {
    if (node.kind !== "extension") continue;
    if (node.parentId) {
      const parent = nodesById.get(node.parentId);
      if (parent && isExportSelected(node.id, parent.id)) {
        edges.push({
          id: `extension-parent-${node.id}`,
          type: "eer",
          source: node.id,
          target: parent.id,
          sourceHandle: "halo",
          targetHandle: "halo",
          data: {
            kind: "extension-parent",
            participation: node.participation,
            extensionKind: node.extensionKind,
          },
          selectable: false,
          focusable: false,
          className: edgeClass(node.id, parent.id),
        });
      }
    }
    for (const childId of node.childIds) {
      const child = nodesById.get(childId);
      if (child?.kind !== "entity") continue;
      if (!isExportSelected(node.id, child.id)) continue;
      const selectionId = extensionChildSelectionId(node.id, child.id);
      edges.push({
        id: `extension-child-${node.id}-${childId}`,
        type: "eer",
        source: node.id,
        target: child.id,
        sourceHandle: "halo",
        targetHandle: "halo",
        data: {
          kind: "extension-child",
          participation: node.participation,
          extensionKind: node.extensionKind,
          hideHalo: hideHalos,
        },
        selected: selectionId === selectedConnectionId,
        // The edge is selected only by its double-click popup. Keeping it out
        // of React Flow's click selection avoids replacing the path between
        // the two clicks and allows the native double-click to fire.
        selectable: false,
        focusable: false,
        className: edgeClass(node.id, child.id),
      });
    }
  }

  return edges;
}

export function getNodeById(document: DiagramDocument, id: string): DiagramNode | undefined {
  return getNode(document, id);
}

export type { EntityNode, RelationshipNode, AttributeNode, ExtensionNode, LabelNode };
