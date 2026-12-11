# Rewrite Architecture

The offline editor is in `app/`. It is a React + TypeScript SPA built with Vite. It has no backend, no authentication and no network calls at runtime.

## High-level layers

```text
┌────────────────────────────────────────────────────────────┐
│ UI                                                         │
│  Toolbar · Canvas · Inspector popup · Source dialog        │
│  Theme dialog · Help dialog · Status bar · Toast            │
├────────────────────────────────────────────────────────────┤
│ Canvas projection                                          │
│  lib/flowMapping.ts → React Flow nodes and edges            │
│  components/nodes · components/edges                        │
├────────────────────────────────────────────────────────────┤
│ State                                                      │
│  store/useDiagramStore.ts → document, selection, history    │
│  store/useUiStore.ts → dialogs, toast, inspector target     │
├────────────────────────────────────────────────────────────┤
│ Domain                                                     │
│  types · schema (Zod) · document operations · neighbours    │
│  theme presets · YAML parser/serializer                     │
├────────────────────────────────────────────────────────────┤
│ Platform                                                   │
│  fileSystem (File System Access API + fallback)             │
│  imageExport (html-to-image)                                │
│  localStorage autosave                                      │
└────────────────────────────────────────────────────────────┘
```

## State model

The document is the single source of truth:

```ts
interface DiagramDocument {
  version: 1;
  meta: { title; description; theme };
  nodes: DiagramNode[];
  connections: Connection[];
}
```

`DiagramNode` is a discriminated union: `entity`, `relationship`, `attribute`, `extension`, `label`.

The store also owns:

- `selectedIds`
- `viewport`
- `fileName`
- `fileDirty`
- `past` / `future` history snapshots
- drag transaction state

React Flow nodes and edges are **derived** from the document. They are never persisted. This keeps the native file portable and independent from React Flow internals.

## History

The store implements a snapshot history directly, without an extra dependency:

- `commit(mutator)`: pushes the current document into `past`, clears `future`.
- `beginTransaction` / `updateNodePositionTransient` / `endTransaction`: groups a drag into one entry.
- `undo` / `redo`: move documents between `past`, `document` and `future`.
- Limit: 100 entries.
- Only document changes are tracked; selection, viewport and open dialogs are not.

## Canvas

- React Flow 13 provides infinite coordinates, zoom, pan, selection, connectors, minimap and controls.
- Custom node components draw ERD shapes with inline SVG and theme CSS variables.
- Connection borders:
  - Entities, relationships, extensions and attributes show a shape-aware hover/selection halo.
  - Entities, relationships and extensions expose a halo handle with an invisible stroke hit area for connections; attributes keep an invisible edge anchor for their derived parent/child lines and have no connection border.
  - A small set of invisible target handles follows the border so React Flow can resolve drops anywhere on the shape.
- Edge routing uses straight lines (`getStraightPath`), shape-aware endpoints and a custom cardinality glyph at the entity end.
- The model determines edges; moving nodes never changes the model.
- `Shift+drag` moves the semantic attribute cluster using `domain/neighbors.ts`: entity/relationship + recursive attributes, attribute + descendants, extension/label alone.

## Theming

- **App themes** and **diagram themes** are separate. See `theme-system.md`.
- Bundled themes live in `app/src/themes/app/*.json` and `app/src/themes/diagram/*.json`.
- `app/src/themes/registry.ts` auto-loads and validates them with Zod.
- App theme: `localStorage`; diagram theme: embedded in `meta.theme`.
- Diagram content and diagram manipulation use `var(--erd-*)`; app chrome,
  minimap, zoom controls, popups and modals use `var(--ui-*)`.
- Bundled app presets are **Aero**, **Aero Flow**, **Joy**, **Pop**, **Lagoon**, **Office**, **Monochrome** and **Grayscale** light/dark pairs. Bundled diagram presets are **Candy**, **Classic**, **Corporate**, **Halogen**, **Office**, **Monochrome** and **Grayscale** light/dark pairs. Office light is the default app theme; Classic light is the default diagram theme for new documents.
- The minimap frame, single node colour, background, mask and viewport border inherit app theme tokens; diagram-theme node fills are not used there.
- Users can import/export/remove their own diagram themes. App themes are bundled.
- A separate theme file is a template; the diagram keeps its own snapshot.
- Themes carry a revision. A newer library revision produces a manual “Theme update available” banner; opening and saving never overwrite the diagram theme automatically.
- Theme changes are undoable and travel with the YAML.

## Persistence

Three separate concerns:

1. **Native file** — explicit save/open with the File System Access API, or download/file input fallback.
2. **Recovery** — debounced `localStorage` snapshot of document + viewport, flushed on unload.
3. **Export** — PNG of the whole diagram or the selection, cropped to used bounds with a 48 px margin.

There is no remote API, no axios, no session cookie and no server-side codec.

## PWA

`vite-plugin-pwa` generates a service worker and manifest. The production build is installable and caches the app shell and static assets. It does not queue cloud writes because there are none.

## Desktop

Tauri 2 wraps the same renderer. The Rust side registers the `dialog` and `fs` plugins. `lib/fileSystem.ts` detects Tauri and uses native open/save dialogs and text/binary file writes instead of the browser File System Access API. The Linux bundles are generated by `npm run desktop:build` and copied to `app/release/linux/`.

## Code-first source panel

- CodeMirror 6 with YAML syntax highlighting.
- `parseDiagramYaml` validates the text with Zod and checks referential integrity.
- **Apply source** replaces the current document as one undoable change.
- **Format** parses and re-serialises canonically.
- **Copy/Download** provide version-control-friendly exports.

## Testing

- `vitest` unit tests cover YAML round-trip, cascade deletion, neighbours and reference validation.
- `scripts/smoke*.mjs` use Playwright Core with the system Chromium to verify:
  - app boot,
  - creation, selection and multi-selection,
  - dragging and undo,
  - neighbour dragging,
  - source and theme dialogs,
  - PNG export (whole and selection), including PNG dimensions. Selection exports capture a fixed snapshot rendered without editor chrome and restore the live selection afterwards.
- The legacy app is not required to run the new app.
