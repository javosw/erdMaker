import type {
  AttributeFlags,
  AttributeNode,
  Connection,
  DiagramDocument,
  DiagramNode,
  EntityNode,
  ExtensionNode,
  LabelNode,
  RelationshipNode,
} from "./types";
import { DEFAULT_DIAGRAM_THEME_ID, getDiagramTheme } from "./theme";

export const ATTRIBUTE_DEFAULT_FLAGS: AttributeFlags = {
  unique: false,
  multivalued: false,
  optional: false,
  composite: false,
  derived: false,
};

export function createEmptyDocument(title = "Untitled diagram"): DiagramDocument {
  return {
    version: 1,
    meta: {
      title,
      description: "",
      theme: getDiagramTheme(DEFAULT_DIAGRAM_THEME_ID),
    },
    nodes: [],
    connections: [],
  };
}

export function createSampleDocument(): DiagramDocument {
  const document = createEmptyDocument("Library example");
  document.meta.description =
    "A small EER example showing weak entities, a relationship and attributes.";

  const author: EntityNode = {
    id: "entity-1",
    kind: "entity",
    name: "Author",
    entityKind: "regular",
    x: 120,
    y: 120,
  };
  const book: EntityNode = {
    id: "entity-2",
    kind: "entity",
    name: "Book",
    entityKind: "weak",
    x: 620,
    y: 120,
  };
  const writes: RelationshipNode = {
    id: "relationship-1",
    kind: "relationship",
    name: "Writes",
    weak: false,
    x: 370,
    y: 140,
  };
  const authorId: AttributeNode = {
    id: "attribute-1",
    kind: "attribute",
    name: "authorId",
    parentId: author.id,
    flags: { ...ATTRIBUTE_DEFAULT_FLAGS, unique: true },
    x: 110,
    y: 30,
  };
  const bookId: AttributeNode = {
    id: "attribute-2",
    kind: "attribute",
    name: "bookId",
    parentId: book.id,
    flags: { ...ATTRIBUTE_DEFAULT_FLAGS, unique: true },
    x: 610,
    y: 30,
  };
  const connection: Connection = {
    id: "connection-1",
    relationshipId: writes.id,
    entityId: author.id,
    min: "one",
    max: "many",
    role: "author",
    exactMin: "",
    exactMax: "",
  };
  const connection2: Connection = {
    id: "connection-2",
    relationshipId: writes.id,
    entityId: book.id,
    min: "zero",
    max: "one",
    role: "",
    exactMin: "",
    exactMax: "",
  };

  document.nodes = [author, book, writes, authorId, bookId];
  document.connections = [connection, connection2];
  return document;
}

export function nextNodeId(prefix: string, nodes: DiagramNode[]): string {
  const used = new Set(nodes.map((node) => node.id));
  let index = 1;
  while (used.has(`${prefix}-${index}`)) index += 1;
  return `${prefix}-${index}`;
}

export function nextConnectionId(connections: Connection[]): string {
  const used = new Set(connections.map((connection) => connection.id));
  let index = 1;
  while (used.has(`connection-${index}`)) index += 1;
  return `connection-${index}`;
}

export function getNode(document: DiagramDocument, id: string | null): DiagramNode | undefined {
  if (!id) return undefined;
  return document.nodes.find((node) => node.id === id);
}

export function getEntity(document: DiagramDocument, id: string): EntityNode | undefined {
  const node = getNode(document, id);
  return node?.kind === "entity" ? node : undefined;
}

export function getRelationship(
  document: DiagramDocument,
  id: string,
): RelationshipNode | undefined {
  const node = getNode(document, id);
  return node?.kind === "relationship" ? node : undefined;
}

export function getAttribute(document: DiagramDocument, id: string): AttributeNode | undefined {
  const node = getNode(document, id);
  return node?.kind === "attribute" ? node : undefined;
}

export function getExtension(document: DiagramDocument, id: string): ExtensionNode | undefined {
  const node = getNode(document, id);
  return node?.kind === "extension" ? node : undefined;
}

