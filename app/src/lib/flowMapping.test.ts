import { describe, expect, it } from "vitest";
import { createEmptyDocument } from "../domain/document";
import type { AttributeNode, EntityNode, RelationshipNode } from "../domain/types";
import {
  NODE_SIZE,
  buildFlowEdges,
  buildFlowNodes,
  type FlowNodeCache,
} from "./flowMapping";

const weakEntity: EntityNode = {
  id: "entity-weak",
  kind: "entity",
  name: "Weak",
  entityKind: "weak",
  x: 0,
  y: 0,
};

const attribute: AttributeNode = {
  id: "attribute-key",
  kind: "attribute",
  name: "partialKey",
  parentId: weakEntity.id,
  flags: {
    unique: true,
    multivalued: false,
    optional: false,
    composite: false,
    derived: false,
  },
  x: 0,
  y: 0,
};

describe("flow mapping", () => {
  it("uses 1.05x for entities and 1.20x for the other EER shapes", () => {
    expect(NODE_SIZE.entity).toEqual({ width: 105, height: 52.5 });
    expect(NODE_SIZE.relationship).toEqual({ width: 144, height: 84 });
    expect(NODE_SIZE.attribute).toEqual({ width: 120, height: 64.8 });
    expect(NODE_SIZE.extension).toEqual({ width: 48, height: 48 });
    expect(NODE_SIZE.label).toEqual({ width: 150, height: 40 });
  });

  it("marks a unique attribute under a weak entity as a partial key", () => {
    const document = createEmptyDocument();
    document.nodes.push(weakEntity, attribute);

    const [entityNode, attributeNode] = buildFlowNodes(document, []);
    expect(entityNode.data.parentWeak).toBe(false);
    expect(attributeNode.data.parentWeak).toBe(true);
  });

  it("invalidates the node cache when the parent entity kind changes", () => {
    const document = createEmptyDocument();
    document.nodes.push(weakEntity, attribute);
    const cache: FlowNodeCache = new Map();

    buildFlowNodes(document, [], cache);
    const nextDocument = {
      ...document,
      nodes: [{ ...weakEntity, entityKind: "regular" } as EntityNode, attribute],
    };
    const [, attributeNode] = buildFlowNodes(nextDocument, [], cache);
    expect(attributeNode.data.parentWeak).toBe(false);
  });

  it("only draws relationship connections that target entities", () => {
    const relationship: RelationshipNode = {
      id: "relationship-1",
      kind: "relationship",
      name: "Has",
      weak: false,
      x: 0,
      y: 0,
    };
    const entity: EntityNode = {
      id: "entity-1",
      kind: "entity",
      name: "Entity",
      entityKind: "regular",
      x: 0,
      y: 0,
    };
    const document = createEmptyDocument();
    document.nodes.push(relationship, entity);
    document.connections.push({
      id: "connection-1",
      relationshipId: relationship.id,
      entityId: entity.id,
      min: "",
      max: "",
      role: "",
      exactMin: "",
      exactMax: "",
    });

    expect(buildFlowEdges(document)).toHaveLength(1);
    document.connections[0].entityId = relationship.id;
    expect(buildFlowEdges(document)).toHaveLength(0);
  });
});
