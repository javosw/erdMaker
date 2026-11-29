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


/**
 * Ctrl/Cmd+drag moves the semantic attribute cluster, not the whole EER
 * neighbourhood. Entities and relationships carry their attributes (including
 * nested composite attributes); attributes carry their descendants; extensions
 * and labels move alone.
 */
export function getCoherentDragIds(document: DiagramDocument, nodeId: string): string[] {
  const node = document.nodes.find((item) => item.id === nodeId);
  if (!node) return [];
  const result = new Set<string>([nodeId]);

  if (node.kind === "entity" || node.kind === "relationship" || node.kind === "attribute") {
    const stack = [nodeId];
    while (stack.length) {
      const current = stack.pop();
      if (!current) continue;
      for (const candidate of document.nodes) {
        if (
          candidate.kind === "attribute" &&
          candidate.parentId === current &&
          !result.has(candidate.id)
        ) {
          result.add(candidate.id);
          stack.push(candidate.id);
        }
      }
    }
  }

  return [...result];
}
