import type { DiagramDocument } from "./types";

export function getDirectNeighborIds(document: DiagramDocument, nodeId: string): string[] {
  const neighbors = new Set<string>();
  const add = (id: string | null | undefined) => {
    if (id && id !== nodeId) neighbors.add(id);
  };

  for (const connection of document.connections) {
    if (connection.relationshipId === nodeId) add(connection.entityId);
    if (connection.entityId === nodeId) add(connection.relationshipId);
  }

  for (const node of document.nodes) {
    if (node.kind === "attribute" && node.parentId) {
      if (node.parentId === nodeId) add(node.id);
      if (node.id === nodeId) add(node.parentId);
    }
    if (node.kind === "extension") {
      if (node.parentId === nodeId) add(node.id);
      if (node.id === nodeId) add(node.parentId);
      for (const childId of node.childIds) {
        if (childId === nodeId) add(node.id);
        if (node.id === nodeId) add(childId);
      }
    }
  }

  return [...neighbors];
}

export function expandWithNeighbors(document: DiagramDocument, ids: Iterable<string>): string[] {
  const result = new Set(ids);
  for (const id of ids) {
    for (const neighbor of getDirectNeighborIds(document, id)) {
      result.add(neighbor);
    }
  }
  return [...result];
}
