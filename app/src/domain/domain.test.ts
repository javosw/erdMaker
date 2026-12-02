import { describe, expect, it } from "vitest";
import { produce } from "immer";
import {
  createEmptyDocument,
  createSampleDocument,
  deleteNodes,
  descendantAttributeIds,
  nextNodeId,
} from "./document";
import { parseDiagramYaml, serializeDiagramYaml } from "./schema";
import { getCoherentDragIds, getDirectNeighborIds } from "./neighbors";
import { canConnectNodes } from "./connections";
import type {
  AttributeNode,
  DiagramDocument,
  EntityNode,
  ExtensionNode,
  RelationshipNode,
} from "./types";
import { ATTRIBUTE_DEFAULT_FLAGS } from "./document";

describe("YAML document codec", () => {
  it("round-trips the sample diagram without loss", () => {
    const original = createSampleDocument();
    const yaml = serializeDiagramYaml(original);
    const parsed = parseDiagramYaml(yaml);

    expect(parsed).toEqual(original);
    expect(serializeDiagramYaml(parsed)).toBe(yaml);
  });

  it("round-trips an empty document", () => {
    const original = createEmptyDocument("Empty");
    const parsed = parseDiagramYaml(serializeDiagramYaml(original));
    expect(parsed).toEqual(original);
  });

  it("keeps ids, positions, flags, extension children and connections", () => {
    const document: DiagramDocument = createEmptyDocument("Round trip");
    const entity: EntityNode = {
      id: "entity-a",
      kind: "entity",
      name: "Person",
      entityKind: "weak",
      x: -120,
      y: 42,
    };
    const attribute: AttributeNode = {
      id: "attribute-a",
      kind: "attribute",
      name: "birth",
      parentId: entity.id,
      flags: { ...ATTRIBUTE_DEFAULT_FLAGS, derived: true, optional: true },
      x: 10.5,
      y: -30.25,
    };
    const extension: ExtensionNode = {
      id: "extension-a",
      kind: "extension",
      parentId: entity.id,
      extensionKind: "union",
      participation: "total",
      cardinality: "overlap",
      childIds: ["entity-b"],
      x: 80,
      y: 90,
    };
    document.nodes.push(entity, attribute, extension, {
      id: "entity-b",
      kind: "entity",
      name: "Employee",
      entityKind: "associative",
      x: 200,
      y: 100,
    });
    document.nodes.push({
      id: "relationship-a",
      kind: "relationship",
      name: "Has",
      weak: false,
      x: 100,
      y: 100,
    });
    document.connections.push({
      id: "connection-a",
      relationshipId: "relationship-a",
      entityId: "entity-a",
      min: "zero",
      max: "many",
      role: "owner",
      exactMin: "2",
      exactMax: "5",
    });

    const parsed = parseDiagramYaml(serializeDiagramYaml(document));
    expect(parsed).toEqual(document);
  });

  it("round-trips label wrapping", () => {
    const document = createEmptyDocument("Labels");
    document.nodes.push({
      id: "label-a",
      kind: "label",
      text: "A long label",
      width: 240,
      height: 120,
      wrapText: false,
      x: 10,
      y: 20,
    });

    const parsed = parseDiagramYaml(serializeDiagramYaml(document));
    expect(parsed.nodes[0]).toMatchObject({ kind: "label", wrapText: false });
  });

  it("defaults older labels to wrapping", () => {
    const parsed = parseDiagramYaml(`
version: 1
meta:
  title: Older label
nodes:
  - id: label-a
    kind: label
    text: Legacy
    width: 160
    height: 60
    x: 0
    y: 0
connections: []
`);
    expect(parsed.nodes[0]).toMatchObject({ kind: "label", wrapText: true });
  });

  it("preserves manual connection sides", () => {
    const document = createSampleDocument();
    document.connections[0].sourceSide = "n";
    document.connections[0].targetSide = "s";
    const parsed = parseDiagramYaml(serializeDiagramYaml(document));
    expect(parsed.connections[0].sourceSide).toBe("n");
    expect(parsed.connections[0].targetSide).toBe("s");
  });

  it("rejects dangling references", () => {
    const document = createEmptyDocument();
    document.connections.push({
      id: "connection-a",
      relationshipId: "missing",
      entityId: "also-missing",
      min: "",
      max: "",
      role: "",
      exactMin: "",
      exactMax: "",
    });

    const yaml = serializeDiagramYaml(document);
    expect(() => parseDiagramYaml(yaml)).toThrow(/missing relationship/);
  });

  it("rejects duplicate connection ids and relationship/entity pairs", () => {
    const document = createSampleDocument();
    document.connections.push({
      ...document.connections[0],
      entityId: "entity-2",
    });
    expect(() => parseDiagramYaml(serializeDiagramYaml(document))).toThrow(
      /Duplicate connection id/,
    );

    const pairDocument = createSampleDocument();
    pairDocument.connections.push({
      ...pairDocument.connections[0],
      id: "connection-3",
    });
    expect(() => parseDiagramYaml(serializeDiagramYaml(pairDocument))).toThrow(
      /Duplicate connection from relationship/,
    );
  });

  it("rejects duplicate and parent extension children", () => {
    const document = createSampleDocument();
    document.nodes.push({
      id: "extension-1",
      kind: "extension",
      parentId: "entity-1",
      extensionKind: "specialize",
      participation: "partial",
      cardinality: "disjoint",
      childIds: ["entity-2", "entity-2"],
      x: 0,
      y: 0,
    });
    expect(() => parseDiagramYaml(serializeDiagramYaml(document))).toThrow(
      /lists child "entity-2" more than once/,
    );

    const parentDocument = createSampleDocument();
    parentDocument.nodes.push({
      id: "extension-1",
      kind: "extension",
      parentId: "entity-1",
      extensionKind: "specialize",
      participation: "partial",
      cardinality: "disjoint",
      childIds: ["entity-1"],
      x: 0,
      y: 0,
    });
    expect(() => parseDiagramYaml(serializeDiagramYaml(parentDocument))).toThrow(
      /cannot use its parent/,
    );
  });

  it("rejects cyclic attribute parent chains", () => {
    const document = createEmptyDocument("Cycle");
    document.nodes.push(
      {
        id: "attribute-a",
        kind: "attribute",
        name: "A",
        parentId: "attribute-b",
        flags: { ...ATTRIBUTE_DEFAULT_FLAGS, composite: true },
        x: 0,
        y: 0,
      },
      {
        id: "attribute-b",
        kind: "attribute",
        name: "B",
        parentId: "attribute-a",
        flags: { ...ATTRIBUTE_DEFAULT_FLAGS, composite: true },
        x: 0,
        y: 0,
      },
    );
    expect(() => parseDiagramYaml(serializeDiagramYaml(document))).toThrow(
      /cyclic parent chain/,
    );
  });
});

