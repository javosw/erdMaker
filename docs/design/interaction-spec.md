# Interaction Specification

This document describes the interaction model implemented in `app/`.

## Selection

| Action | Result |
|---|---|
| Click a node | Select only that node. |
| `Ctrl/Cmd+click` a node | Add or remove it from the selection. |
| `Shift+click` or `Ctrl/Cmd+Shift+click` a node | Selects only that node; Shift is reserved for box selection. |
| Drag on empty canvas | Pan the diagram area. |
| `Ctrl/Cmd+drag` on empty canvas | Box selection. |
| Click empty canvas | Clear selection and close the inspector. |
| `Escape` | Clear selection. |
| `Delete` / `Backspace` | Delete selected nodes (ignored while an input, textarea or select has focus). |

Selection is stored in `selectedIds`. The drag selection box is painted from the diagram theme’s `selectionBoxStroke` and `selectionBoxWidth` tokens and keeps a 3:1 contrast against the canvas. React Flow emits controlled selection changes, which the canvas applies to the store. The inspector is independent: it only opens on double-click.

The canvas uses `user-select: none`. This is required on WebKitGTK: without it, dragging a selection starts a native text selection and WebKit briefly paints the whole canvas with its selection colour. Individual node outlines, the selection halo on every selected element (including attributes and labels) and the selection count remain the selection feedback. React Flow's duplicate multi-selection rectangle is hidden.

## Movement

| Action | Result |
|---|---|
| Drag an unselected node | Move only that node. |
| Drag a node that is part of a multi-selection | Move the whole selection. |
| `Shift+drag` a node | Move the node's **semantic attribute cluster**. |
| Release | Commit one undo entry for the drag. |

### Coherent Shift+drag cluster

| Dragged node | Also moves |
|---|---|
| Entity | All attributes, including nested composite attributes |
| Relationship | All attributes, including nested composite attributes |
| Attribute | Its child attributes, recursively |
| Extension | Nothing else |
| Label | Nothing else |

Connected entities, relationships, extension parents and extension children are not moved implicitly. Selected nodes still move as a normal multi-selection. The model is never modified by movement: connections are derived from IDs, so lines stretch without breaking.

## Inspector

- **Double-click** a node opens a floating inspector anchored near it.
- The inspector shows the form for that node kind.
- The inspector header can be dragged; the offset is clamped to the viewport.
- Single click does not open the inspector.
- Clicking empty canvas or the close button closes it.
- Moving or zooming the canvas repositions the inspector.
- The inspector is a popup with a solid app-theme surface, not a sidebar.
- The inspector is clamped above the status bar while moving, opening and resizing, so it never covers the bottom bar.
- Adding an element confirms in place for the same 240 ms as the new-node pulse, then selects the new element, opens its inspector and preselects its name, matching the legacy editor. For labels, the text is preselected instead.
- The add button's background becomes the accent colour and its `+` icon becomes a check; the label and button size do not change.
- The inspector reuses the legacy terminology: **Type**, **Identifying**, **Partially Unique**, **New Attribute**, **Extend**, **Add Connection** and **Select an Entity**. New features such as side selectors and label wrapping keep their own labels.

## Creation

| Action | Where |
|---|---|
| New Entity / New Relationship / New Label | Double-click empty canvas and choose from the add menu |
| New Attribute | Entity or relationship inspector |
| New Attribute | Composite attribute inspector |
| Add Attribute to Parent | Attribute inspector; creates a sibling |
| Extend | Entity inspector |
| Add Connection | Relationship inspector (entity + cardinality) |

The add menu inherits the app theme and adds the node at the double-clicked
canvas position. Right-click does not open it. The toolbar has no add buttons.
Attributes and extensions share the same radial placement around their parent:
the first child goes above, then the next spots advance clockwise at 45°
increments. Add-menu creations open the new inspector immediately; buttons
inside an inspector wait for their 240 ms confirmation before switching.
Unchecking **Composite** deletes the attribute's child attributes in the same
undo entry, matching the legacy editor's ownership rule.

## Connections

A relationship can be connected to an entity in two ways:

1. In the relationship inspector, choose an entity and press **Add**.
2. Drag from the connection border (halo) of one element to another.

Connection borders:

| Source | Valid target | Result |
|---|---|---|
| Relationship | Entity | Create connection |
| Entity | Relationship | Create connection |
| Extension | Entity (not its parent or an existing child) | Add child entity |
| Entity | Extension (valid child) | Add child entity |
| Attribute / label | Anything | No connection border |

The halo appears on hover for entities, relationships, extensions and
attributes, and turns on for all valid targets while a connection is being
dragged. Attributes show the hover/selection halo but do not expose a connection
border or targets. Labels show the halo only while selected. Invalid targets do
not light up. The node interior remains available for selection and dragging.

Each connection has min, max, role, exact min, exact max, and optional
relationship/entity side selectors (Auto, Right, Bottom, Left, Top). The side
selectors persist in the YAML. Lines are drawn from the real shape boundary
(rectangle, diamond, ellipse or circle), so they touch the element. The extension
parent is fixed; a drag only adds children.

### Connection selection and deletion

- Relationship ↔ entity connections are selectable with a single click.
- Extension-child connections (specialization or union) are selected by their
  double-click popup, so the first click does not replace the edge path before
  the browser can fire the double-click.
- Attribute and extension-parent lines remain derived and non-selectable.
- Deletable relationship and extension-child lines show a `connectionHalo`
  band around the stroke on hover and while selected. Its colour and width come
  from the diagram theme, and it is hidden from PNG exports.
