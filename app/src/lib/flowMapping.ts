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

export type Direction = "e" | "se" | "s" | "sw" | "w" | "nw" | "n" | "ne";

export const NODE_SIZE: Record<DiagramNode["kind"], { width: number; height: number }> = {
  entity: { width: 150, height: 76 },
  relationship: { width: 150, height: 86 },
  attribute: { width: 136, height: 72 },
  extension: { width: 56, height: 56 },
  label: { width: 160, height: 60 },
};

export interface EerFlowNodeData extends Record<string, unknown> {
  node: DiagramNode;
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
}

export type EerFlowEdge = Edge<EerEdgeData>;

export function nodeSize(node: DiagramNode): { width: number; height: number } {
  if (node.kind === "label") {
    return { width: node.width, height: node.height };
  }
  return NODE_SIZE[node.kind];
}

export function nodeCenter(node: DiagramNode): { x: number; y: number } {
  const size = nodeSize(node);
  return { x: node.x + size.width / 2, y: node.y + size.height / 2 };
}

export function directionBetween(source: DiagramNode, target: DiagramNode): Direction {
  const a = nodeCenter(source);
  const b = nodeCenter(target);
  const angle = Math.atan2(b.y - a.y, b.x - a.x);
  const directions: Direction[] = ["e", "se", "s", "sw", "w", "nw", "n", "ne"];
  const index = (Math.round(angle / (Math.PI / 4)) + 8) % 8;
  return directions[index];
}

export function oppositeDirection(direction: Direction): Direction {
  const opposites: Record<Direction, Direction> = {
    e: "w",
    se: "nw",
    s: "n",
    sw: "ne",
    w: "e",
    nw: "se",
    n: "s",
    ne: "sw",
  };
  return opposites[direction];
}

export function entityTargetHandle(direction: Direction): string {
  return `t-${direction}`;
}

export function relationshipSourceHandle(direction: Direction): string {
  return `s-${direction}`;
}

export function extensionSourceHandle(direction: Direction): string {
  return `ext-${direction}`;
}

export function attributeTargetHandle(direction: Direction): string {
  return `t-${direction}`;
}

export function buildFlowNodes(
  document: DiagramDocument,
  selectedIds: string[],
): EerFlowNode[] {
  const selected = new Set(selectedIds);
  return document.nodes.map((node) => {
    const size = nodeSize(node);
    return {
      id: node.id,
      type: node.kind,
      position: { x: node.x, y: node.y },
      data: { node },
      selected: selected.has(node.id),
      draggable: true,
      selectable: true,
      width: size.width,
      height: size.height,
      className: `eer-flow-node eer-flow-node-${node.kind}`,
    };
  });
}

export function buildFlowEdges(
  document: DiagramDocument,
  selectedIds: string[] = [],
): EerFlowEdge[] {
  const selected = new Set(selectedIds);
  const edges: EerFlowEdge[] = [];

  const edgeClass = (sourceId: string, targetId: string) =>
    selected.has(sourceId) && selected.has(targetId) ? "export-selected" : undefined;

  for (const connection of document.connections) {
    const relationship = getNode(document, connection.relationshipId);
    const entity = getNode(document, connection.entityId);
    if (
      relationship?.kind !== "relationship" ||
      (entity?.kind !== "entity" && entity?.kind !== "relationship")
    ) {
      continue;
    }
    const direction = directionBetween(relationship, entity);
    const targetDirection = oppositeDirection(direction);
    edges.push({
      id: `relationship-${connection.id}`,
      type: "eer",
      source: relationship.id,
      target: entity.id,
      sourceHandle: relationshipSourceHandle(direction),
      targetHandle:
        entity.kind === "entity"
          ? entityTargetHandle(targetDirection)
          : "rel-in",
      data: {
        kind: "relationship",
        connection,
        label: connectionLabel(connection),
      },
      selectable: false,
      focusable: false,
      className: edgeClass(relationship.id, entity.id),
    });
  }

  for (const node of document.nodes) {
    if (node.kind === "attribute" && node.parentId) {
      const parent = getNode(document, node.parentId);
      if (!parent) continue;
      const direction = directionBetween(node, parent);
      const targetDirection = oppositeDirection(direction);
      edges.push({
        id: `attribute-${node.id}`,
        type: "eer",
        source: node.id,
        target: parent.id,
        sourceHandle: "attr-out",
        targetHandle:
          parent.kind === "relationship"
            ? "rel-in"
            : parent.kind === "attribute"
              ? attributeTargetHandle(targetDirection)
              : entityTargetHandle(targetDirection),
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
      const parent = getNode(document, node.parentId);
      if (parent) {
        const direction = directionBetween(node, parent);
        const targetDirection = oppositeDirection(direction);
        edges.push({
          id: `extension-parent-${node.id}`,
          type: "eer",
          source: node.id,
          target: parent.id,
          sourceHandle: extensionSourceHandle(direction),
          targetHandle:
            parent.kind === "entity"
              ? entityTargetHandle(targetDirection)
              : parent.kind === "relationship"
                ? "rel-in"
                : attributeTargetHandle(targetDirection),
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
      const child = getNode(document, childId);
      if (child?.kind !== "entity") continue;
      const direction = directionBetween(node, child);
      const targetDirection = oppositeDirection(direction);
      edges.push({
        id: `extension-child-${node.id}-${childId}`,
        type: "eer",
        source: node.id,
        target: child.id,
        sourceHandle: extensionSourceHandle(direction),
        targetHandle: entityTargetHandle(targetDirection),
        data: {
          kind: "extension-child",
          participation: node.participation,
          extensionKind: node.extensionKind,
        },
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