describe("document operations", () => {
  it("generates the next free node id", () => {
    const document = createEmptyDocument();
    document.nodes.push({
      id: "entity-1",
      kind: "entity",
      name: "A",
      entityKind: "regular",
      x: 0,
      y: 0,
    });
    expect(nextNodeId("entity", document.nodes)).toBe("entity-2");
  });

  it("does not loop forever on a cyclic attribute parent chain", () => {
    const document = createEmptyDocument();
    document.nodes.push(
      {
        id: "attribute-a",
        kind: "attribute",
        name: "A",
        parentId: "attribute-b",
        flags: { ...ATTRIBUTE_DEFAULT_FLAGS, composite: true },
        x: 0,
        y: 0,
      },
      {
        id: "attribute-b",
        kind: "attribute",
        name: "B",
        parentId: "attribute-a",
        flags: { ...ATTRIBUTE_DEFAULT_FLAGS, composite: true },
        x: 0,
        y: 0,
      },
    );
    expect(descendantAttributeIds(document.nodes, "attribute-a")).toEqual([
      "attribute-b",
    ]);
  });

  it("cascades attribute and extension deletion", () => {
    const document = createSampleDocument();
    const composite: AttributeNode = {
      id: "attribute-composite",
      kind: "attribute",
      name: "address",
      parentId: "entity-1",
      flags: { ...ATTRIBUTE_DEFAULT_FLAGS, composite: true },
      x: 0,
      y: 0,
    };
    const child: AttributeNode = {
      id: "attribute-child",
      kind: "attribute",
      name: "street",
      parentId: composite.id,
      flags: { ...ATTRIBUTE_DEFAULT_FLAGS },
      x: 10,
      y: 10,
    };
    document.nodes.push(composite, child);
    document.nodes.push({
      id: "extension-1",
      kind: "extension",
      parentId: "entity-1",
      extensionKind: "specialize",
      participation: "partial",
      cardinality: "disjoint",
      childIds: ["entity-2"],
      x: 0,
      y: 0,
    });

    const next = produce(document, (draft) => deleteNodes(draft, ["entity-1"]));
    expect(next.nodes.some((node) => node.id === "attribute-1")).toBe(false);
    expect(next.nodes.some((node) => node.id === "attribute-composite")).toBe(false);
    expect(next.nodes.some((node) => node.id === "attribute-child")).toBe(false);
    expect(next.nodes.some((node) => node.id === "extension-1")).toBe(false);
    expect(next.connections.every((connection) => connection.entityId !== "entity-1")).toBe(true);
  });

  it("computes direct neighbors across all semantic edges", () => {
    const document = createEmptyDocument();
    document.nodes.push(
      {
        id: "entity-1",
        kind: "entity",
        name: "A",
        entityKind: "regular",
        x: 0,
        y: 0,
      },
      {
        id: "entity-2",
        kind: "entity",
        name: "B",
        entityKind: "regular",
        x: 100,
        y: 0,
      },
      {
        id: "relationship-1",
        kind: "relationship",
        name: "R",
        weak: false,
        x: 50,
        y: 0,
      },
      {
        id: "attribute-1",
        kind: "attribute",
        name: "a",
        parentId: "entity-2",
        flags: { ...ATTRIBUTE_DEFAULT_FLAGS },
        x: 100,
        y: -50,
      },
    );
    document.connections.push({
      id: "connection-1",
      relationshipId: "relationship-1",
      entityId: "entity-1",
      min: "",
      max: "",
      role: "",
      exactMin: "",
      exactMax: "",
    });

    expect(getDirectNeighborIds(document, "relationship-1")).toEqual(
      expect.arrayContaining(["entity-1"]),
    );
    expect(getDirectNeighborIds(document, "entity-2")).toEqual(
      expect.arrayContaining(["attribute-1"]),
    );
  });
});


