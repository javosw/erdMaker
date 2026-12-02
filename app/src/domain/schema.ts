import { z } from "zod";
import { stringify as stringifyYaml, parse as parseYamlText } from "yaml";
import type {
  AttributeNode,
  Connection,
  DiagramDocument,
  DiagramNode,
  DiagramTheme,
  DiagramYamlFile,
  EntityNode,
  ExtensionNode,
  LabelNode,
  RelationshipNode,
} from "./types";
import { ATTRIBUTE_DEFAULT_FLAGS } from "./document";
import { normalizeDiagramTheme } from "./theme";
import { diagramThemeTokensSchema } from "../themes/schema";

const themeSchema = diagramThemeTokensSchema.partial();

const attributeFlagsSchema = z.object({
  unique: z.boolean().default(false),
  multivalued: z.boolean().default(false),
  optional: z.boolean().default(false),
  composite: z.boolean().default(false),
  derived: z.boolean().default(false),
});

const baseNodeSchema = z.object({
  id: z.string().min(1),
  x: z.number(),
  y: z.number(),
});

const entitySchema = baseNodeSchema.extend({
  kind: z.literal("entity"),
  name: z.string().default("<New>"),
  entityKind: z.enum(["regular", "weak", "associative"]).default("regular"),
});

const relationshipSchema = baseNodeSchema.extend({
  kind: z.literal("relationship"),
  name: z.string().default("<New>"),
  weak: z.boolean().default(false),
});

const attributeSchema = baseNodeSchema.extend({
  kind: z.literal("attribute"),
  name: z.string().default("<New>"),
  parentId: z.string().nullable().default(null),
  flags: attributeFlagsSchema.default(ATTRIBUTE_DEFAULT_FLAGS),
});

const extensionSchema = baseNodeSchema.extend({
  kind: z.literal("extension"),
  parentId: z.string().nullable().default(null),
  extensionKind: z.enum(["undefined", "specialize", "union"]).default("undefined"),
  participation: z.enum(["partial", "total"]).default("partial"),
  cardinality: z.enum(["disjoint", "overlap"]).default("disjoint"),
  childIds: z.array(z.string()).default([]),
});

const labelSchema = baseNodeSchema.extend({
  kind: z.literal("label"),
  text: z.string().default("<New>"),
  width: z.number().default(160),
  height: z.number().default(60),
  wrapText: z.boolean().default(true),
});

const diagramNodeSchema = z.discriminatedUnion("kind", [
  entitySchema,
  relationshipSchema,
  attributeSchema,
  extensionSchema,
  labelSchema,
]);

const connectionSchema = z.object({
  id: z.string().min(1),
  relationshipId: z.string().min(1),
  entityId: z.string().min(1),
  min: z.enum(["", "zero", "one"]).default(""),
  max: z.enum(["", "one", "many"]).default(""),
  role: z.string().default(""),
  exactMin: z.string().default(""),
  exactMax: z.string().default(""),
  sourceSide: z.enum(["auto", "e", "s", "w", "n"]).optional(),
  targetSide: z.enum(["auto", "e", "s", "w", "n"]).optional(),
});

const metaSchema = z.object({
  title: z.string().default("Untitled diagram"),
  description: z.string().default(""),
  theme: themeSchema.partial().optional(),
});

export const diagramFileSchema = z.object({
  version: z.literal(1).default(1),
  meta: metaSchema.default({ title: "Untitled diagram", description: "" }),
  nodes: z.array(diagramNodeSchema).default([]),
  connections: z.array(connectionSchema).default([]),
});

export type ParsedDiagramFile = z.infer<typeof diagramFileSchema>;

export class DiagramValidationError extends Error {
  issues: string[];

  constructor(issues: string[]) {
    super(issues.join("\n"));
    this.name = "DiagramValidationError";
    this.issues = issues;
  }
}

function resolveTheme(theme: Partial<DiagramTheme> | undefined): DiagramTheme {
  return normalizeDiagramTheme(theme);
}

export function fileToDocument(file: ParsedDiagramFile): DiagramDocument {
  const nodes: DiagramNode[] = file.nodes.map((node) => {
    if (node.kind === "attribute") {
      return {
        ...node,
        flags: { ...ATTRIBUTE_DEFAULT_FLAGS, ...node.flags },
      } satisfies AttributeNode;
    }
    if (node.kind === "extension") {
      return { ...node, childIds: [...node.childIds] } satisfies ExtensionNode;
    }
    if (node.kind === "entity") return { ...node } satisfies EntityNode;
    if (node.kind === "relationship") return { ...node } satisfies RelationshipNode;
    return { ...node } satisfies LabelNode;
  });

  return {
    version: 1,
    meta: {
      title: file.meta.title,
      description: file.meta.description,
      theme: resolveTheme(file.meta.theme),
    },
    nodes,
    connections: file.connections.map((connection) => ({ ...connection })),
  };
}