- Selecting a relationship connection clears the node selection, paints the
  line with `edgeSelected` / `edgeSelectedWidth` and shows
  **1 connection selected** in the status bar. An extension-child selection
  shows **1 extension connection selected**.
- Relationship labels are diagram content: `labelFill`, `labelText`,
  horizontal `labelPadding`, `labelRadius`, diagram font family and font weight.
- Double-clicking a relationship connection opens an app-themed popup with the
  complete connection data: relationship, entity, min, max, role, exact values
  and both side selectors.
- Double-clicking an extension-child connection opens an app-themed popup with
  the parent entity, child entity, type (specialization or union), participation
  and specialization cardinality.
- Both popups have a full-width **Delete connection** button. `Delete` /
  `Backspace` also removes the selected connection.
- Deleting a relationship connection updates the relationship inspector and the
  status-bar count. Deleting an extension-child connection removes only that
  child from the extension; the extension and both entities remain. Both
  deletions are undoable.
- `Escape`, a click on empty canvas or a node selection closes the popup and
  clears the connection selection.

## Labels

- Labels use a visible border from the diagram theme (`labelStroke`, same node
  border width as the other shapes).
- A selected label paints its bottom-right corner using the diagram theme’s
  `labelResizeFill` and `labelResizeSize` tokens instead of exposing eight
  handles. The box follows the pointer while dragging and the whole resize is
  one undo entry.
- Text that exceeds the box scrolls inside it. Scrollbar width, thumb and track
  come from `labelScrollbarWidth`, `labelScrollbarThumb` and
  `labelScrollbarTrack`; the default is a 6 px square bar rendered by the label
  itself, so it does not change size on hover, and each rail sits against the
  inner label border. The theme `labelPadding` belongs to the text area, not
  to the rail gap. The wheel over an overflowing label scrolls the label
  instead of panning the canvas.
- **Wrap text** is enabled by default. With wrapping on, text wraps to the box
  width and only a vertical scrollbar appears when needed. With wrapping off,
  lines are preserved: long lines use the horizontal rail, while explicit
  newlines still overflow vertically and the wheel scrolls that axis at 25% of
  the horizontal pixel pace, so the short viewport does not jump several lines
  per notch. Shift or a horizontal gesture scrolls the horizontal rail.
- Labels remain draggable by their surface; resizing never changes the diagram
  geometry other than the label box.

## History

- `Ctrl/Cmd+Z`: undo.
- `Ctrl/Cmd+Shift+Z` or `Ctrl/Cmd+Y`: redo.
- Drags are grouped into a single entry via `beginTransaction` / `endTransaction`.
- Text fields commit on blur/Enter so typing does not create one history entry per character.
- History stores only the document; selection and viewport are not undoable.

## Files

| Shortcut | Action |
|---|---|
| `Ctrl/Cmd+N` | New document |
| `Ctrl/Cmd+O` | Open YAML |
| `Ctrl/Cmd+S` | Save |

File System Access API is used when available. Other browsers fall back to a file input for open and a download for save.

The canonical shortcut matrix is [`keyboard-shortcuts.md`](keyboard-shortcuts.md).

## Themes and updates

- The default app theme is **Office** (light).
- The default diagram theme is **Classic** (light).
- The toolbar has one **Theme** button.
- The dialog has three tabs: **App**, **Diagram** and **Custom**.
- **App** and **Diagram** present their themes as a searchable gallery of large cards. Each card shows a full miniature app or ERD preview plus the theme name and mode/badge.
- **Custom** is a two-pane workbench: searchable theme library plus live preview and editor.
- The Custom editor groups colours and geometry into collapsible sections.
- **App** selects one of the bundled application themes.
- **Diagram** applies a bundled or custom diagram theme to the document.
- **Custom** imports, exports, saves, removes and edits user diagram themes.
- App and diagram themes are independent: changing one never changes the other.
- Theme scope follows `theme-system.md`: diagram content and diagram manipulation
  use the diagram theme; app chrome, the minimap, zoom controls, popups and
  modals use the app theme.
- A newer diagram-theme revision shows a non-blocking update banner.
- Theme updates are manual; **Keep current** leaves the YAML untouched.
- Diagram themes also expose the connection-halo colour and width.

## Canvas

- Pan: left, middle or right mouse drag on empty canvas, or scroll.
- The add menu opens on **double-click** over empty canvas and is clamped above the status bar. Right-click does not open it.
- Box select: `Ctrl/Cmd+drag` on empty canvas.
- Zoom: wheel, or `Ctrl/Cmd` + wheel depending on browser.
- Keyboard zoom: `Ctrl/Cmd++`, `Ctrl/Cmd+-` and `Ctrl/Cmd+0` (100%).
- Touchpad pinch zooms only the diagram. The browser blocks page zoom; the
  Linux shell disables WebKitGTK's native page zoom and forwards the gesture to
  the canvas.
- Zoom in, zoom out, reset to 100% and fit view live together in the React
  Flow controls at the bottom-left. The toolbar no longer has a separate
  fit-view button.
- Infinite coordinates: no node bounds.
- Selection box is enabled on left drag over empty canvas.

## Accessibility

- Controls are real HTML buttons where possible.
- Dialogs use Radix focus management.
- React Flow supplies keyboard focus for nodes.
- Canvas keyboard navigation is limited; an outline/tree view is a future improvement.