describe("halo connections and coherent dragging", () => {
  const entity = (id: string): EntityNode => ({
    id,
    kind: "entity",
    name: id,
    entityKind: "regular",
    x: 0,
    y: 0,
  });
  const relationship = (id: string): RelationshipNode => ({
    id,
    kind: "relationship",
    name: id,
    weak: false,
    x: 100,
    y: 0,
  });
  const attribute = (id: string, parentId: string): AttributeNode => ({
    id,
    kind: "attribute",
    name: id,
    parentId,
    flags: { ...ATTRIBUTE_DEFAULT_FLAGS },
    x: 0,
    y: 100,
  });

  it("only the extension child relation is valid", () => {
    const extension: ExtensionNode = {
      id: "extension-1",
      kind: "extension",
      parentId: "entity-1",
      extensionKind: "specialize",
      participation: "partial",
      cardinality: "disjoint",
      childIds: ["entity-2"],
      x: 0,
      y: 0,
    };
    const parent = entity("entity-1");
    const child = entity("entity-2");
    const other = entity("entity-3");
    const rel = relationship("relationship-1");

    expect(canConnectNodes(parent, rel)).toBe(true);
    expect(canConnectNodes(rel, parent)).toBe(true);
    expect(canConnectNodes(parent, child)).toBe(false);
    expect(canConnectNodes(extension, other)).toBe(true);
    expect(canConnectNodes(other, extension)).toBe(true);
    expect(canConnectNodes(extension, parent)).toBe(false);
    expect(canConnectNodes(extension, child)).toBe(false);
    expect(canConnectNodes(extension, rel)).toBe(false);
  });

  it("moves only the attribute cluster of an entity or relationship", () => {
    const document = createEmptyDocument("Coherent drag");
    document.nodes.push(
      entity("entity-1"),
      entity("entity-2"),
      relationship("relationship-1"),
      attribute("attribute-1", "entity-1"),
      attribute("attribute-2", "attribute-1"),
      attribute("attribute-3", "relationship-1"),
      {
        id: "extension-1",
        kind: "extension",
        parentId: "entity-1",
        extensionKind: "specialize",
        participation: "partial",
        cardinality: "disjoint",
        childIds: ["entity-2"],
        x: 0,
        y: 0,
      },
    );

    expect(getCoherentDragIds(document, "entity-1").sort()).toEqual([
      "attribute-1",
      "attribute-2",
      "entity-1",
    ]);
    expect(getCoherentDragIds(document, "relationship-1").sort()).toEqual([
      "attribute-3",
      "relationship-1",
    ]);
    expect(getCoherentDragIds(document, "attribute-1").sort()).toEqual([
      "attribute-1",
      "attribute-2",
    ]);
    expect(getCoherentDragIds(document, "extension-1")).toEqual(["extension-1"]);
  });
});
