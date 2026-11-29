# Interaction Specification

This document describes the interaction model implemented in `app/`.

## Selection

| Action | Result |
|---|---|
| Click a node | Select only that node. |
| `Shift+click` a node | Add or remove it from the selection. |
| Drag on empty canvas | Box selection. |
| Click empty canvas | Clear selection and close the inspector. |
| `Escape` | Clear selection. |
| `Delete` / `Backspace` | Delete selected nodes (ignored while an input, textarea or select has focus). |

Selection is stored in `selectedIds`. React Flow emits controlled selection changes, which the canvas applies to the store. The inspector is independent: it only opens on double-click.

## Movement

| Action | Result |
|---|---|
| Drag an unselected node | Move only that node. |
| Drag a node that is part of a multi-selection | Move the whole selection. |
| `Ctrl/Cmd+drag` a node | Move the node and its **direct neighbours**. |
| Release | Commit one undo entry for the drag. |

### Direct neighbours

- **Entity:** directly connected relationships, attributes and extensions.
- **Relationship:** directly connected entities and its attributes.
- **Attribute:** its parent and child attributes.
- **Extension:** its parent entity and child entities.
- **Label:** none.

Neighbour expansion is one hop. Selected nodes are not double-moved. The model is never modified by movement: connections are derived from IDs, so lines stretch without breaking.

## Inspector

- **Double-click** a node opens a floating inspector anchored near it.
- The inspector shows the form for that node kind.
- Single click does not open the inspector.
- Clicking empty canvas or the close button closes it.
- Moving or zooming the canvas repositions the inspector.
- The inspector is a popup, not a sidebar.

## Creation

| Action | Where |
|---|---|
| Entity / Relationship / Label | Toolbar buttons and empty-state card |
| Attribute | Entity or relationship inspector |
| Child attribute | Composite attribute inspector |
| Extension | Entity inspector |
| Relationship connection | Relationship inspector (entity + cardinality) |

New nodes are staggered around the viewport centre so they do not overlap. Attributes and extensions spawn around their parent.

## Connections

A relationship can be connected to an entity in two ways:

1. In the relationship inspector, choose an entity and press **Add**.
2. Drag from a relationship handle to an entity handle on the canvas.

Each connection has min, max, role, exact min and exact max.

## History

- `Ctrl/Cmd+Z`: undo.
- `Ctrl/Cmd+Shift+Z` or `Ctrl+Y`: redo.
- Drags are grouped into a single entry via `beginTransaction` / `endTransaction`.
- Text fields commit on blur/Enter so typing does not create one history entry per character.
- History stores only the document; selection and viewport are not undoable.

## Files

| Shortcut | Action |
|---|---|
| `Ctrl/Cmd+N` | New document |
| `Ctrl/Cmd+O` | Open YAML |
| `Ctrl/Cmd+S` | Save |
| `Ctrl/Cmd+Shift+S` | Save as |

File System Access API is used when available. Other browsers fall back to a file input for open and a download for save.

## Canvas

- Pan: middle/right mouse drag, or scroll.
- Zoom: wheel, or `Ctrl/Cmd` + wheel depending on browser.
- Fit view: toolbar button and React Flow control.
- Infinite coordinates: no node bounds.
- Selection box is enabled on left drag over empty canvas.

## Accessibility

- Controls are real HTML buttons where possible.
- Dialogs use Radix focus management.
- React Flow supplies keyboard focus for nodes.
- Canvas keyboard navigation is limited; an outline/tree view is a future improvement.
