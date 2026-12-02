import { performance } from "node:perf_hooks";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import { parse as parseYaml } from "yaml";

const server = await createServer({
  root: fileURLToPath(new URL("..", import.meta.url)),
  server: { middlewareMode: true },
  appType: "custom",
  logLevel: "error",
});

const { parseDiagramYaml, serializeDiagramYaml, formatDiagramYaml } =
  await server.ssrLoadModule("/src/domain/schema.ts");
const { createEmptyDocument } = await server.ssrLoadModule("/src/domain/document.ts");
const { buildFlowNodes, buildFlowEdges } = await server.ssrLoadModule("/src/lib/flowMapping.ts");

function makeDocument(total) {
  const document = createEmptyDocument(`Bench ${total}`);
  const entities = Math.max(2, Math.round(total * 0.25));
  const relationships = Math.max(1, Math.round(total * 0.15));
  const attributes = Math.round(total * 0.35);
  const extensions = Math.max(0, Math.round(total * 0.05));
  const labels = Math.max(0, total - entities - relationships - attributes - extensions);
  const position = (index) => ({
    x: (index % 40) * 180,
    y: Math.floor(index / 40) * 130,
  });

  for (let index = 0; index < entities; index += 1) {
    document.nodes.push({
      id: `entity-${index + 1}`,
      kind: "entity",
      name: `Entity ${index + 1}`,
      entityKind:
        index % 17 === 0 ? "weak" : index % 23 === 0 ? "associative" : "regular",
      ...position(index),
    });
  }

  for (let index = 0; index < relationships; index += 1) {
    document.nodes.push({
      id: `relationship-${index + 1}`,
      kind: "relationship",
      name: `Relationship ${index + 1}`,
      weak: index % 5 === 0,
      ...position(entities + index),
    });
    document.connections.push({
      id: `connection-${index * 2 + 1}`,
      relationshipId: `relationship-${index + 1}`,
      entityId: `entity-${((index * 2) % entities) + 1}`,
      min: "zero",
      max: "many",
      role: "",
      exactMin: "",
      exactMax: "",
    });
    document.connections.push({
      id: `connection-${index * 2 + 2}`,
      relationshipId: `relationship-${index + 1}`,
      entityId: `entity-${((index * 2 + 1) % entities) + 1}`,
      min: "one",
      max: "one",
      role: "",
      exactMin: "",
      exactMax: "",
    });
  }

  for (let index = 0; index < attributes; index += 1) {
    document.nodes.push({
      id: `attribute-${index + 1}`,
      kind: "attribute",
      name: `Attribute ${index + 1}`,
      parentId: `entity-${(index % entities) + 1}`,
      flags: {
        unique: index % 3 === 0,
        multivalued: index % 5 === 0,
        optional: index % 7 === 0,
        composite: false,
        derived: index % 11 === 0,
      },
      ...position(entities + relationships + index),
    });
  }

  for (let index = 0; index < extensions; index += 1) {
    document.nodes.push({
      id: `extension-${index + 1}`,
      kind: "extension",
      parentId: `entity-${(index % entities) + 1}`,
      extensionKind: index % 2 ? "union" : "specialize",
      participation: index % 3 ? "partial" : "total",
      cardinality: index % 2 ? "overlap" : "disjoint",
      childIds: [`entity-${((index + 1) % entities) + 1}`],
      ...position(entities + relationships + attributes + index),
    });
  }

  for (let index = 0; index < labels; index += 1) {
    document.nodes.push({
      id: `label-${index + 1}`,
      kind: "label",
      text: `Label ${index + 1}`,
      width: 150,
      height: 40,
      wrapText: true,
      ...position(entities + relationships + attributes + extensions + index),
    });
  }

  return document;
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

function bench(name, fn, iterations) {
  for (let index = 0; index < Math.min(2, iterations); index += 1) fn();
  const samples = [];
  for (let index = 0; index < iterations; index += 1) {
    const start = performance.now();
    fn();
    samples.push(performance.now() - start);
  }
  return {
    name,
    median: median(samples),
    min: Math.min(...samples),
    max: Math.max(...samples),
  };
}

function formatMs(value) {
  return `${value.toFixed(2)} ms`;
}

const requested = process.argv.slice(2).map(Number).filter(Number.isFinite);
const sizes = requested.length ? requested : [100, 500, 1000, 5000];

try {
  for (const total of sizes) {
    const iterations = total <= 100 ? 20 : total <= 500 ? 10 : total <= 1000 ? 5 : 2;
    const document = makeDocument(total);
    const yaml = serializeDiagramYaml(document);
    const bytes = Buffer.byteLength(yaml);
    console.log(
      `\n=== ${total} nodes, ${document.connections.length} connections, ` +
        `${(bytes / 1024).toFixed(1)} KiB YAML ===`,
    );

    const results = [
      bench("yaml.parse only", () => parseYaml(yaml), iterations),
      bench("import (parseDiagramYaml)", () => parseDiagramYaml(yaml), iterations),
      bench("export (serializeDiagramYaml)", () => serializeDiagramYaml(document), iterations),
      bench("format (parse + serialize)", () => formatDiagramYaml(yaml), iterations),
      bench("buildFlowNodes", () => buildFlowNodes(document, []), iterations),
      bench("buildFlowEdges", () => buildFlowEdges(document, []), iterations),
    ];
    for (const result of results) {
      console.log(
        `${result.name.padEnd(30)} ${formatMs(result.median)}  ` +
          `(min ${formatMs(result.min)}, max ${formatMs(result.max)})`,
      );
    }
  }
} finally {
  await server.close();
}