export function getLabel(document: DiagramDocument, id: string): LabelNode | undefined {
  const node = getNode(document, id);
  return node?.kind === "label" ? node : undefined;
}

export function isNodeKind<K extends DiagramNode["kind"]>(
  node: DiagramNode | undefined,
  kind: K,
): node is Extract<DiagramNode, { kind: K }> {
  return node?.kind === kind;
}

export function descendantAttributeIds(nodes: DiagramNode[], rootId: string): string[] {
  const result: string[] = [];
  const seen = new Set<string>([rootId]);
  const stack = [rootId];
  while (stack.length) {
    const current = stack.pop();
    if (!current) continue;
    for (const node of nodes) {
      if (node.kind === "attribute" && node.parentId === current && !seen.has(node.id)) {
        seen.add(node.id);
        result.push(node.id);
        stack.push(node.id);
      }
    }
  }
  return result;
}

/**
 * Cascades a deletion through the graph:
 * - attributes and their descendants
 * - extensions owned by deleted nodes
 * - connections touching deleted entities or relationships
 * - references from surviving extensions
 */
export function deleteNodes(draft: DiagramDocument, ids: Iterable<string>): void {
  const removed = new Set(ids);
  if (removed.size === 0) return;

  // Expand through attribute ownership.
  let changed = true;
  while (changed) {
    changed = false;
    for (const node of draft.nodes) {
      if (node.kind === "attribute" && node.parentId && removed.has(node.parentId)) {
        if (!removed.has(node.id)) {
          removed.add(node.id);
          changed = true;
        }
      }
    }
  }

  // Extensions are owned by their parent.
  for (const node of draft.nodes) {
    if (node.kind === "extension" && node.parentId && removed.has(node.parentId)) {
      removed.add(node.id);
    }
  }

  draft.nodes = draft.nodes.filter((node) => !removed.has(node.id));
  draft.connections = draft.connections.filter(
    (connection) =>
      !removed.has(connection.relationshipId) && !removed.has(connection.entityId),
  );

  // Remove dangling references from extensions that survived.
  for (const node of draft.nodes) {
    if (node.kind === "extension") {
      node.childIds = node.childIds.filter((childId) => !removed.has(childId));
    }
  }

  // Remove connections that reference nodes that no longer exist.
  const existing = new Set(draft.nodes.map((node) => node.id));
  draft.connections = draft.connections.filter(
    (connection) =>
      existing.has(connection.relationshipId) && existing.has(connection.entityId),
  );
}

export function addNodeToDocument(draft: DiagramDocument, node: DiagramNode): void {
  draft.nodes.push(node);
}

export function addConnectionToDocument(
  draft: DiagramDocument,
  relationshipId: string,
  entityId: string,
): Connection {
  const existing = draft.connections.find(
    (connection) =>
      connection.relationshipId === relationshipId && connection.entityId === entityId,
  );
  if (existing) return existing;

  const connection: Connection = {
    id: nextConnectionId(draft.connections),
    relationshipId,
    entityId,
    min: "",
    max: "",
    role: "",
    exactMin: "",
    exactMax: "",
  };
  draft.connections.push(connection);
  return connection;
}

export function removeConnectionFromDocument(draft: DiagramDocument, connectionId: string): void {
  draft.connections = draft.connections.filter((connection) => connection.id !== connectionId);
}

export function removeExtensionChildFromDocument(
  draft: DiagramDocument,
  extensionId: string,
  entityId: string,
): void {
  const extension = getNode(draft, extensionId);
  if (extension?.kind === "extension") {
    extension.childIds = extension.childIds.filter((childId) => childId !== entityId);
  }
}

export function updateConnectionInDocument(
  draft: DiagramDocument,
  connectionId: string,
  patch: Partial<Omit<Connection, "id" | "relationshipId" | "entityId">>,
): void {
  const connection = draft.connections.find((item) => item.id === connectionId);
  if (connection) Object.assign(connection, patch);
}

export function clampLabelSize(label: LabelNode): void {
  label.width = Math.max(80, Math.min(600, label.width));
  label.height = Math.max(36, Math.min(400, label.height));
}