function canonicalTheme(theme: DiagramTheme): DiagramTheme {
  return {
    id: theme.id,
    name: theme.name,
    revision: theme.revision,
    canvas: theme.canvas,
    grid: theme.grid,
    canvasTexture: theme.canvasTexture,
    nodeTexture: theme.nodeTexture,
    textureStrength: theme.textureStrength,
    entityFill: theme.entityFill,
    entityFillAlt: theme.entityFillAlt,
    entityStroke: theme.entityStroke,
    entityText: theme.entityText,
    relationshipFill: theme.relationshipFill,
    relationshipFillAlt: theme.relationshipFillAlt,
    relationshipStroke: theme.relationshipStroke,
    attributeFill: theme.attributeFill,
    attributeFillAlt: theme.attributeFillAlt,
    attributeStroke: theme.attributeStroke,
    extensionFill: theme.extensionFill,
    extensionFillAlt: theme.extensionFillAlt,
    extensionStroke: theme.extensionStroke,
    edge: theme.edge,
    edgeSelected: theme.edgeSelected,
    labelFill: theme.labelFill,
    labelStroke: theme.labelStroke ?? theme.edge,
    labelText: theme.labelText,
    labelResizeFill: theme.labelResizeFill ?? theme.selection,
    labelResizeSize: theme.labelResizeSize ?? 16,
    labelScrollbarWidth: theme.labelScrollbarWidth,
    labelScrollbarThumb: theme.labelScrollbarThumb,
    labelScrollbarTrack: theme.labelScrollbarTrack,
    selection: theme.selection,
    selectionBoxStroke: theme.selectionBoxStroke,
    selectionBoxWidth: theme.selectionBoxWidth,
    connectionHalo: theme.connectionHalo,
    accentLine: theme.accentLine,
    nodeRadius: theme.nodeRadius,
    nodeBorderWidth: theme.nodeBorderWidth,
    connectionHaloWidth: theme.connectionHaloWidth,
    nodePadding: theme.nodePadding,
    labelRadius: theme.labelRadius,
    labelPadding: theme.labelPadding,
    edgeWidth: theme.edgeWidth,
    edgeSelectedWidth: theme.edgeSelectedWidth,
    cardinalityScale: theme.cardinalityScale,
    fontSize: theme.fontSize,
    fontFamily: theme.fontFamily,
    fontWeight: theme.fontWeight,
  };
}

function canonicalNode(node: DiagramNode): DiagramNode {
  if (node.kind === "entity") {
    return {
      id: node.id,
      kind: "entity",
      name: node.name,
      entityKind: node.entityKind,
      x: node.x,
      y: node.y,
    };
  }
  if (node.kind === "relationship") {
    return {
      id: node.id,
      kind: "relationship",
      name: node.name,
      weak: node.weak,
      x: node.x,
      y: node.y,
    };
  }
  if (node.kind === "attribute") {
    return {
      id: node.id,
      kind: "attribute",
      name: node.name,
      parentId: node.parentId,
      flags: {
        unique: node.flags.unique,
        multivalued: node.flags.multivalued,
        optional: node.flags.optional,
        composite: node.flags.composite,
        derived: node.flags.derived,
      },
      x: node.x,
      y: node.y,
    };
  }
  if (node.kind === "extension") {
    return {
      id: node.id,
      kind: "extension",
      parentId: node.parentId,
      extensionKind: node.extensionKind,
      participation: node.participation,
      cardinality: node.cardinality,
      childIds: [...node.childIds],
      x: node.x,
      y: node.y,
    };
  }
  return {
    id: node.id,
    kind: "label",
    text: node.text,
    width: node.width,
    height: node.height,
    wrapText: node.wrapText !== false,
    x: node.x,
    y: node.y,
  };
}

export function documentToFile(document: DiagramDocument): DiagramYamlFile {
  return {
    version: 1,
    meta: {
      title: document.meta.title,
      description: document.meta.description,
      theme: canonicalTheme(document.meta.theme),
    },
    nodes: document.nodes.map(canonicalNode),
    connections: document.connections.map((connection) => {
      const canonical: Connection = {
        id: connection.id,
        relationshipId: connection.relationshipId,
        entityId: connection.entityId,
        min: connection.min,
        max: connection.max,
        role: connection.role,
        exactMin: connection.exactMin,
        exactMax: connection.exactMax,
      };
      if (connection.sourceSide) canonical.sourceSide = connection.sourceSide;
      if (connection.targetSide) canonical.targetSide = connection.targetSide;
      return canonical;
    }),
  };
}

