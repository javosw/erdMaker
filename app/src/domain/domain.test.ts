import { describe, expect, it } from "vitest";
import { produce } from "immer";
import {
  createEmptyDocument,
  createSampleDocument,
  deleteNodes,
  nextNodeId,
} from "./document";
import { parseDiagramYaml, serializeDiagramYaml } from "./schema";
import { getDirectNeighborIds } from "./neighbors";
import type { AttributeNode, DiagramDocument, EntityNode, ExtensionNode } from "./types";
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
