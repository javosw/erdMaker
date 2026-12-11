# UX Findings — Legacy Editor

These findings come from a static review of the legacy editor in `app-legacy/src/` and from running the new rewrite’s smoke tests. They are the backlog for future iterations.

## High impact

1. **No undo/redo.** A wrong delete or move cannot be recovered.
2. **No multi-selection.** Users cannot move a logical cluster as a unit.
3. **Fixed canvas.** 2560 × 1412 is a hard limit; no zoom or pan.
4. **Sidebar covers the diagram.** The properties panel can hide the selected element and its neighbours.
5. **Drag performance.** Every pointer move updates Redux, recomputes every line and serialises the full state to `localStorage`.
6. **Cloud overwrite risk.** Importing a file while a cloud diagram is open can overwrite that diagram on the next autosave.
7. **No versioned document format.** The legacy `.erdm` file is a server token, not a portable source format.

## Medium impact

- Connections are created from a side-panel dropdown, not by dragging.
- 8 connections per entity and 5 per relationship are hard limits.
- The save warning contradicts the existence of autosave.
- No keyboard shortcuts beyond browser defaults.
- Selection state and UI state are persisted with the document.
- No empty state or onboarding inside the canvas.
- The canvas is not automatically fitted to the screen.
- Labels have no inline text editing; everything goes through the side panel.
- Errors are swallowed (`catch {}`) and save failures are subtle.
- No accessibility story for canvas elements.

## What the rewrite already improves

- Infinite canvas with zoom/pan.
- Popup inspector on double-click.
- Multi-selection with `Ctrl/Cmd+click` and box selection.
- `Shift+drag` to move a node and its direct neighbours.
- Undo/redo with drag grouping.
- Local YAML documents with schema validation.
- Theme tokens stored inside the document.
- PNG export for the whole diagram or only the selection, cropped to used bounds.
- Offline PWA, no backend.
- Source panel with YAML editing and apply.

## Next candidates

- Auto-layout (ELK/dagre).
- Copy/paste and duplicate-with-connections.
- Alignment and distribution tools.
- Snap-to-grid and guides.
- Inline label editing.
- Connection editing by clicking an edge.
- Export to SVG/PDF/Mermaid/DBML.
- Multi-window or split view.
- Search/filter inside large diagrams.
- Optional collaboration via Yjs.