export function validateDocumentReferences(document: DiagramDocument): string[] {
  const issues: string[] = [];
  const byId = new Map<string, DiagramNode>();
  for (const node of document.nodes) {
    if (byId.has(node.id)) issues.push(`Duplicate node id "${node.id}".`);
    byId.set(node.id, node);
  }

  const connectionIds = new Set<string>();
  const connectionPairs = new Set<string>();
  for (const connection of document.connections) {
    if (connectionIds.has(connection.id)) {
      issues.push(`Duplicate connection id "${connection.id}".`);
    }
    connectionIds.add(connection.id);

    const pair = `${connection.relationshipId}\u0000${connection.entityId}`;
    if (connectionPairs.has(pair)) {
      issues.push(
        `Duplicate connection from relationship "${connection.relationshipId}" to entity "${connection.entityId}".`,
      );
    }
    connectionPairs.add(pair);

    const relationship = byId.get(connection.relationshipId);
    const entity = byId.get(connection.entityId);
    if (relationship?.kind !== "relationship") {
      issues.push(
        `Connection "${connection.id}" references missing relationship "${connection.relationshipId}".`,
      );
    }
    if (entity?.kind !== "entity") {
      issues.push(`Connection "${connection.id}" references missing entity "${connection.entityId}".`);
    }
  }

  const attributeParent = new Map<string, string>();
  for (const node of document.nodes) {
    if (node.kind === "attribute" && node.parentId) {
      attributeParent.set(node.id, node.parentId);
      const parent = byId.get(node.parentId);
      if (!parent) {
        issues.push(`Attribute "${node.id}" references missing parent "${node.parentId}".`);
      } else if (
        parent.kind !== "entity" &&
        parent.kind !== "relationship" &&
        parent.kind !== "attribute"
      ) {
        issues.push(`Attribute "${node.id}" has an invalid parent of kind "${parent.kind}".`);
      }
    }
    if (node.kind === "extension") {
      if (node.parentId) {
        const parent = byId.get(node.parentId);
        if (parent?.kind !== "entity") {
          issues.push(`Extension "${node.id}" must reference an entity parent.`);
        }
      }
      const childIds = new Set<string>();
      for (const childId of node.childIds) {
        if (childIds.has(childId)) {
          issues.push(`Extension "${node.id}" lists child "${childId}" more than once.`);
        }
        childIds.add(childId);
        if (childId === node.parentId) {
          issues.push(`Extension "${node.id}" cannot use its parent "${childId}" as a child.`);
        }
        const child = byId.get(childId);
        if (child?.kind !== "entity") {
          issues.push(`Extension "${node.id}" references missing entity "${childId}".`);
        }
      }
    }
  }

  const checkedAttributes = new Set<string>();
  for (const node of document.nodes) {
    if (node.kind !== "attribute" || !attributeParent.has(node.id)) continue;
    const path = new Set<string>();
    let currentId: string | undefined = node.id;
    while (currentId) {
      if (path.has(currentId)) {
        issues.push(`Attribute "${node.id}" has a cyclic parent chain.`);
        break;
      }
      if (checkedAttributes.has(currentId)) break;
      path.add(currentId);
      const parentId = attributeParent.get(currentId);
      currentId =
        parentId && byId.get(parentId)?.kind === "attribute" ? parentId : undefined;
    }
    for (const id of path) checkedAttributes.add(id);
  }

  return issues;
}

export function parseDiagramYaml(text: string): DiagramDocument {
  let raw: unknown;
  try {
    raw = parseYamlText(text);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown YAML error.";
    throw new DiagramValidationError([`YAML syntax error: ${message}`]);
  }

  const result = diagramFileSchema.safeParse(raw);
  if (!result.success) {
    const issues = result.error.issues.map((issue) => {
      const path = issue.path.length ? `${issue.path.join(".")}: ` : "";
      return `${path}${issue.message}`;
    });
    throw new DiagramValidationError(issues);
  }

  const document = fileToDocument(result.data);
  const issues = validateDocumentReferences(document);
  if (issues.length) throw new DiagramValidationError(issues);
  return document;
}

export function serializeDiagramYaml(document: DiagramDocument): string {
  const file = documentToFile(document);
  return `${stringifyYaml(file, { lineWidth: 100 })}`;
}

export function formatDiagramYaml(text: string): string {
  return serializeDiagramYaml(parseDiagramYaml(text));
}

export function connectionLabel(connection: Connection): string {
  const exact =
    connection.exactMin || connection.exactMax
      ? `(${connection.exactMin || "-"},${connection.exactMax || "N"})`
      : "";
  return [connection.role, exact].filter(Boolean).join(" ");
}
