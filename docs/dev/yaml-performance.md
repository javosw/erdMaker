# YAML import/export performance and edge cases

This note records the codec benchmark and the review of the import path:
YAML parsing, Zod validation, reference checks, document conversion and the
first visual mapping through `buildFlowNodes` / `buildFlowEdges`.

## Running the benchmark

```bash
cd app
npm run bench:yaml                 # 100, 500, 1000 and 5000 nodes
npm run bench:yaml -- 500 5000     # choose sizes
```

The script uses Vite's SSR module loader, so it exercises the TypeScript code
directly without a production build. It warms each operation up and reports the
median plus the minimum and maximum of a small sample. Timings are indicative:
use the same machine for before/after comparisons.

## Results

Representative run on the development machine (Node 22, Linux):

| Nodes | Connections | YAML | Import | Export | Format | buildFlowNodes | buildFlowEdges |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 500 | 150 | 101.5 KiB | ~124 ms | ~44 ms | ~134 ms | ~0.3 ms | ~0.2 ms |
| 5,000 | 1,500 | 1.0 MiB | ~656 ms | ~218 ms | ~886 ms | ~1.3 ms | ~2.2 ms |
| 10,000 | 3,000 | 2.0 MiB | ~1.16 s | ~454 ms | ~1.67 s | ~5.6 ms | ~2.3 ms |

Key observations:

- **YAML parsing dominates import.** Raw `yaml.parse` and `parseDiagramYaml`
  are within noise of each other. Zod validation and reference checks are a
  small fraction of the time (single-digit milliseconds at 10k nodes).
- **Export costs roughly one third of import.** Formatting runs both, so it is
  the slowest operation.
- **The visual conversion is now linear.** `buildFlowNodes` and
  `buildFlowEdges` used `getNode`, a linear search, inside per-node loops, which
  made them quadratic. Replacing those lookups with a `Map` reduced the 20k-node
  measurement from roughly 62 ms to 14 ms for nodes and from roughly 221 ms to
  9 ms for edges.
- **Import is synchronous on the UI thread.** At 500 nodes the freeze is short;
  at 5k nodes it is noticeable and at 10k it exceeds a second. The file picker
  path and **Apply source** both parse synchronously with no progress state.

## Import cases not previously handled

The following now fail with a `DiagramValidationError`:

- duplicate connection ids;
- duplicate relationship/entity connection pairs;
- duplicate `childIds` in an extension;
- an extension listing its own parent as a child;
- attribute parent cycles, including an attribute parented to itself.

`descendantAttributeIds` also has a visited set now, so a cyclic document that
arrives from persisted localStorage cannot hang deletion or composite toggling.

These cases are still accepted, but are worth a product decision:

| Case | Current behavior | Risk |
|---|---|---|
| Attribute with `parentId: null` | Renders as a free-standing attribute | Usually not reachable through the UI, but valid in the schema |
| Extension with `parentId: null` | Renders as a floating extension circle | Legacy extensions always had a parent |
| Label `width`/`height` ≤ 0 or extremely large | Accepted; CSS/React Flow receives the value | Invisible or gigantic labels; potential export/minimap trouble |
| Node id containing spaces, quotes, `#`, `)` or newlines | Accepted | SVG `url(#...)` gradient references and some DOM lookups can break |
| Invalid CSS colour in `meta.theme` | Accepted; browser ignores invalid declarations | Silent visual fallback instead of an import warning |
| Unknown fields | Stripped by Zod | Forward-compatible, but silent data loss for hand-edited extras |
| Very large `name`, `description`, label text or file | No size limit | Memory use, rendering and export time |
| Multiple YAML documents, duplicate keys, NaN/Infinity, unknown kinds | Rejected | Good |
| Alias expansion and prototype pollution | Protected by the YAML alias limit and Zod stripping | Good |

## Recommended next steps

1. Validate label geometry (`width`/`height` positive and bounded) so a
   hand-edited file cannot create invisible or pathological labels.
2. Either enforce a safe id pattern (`[A-Za-z0-9._:-]+`) or stop deriving SVG
   gradient/texture ids directly from user-controlled node ids.
3. Validate theme colours against CSS colour syntax before applying a document.
4. Add a file-size limit and/or move parsing to a Web Worker with a loading
   state; this avoids blocking the canvas for multi-megabyte YAML.
5. Consider indexing attribute children once per drag/delete operation, as
   `getCoherentDragIds` and `descendantAttributeIds` still scan the node array
   for every visited attribute. This matters only for very large attribute
   clusters, not for the sizes measured above.
