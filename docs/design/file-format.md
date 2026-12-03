# Native Document Format

## Decisions

- **Native file:** `.erd.yaml`.
- **Encoding:** UTF-8 YAML 1.2.
- **Purpose:** lossless, human-readable, Git-friendly source of truth for a diagram.
- **Not a server token.** Unlike the legacy `.erdm`, the native file contains the full document and can be opened without a backend.
- **Machine alternative:** the same object can be serialised as JSON if needed; YAML is the default.

## Terminology

| Concept | UI name | What it does |
|---|---|---|
| Native document | **Save diagram / Open diagram** | Persists the complete diagram. Lossless. |
| Session state | **Workspace / autosave** | Restores the last local session (document + viewport). Not the portable file. |
| Visual export | **File → PNG** | Renders an image; optional selection-only export. |
| Derived code | **File → Mermaid/DBML** (future) | Generates another language; lossy. |
| Source view | **File → Edit YAML source…** | Shows/edits the same YAML document. |

There is no separate “export code” step for saving. The native file **is** code. “Export” is reserved for derived formats.

## Schema

```yaml
version: 1
meta:
  title: Library
  description: A small ERD example
  theme:
    id: classic
    revision: 8
    # The exporter writes the full diagram-theme token set, including compact
    # geometry. On import, a partial theme is merged with the Classic base.

nodes:
  - id: entity-1
    kind: entity
    name: Author
    entityKind: regular       # regular | weak | associative
    x: 120
    y: 120

  - id: entity-2
    kind: entity
    name: Book
    entityKind: weak
    x: 620
    y: 120

  - id: relationship-1
    kind: relationship
    name: Writes
    weak: false
    x: 370
    y: 140

  - id: attribute-1
    kind: attribute
    name: authorId
    parentId: entity-1        # entity | relationship | attribute | null
    flags:
      unique: true
      multivalued: false
      optional: false
      composite: false
      derived: false
    x: 110
    y: 30

  - id: extension-1
    kind: extension
    parentId: entity-1
    extensionKind: specialize # undefined | specialize | union
    participation: partial    # partial | total
    cardinality: disjoint     # disjoint | overlap
    childIds: [entity-2]
    x: 100
    y: 260

  - id: label-1
    kind: label
    text: "Books are written by authors"
    width: 220
    height: 60
    wrapText: true            # false keeps lines unwrapped and scrolls horizontally
    x: 300
    y: 400

connections:
  - id: connection-1
    relationshipId: relationship-1
    entityId: entity-1
    min: one                  # "" | zero | one
    max: many                 # "" | one | many
    role: author
    exactMin: ""
    exactMax: ""
```

### Why flat `nodes`?

The first draft grouped entities, relationships and attributes into separate arrays. That made the YAML readable but changed node order on round-trip, which matters for z-order and exact restoration. The native format now uses a single `nodes` array with a `kind` discriminator. The visual editor still renders each kind with its own component.

## Theme portability

- The diagram owns a snapshot of its diagram theme.
- A separate `.erd-theme.json` is a reusable template, not a live dependency.
- Importing a theme into the library does not change existing diagrams.
- Applying a theme to the current diagram updates `meta.theme` explicitly.
- A diagram still renders if its theme is not in the user’s library.
- Theme revisions are compared on open; newer library revisions produce a manual “Apply update” prompt. Saving never updates the theme automatically.
- Node positions and node dimensions are not changed by themes; only visual tokens change.

## Exact restoration

A diagram can be restored exactly because the file includes:

- Every node, in order.
- Every node’s `kind`, position and kind-specific fields.
- Attribute flags.
- Extension parent/children, participation and cardinality.
- Connection min/max/role/exact values.
- The full diagram-theme object (colours + compact geometry + typography).
- `version` for migrations.

The **app theme** is a global preference and is stored in `localStorage`, not in the diagram file.

The YAML serializer uses a canonical key order and preserves the node array order. Round-trip tests assert:

```text
parse(serialize(document)) deep-equals document
serialize(parse(yaml)) === yaml
```

### What is not in the document

- Current zoom/pan (stored in the local workspace).
- Current selection.
- Undo/redo history.
- Open dialogs/popovers.
- Local file handle (browser security prevents persisting it).

### Comments

YAML comments are valid, but the visual editor re-serialises the document and may normalise formatting. Use the `description` fields for notes that must survive a round-trip. The source panel is intended for edits; it is not a comment-preserving IDE.

## Save vs autosave

- **Save diagram:** writes the native YAML to the current file, or asks for a location the first time. In unsupported browsers it falls back to a download.
- **Autosave/recovery:** writes the document and viewport to `localStorage` (debounced, plus flush on `beforeunload`/`visibilitychange`). This lets the app reopen the last session without touching the user’s file.
- **Before unload:** the recovery snapshot is flushed synchronously.

A file handle is held in memory for the current session. After a reload, **Save diagram** asks for a location again because browsers do not expose the previous file handle.

## Image export

The File menu includes:

- **Export whole diagram as PNG.**
- **Export selection as PNG** (disabled when no node or connection is selected).

Implementation:

1. Compute the bounding box of all nodes, or of the selected nodes and connection endpoints; union the visible edge labels and cardinality glyphs.
2. Add 48 px of padding on every side.
3. Fit the bounding box into an image of exactly that size.
4. Render the export snapshot with every node unselected; a selection export only renders the snapshot nodes and the edges whose endpoints are in the snapshot.
5. Rasterise the React Flow viewport with `html-to-image` at 2× (1× for very large diagrams).
6. Download the PNG.

Blank/unused canvas space is not included. The image background uses the diagram theme’s `canvas` token.

## Migration

The `version` field is mandatory in new files. The import pipeline should add a migration chain:

```text
v1 → v2 → v3
```

The current app only emits and accepts version `1`. The schema is validated with Zod; unknown or invalid structures produce an error list in the source panel and a toast on file open.
