import { describe, expect, it } from "vitest";
import showcaseYaml from "../../../examples/full-syntax-showcase.erd.yaml?raw";
import { parseDiagramYaml } from "./schema";

describe("full syntax showcase", () => {
  const document = parseDiagramYaml(showcaseYaml);
  const nodes = document.nodes;
  const attributes = nodes.filter((node) => node.kind === "attribute");
  const extensions = nodes.filter((node) => node.kind === "extension");

  it("parses every node kind and connection", () => {
    expect(nodes.filter((node) => node.kind === "entity")).toHaveLength(19);
    expect(nodes.filter((node) => node.kind === "relationship")).toHaveLength(11);
    expect(attributes).toHaveLength(59);
    expect(extensions).toHaveLength(4);
    expect(nodes.filter((node) => node.kind === "label")).toHaveLength(4);
    expect(document.connections).toHaveLength(22);
  });

  it("covers every entity, relationship and attribute variant", () => {
    expect(new Set(nodes.filter((node) => node.kind === "entity").map((node) => node.entityKind))).toEqual(
      new Set(["regular", "weak", "associative"]),
    );
    expect(new Set(nodes.filter((node) => node.kind === "relationship").map((node) => node.weak))).toEqual(
      new Set([false, true]),
    );
    expect(
      new Set(
        attributes.map((node) => {
          if (!node.parentId) return "null";
          return nodes.find((candidate) => candidate.id === node.parentId)?.kind;
        }),
      ),
    ).toEqual(new Set(["entity", "relationship", "attribute", "null"]));
    expect(attributes.some((node) => node.flags.unique)).toBe(true);
    expect(attributes.some((node) => node.flags.multivalued)).toBe(true);
    expect(attributes.some((node) => node.flags.optional)).toBe(true);
    expect(attributes.some((node) => node.flags.composite)).toBe(true);
    expect(attributes.some((node) => node.flags.derived)).toBe(true);
  });

  it("covers every extension, label and connection option", () => {
    expect(new Set(extensions.map((node) => node.extensionKind))).toEqual(
      new Set(["undefined", "specialize", "union"]),
    );
    expect(new Set(extensions.map((node) => node.participation))).toEqual(
      new Set(["partial", "total"]),
    );
    expect(new Set(extensions.map((node) => node.cardinality))).toEqual(
      new Set(["disjoint", "overlap"]),
    );
    expect(
      new Set(nodes.filter((node) => node.kind === "label").map((node) => node.wrapText)),
    ).toEqual(new Set([false, true]));
    expect(new Set(document.connections.map((connection) => connection.min))).toEqual(
      new Set(["", "zero", "one"]),
    );
    expect(new Set(document.connections.map((connection) => connection.max))).toEqual(
      new Set(["", "one", "many"]),
    );
    expect(
      new Set(
        document.connections.flatMap((connection) =>
          [connection.sourceSide, connection.targetSide].filter(
            (side): side is NonNullable<typeof side> => Boolean(side),
          ),
        ),
      ),
    ).toEqual(new Set(["auto", "e", "s", "w", "n"]));
    expect(document.connections.some((connection) => connection.exactMin)).toBe(true);
    expect(document.connections.some((connection) => connection.exactMax)).toBe(true);
    expect(document.meta.theme.id).toBe("classic");
  });
});
