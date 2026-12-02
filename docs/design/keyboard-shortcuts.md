# Keyboard shortcuts

`Ctrl/Cmd` means **Control** on Windows/Linux and **Command** on macOS.

Undo, delete, escape and zoom shortcuts are ignored while a text field has focus.
File shortcuts remain global. Delete and zoom are also ignored while a modal
dialog is open.

## Explicitly requested shortcuts

These are the shortcuts and gestures that were explicitly requested during the
rewrite. The request IDs refer to `docs/requests/modification-requests.md`.

| Request | Shortcut or gesture | Action |
|---|---|---|
| S-02 / S-16 | `Ctrl/Cmd+drag` on empty canvas | Draw a box selection. |
| S-16 | `Ctrl/Cmd+click` | Add or remove a node from the selection. |
| S-16 | Left-drag empty canvas | Pan the diagram. |
| S-05 / S-11 | `Shift+drag` | Move the coherent attribute cluster. |
| C-19 | `Delete` / `Backspace` | Delete the selected connection. The same keys delete selected nodes. |
| D-08 | `Ctrl/Cmd+wheel` or touchpad pinch | Zoom only the diagram and block page zoom. This is a gesture, not a keyboard shortcut. |

The drag modifiers above reflect the current build. T-59 swapped box selection
to `Ctrl/Cmd+drag` and the coherent attribute-cluster drag to `Shift+drag`.

## Additional implemented shortcuts

| Area | Shortcut | Action |
|---|---|---|
| File | `Ctrl/Cmd+N` | New document. |
| File | `Ctrl/Cmd+O` | Open a YAML document. |
| File | `Ctrl/Cmd+S` | Save. |
| File | `Ctrl/Cmd+Shift+S` | Save as. |
| History | `Ctrl/Cmd+Z` | Undo. |
| History | `Ctrl/Cmd+Shift+Z` | Redo. |
| History | `Ctrl/Cmd+Y` | Redo (alternative). |
| Editing | `Delete` / `Backspace` | Delete selected nodes or the selected connection, including extension-child connections. |
| Editing | `Enter` | Commit the current field. |
| Editing | `Escape` | Revert the current field, clear selection or close a popup. |
| Selection | `Escape` | Clear the selection when the canvas has focus. |
| View | `Ctrl/Cmd++` | Zoom in. |
| View | `Ctrl/Cmd+-` | Zoom out. |
| View | `Ctrl/Cmd+0` | Reset zoom to 100%. |

## Canvas gestures

| Gesture | Action |
|---|---|
| Double-click empty canvas | Open the add menu for an entity, relationship or label. |
| Double-click an element | Open its inspector. |
| Double-click a relationship-to-entity or extension-child line | Open the connection details popup. |
| Drag empty canvas | Pan the diagram. |
| Wheel | Zoom the diagram. |
| Right-click canvas | No add menu. The right-click add action was removed. |

## Removed shortcuts

- `Shift+click` is not a multi-select shortcut. It selects only the clicked
  node; Shift remains reserved for box selection.
- `Ctrl/Cmd+Shift+click` is not a separate multi-select shortcut. It behaves
  like a normal click.
- `Alt+click` is not a supported multi-selection shortcut. React Flow's hidden
  Alt modifier was disabled so the selection model matches the documentation.
