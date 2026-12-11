# Legacy Editor — Visual Logic Reference

> **Purpose.** This document describes the behaviour of the **legacy editor** in `app-legacy/` (`src/`) at version `2.2.22`. It is a product/UX reference for the offline rewrite in `app/`. It is not an API reference and it is not a description of the new editor.
>
> **Source of truth.** The legacy code is in `app-legacy/src/components/editor`, `app-legacy/src/actions`, `app-legacy/src/reducers/components.js`, `app-legacy/src/global/constants.js` and `app-legacy/src/global/utils.jsx`. The screenshot below shows the published editor.

![Legacy ERD Maker editor](../../assets/readMe_images/editor.png)

## 1. Mental model

The editor is a direct-manipulation ERD canvas. The user places **entities**, **relationships**, **attributes**, **extensions** and **labels** on a fixed canvas. Lines are not independent objects: they are derived from the semantic links between those elements. Moving an element changes the geometry of its lines but never changes the logical model.

The diagram is an Extended Entity–Relationship model:

| Concept | Meaning |
|---|---|
| Entity | A thing with identity. Can be regular, weak or associative. |
| Relationship | An association between entities. Can be identifying/weak. |
| Attribute | A property of an entity, relationship or another attribute. |
| Extension | A specialization or union of entities. |
| Label | A free text note. |
| Connection | A relationship-to-entity link with cardinality and role. |

## 2. Workspace anatomy

```text
┌──────────────────────────────────────────────────────────────────────┐
│ Toolbar: logo · save status · Save · Import/Export · title · New ... │
├──────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  Scrollable stage (2560 × 1412)                                      │
│                                                                      │
│      [entity]───────[relationship]───────[entity]                    │
│          │                                                           │
│      (attribute)                                    ┌──────────────┐ │
│                                                     │ side panel   │ │
│                                                     │ properties   │ │
│                                                     └──────────────┘ │
└──────────────────────────────────────────────────────────────────────┘
```

### 2.1 Toolbar

The toolbar is 60 px tall and contains:

- Logo link to the home page.
- Save icon group with a coloured background and tooltip (saving status / last save time).
- Save button, enabled only when saving is allowed.
- Import/Export menu.
- Editable diagram title (maximum 17 characters).
- **New Entity**, **New Relationship** and **New Label** buttons.
- **Clear Diagram** (hold for 3 seconds), shown only when the user cannot save to the cloud.
- Burger menu on small screens.

### 2.2 Canvas

- Fixed logical size: **2560 × 1412**.
- Scrolled inside a viewport equal to the window width and `100vh - 60px`.
- No zoom and no pan. The canvas is larger than the screen and the user scrolls.
- White background; the document itself has no grid.
- All coordinates are absolute canvas coordinates.
- Elements are clamped to the stage bounds with an 8 px margin.

### 2.3 Side panel

The properties panel is a sidebar, not a popup.

- Opens when an element is selected.
- Positioned on the right or left of the selected element, depending on available screen space.
- Width depends on the viewport: 25/30 vw on desktop, 40/50 vw on tablets, 100 vw on phones.
- Has a close button.
- Shows different forms for entity, relationship, attribute, extension and label.
- Closes when the user deselects, presses the close button, or clicks empty canvas.

### 2.4 Save feedback

- A coloured save icon shows “saving”, “saved” or “not able to save”.
- The tooltip shows a short status and the time of the last save.
- A warning strip tells users to press **Save** before leaving the editor.
- There is autosave in the cloud version, but the UI still asks for a manual save.

## 3. Element catalogue

### 3.1 Entity

| Property | Value |
|---|---|
| Shape | Rectangle; the associative variant adds an inscribed diamond |
| Fill | `#ffdd91` (classic theme) |
| Stroke | `#1f2430` (2 px); red when selected |
| Size | 100 × 50 |
| Name | Centred text, up to 80 characters |
| Types | `regular`, `weak`, `associative` |

Visual variants:

- **Regular:** a single rectangle.
- **Weak:** a rectangle with an inner rectangle, offset by 10 px.
- **Associative:** a rectangle with an inscribed diamond; the outer rectangle remains the entity boundary, and the diamond marks that the entity also behaves like a relationship.

Interaction:

- Click/tap selects it; the side panel opens.
- Drag moves it. Its child attributes move by the same delta.
- Connections from relationships stretch to it.
- It can have attributes and extensions.
- Deleting it also removes its attributes, extensions, connections and extension references (the UI dispatches those cleanup actions).

New entities spawn near the centre of the current viewport.

### 3.2 Relationship

| Property | Value |
|---|---|
| Shape | Diamond |
| Fill | `#94dfea` |
| Stroke | `#1f2430` (2 px); red when selected |
| Size | 120 × 70 (60 × 35 from centre to vertex) |
| Name | Centred text, up to 80 characters |
| Types | regular / identifying (weak) |

Visual variants:

- **Regular:** a diamond.
- **Weak/identifying:** a diamond with an inner diamond.

Interaction:

- Click/tap selects it.
- Drag moves it; its attribute children move with it.
- It can have attributes.
- It owns up to **5 connections** to entities.
- Connections are edited from the side panel: entity, min cardinality, max cardinality, role, exact min/max.
- Deleting it removes its attributes and connections and decrements the connected entities’ connection counts.

### 3.3 Attribute

| Property | Value |
|---|---|
| Shape | Ellipse |
| Fill | `#ff9b8e` |
| Stroke | `#1f2430` (2 px); red when selected |
| Size | 100 × 54 (50 × 27 radii) |
| Name | Centred text, up to 80 characters |
| Parent | An entity, a relationship or another attribute |

Visual flags:

| Flag | Visual effect |
|---|---|
| Unique | Text underlined. In a weak entity the underline becomes a dashed separate line. |
| Multivalued | A second, inner ellipse. |
| Optional | The line to the parent is dashed. |
| Composite | The name is wrapped in parentheses. It may have child attributes. |
| Derived | The ellipse outline is dashed. |

Interaction:

- Click/tap selects it.
- Drag moves it; its child attributes move with it.
- A line connects it to its parent. The line has no arrowhead.
- It can be added from an entity, a relationship or a composite attribute.
- Deleting it removes its child attributes.

New attributes spawn at a random angle around their parent at a radius of about 110 px, then are clamped to the stage.

### 3.4 Extension

| Property | Value |
|---|---|
| Shape | Circle |
| Fill | White |
| Stroke | `#1f2430` (2 px); red when selected |
| Radius | 20 px |
| Parent | An entity |
| Types | Specialization (`specialize`) or union (`union`) |

Visual semantics:

- **Specialization:** the circle shows `d` for disjoint or `o` for overlap.
- **Union:** the circle shows `U`.
- **Participation:** partial = thin line; total = thick line with a white inner line.
- **Cardinality:** disjoint / overlap, shown inside the circle.
- **Children:** up to 30 entities connected to the circle.
- **Parent line:** connects the circle to the parent entity.
- **Child lines:** connect the circle to each child entity.
- **Splines:** specialization and union draw a small curved marker at the midpoint of the relevant line.

Interaction:

- Click/tap selects it.
- Drag moves it; child entities do not move automatically.
- The side panel lets the user change type, participation, cardinality and child entities.
- Deleting it removes its connections and references.

### 3.5 Label

| Property | Value |
|---|---|
| Shape | White box, border only when selected |
| Text | Up to 200 characters |
| Default size | 150 × 40 |
| Minimum size | 40 × 40 |
| Maximum size | 400 × 400 |

Interaction:

- Click/tap selects it; the border becomes visible.
- Drag moves it.
- A red corner handle resizes it.
- The side panel edits its text.
- It has no semantic connections; it is purely visual.

### 3.6 Connection

A connection belongs to a relationship and points to an entity.

| Property | Values |
|---|---|
| Entity | Any entity not yet connected to this relationship |
| Minimum | Undefined, zero, one |
| Maximum | Undefined, one, many |
| Role | Free text, up to 15 characters in the side panel |
| Exact min | Free text, up to 7 characters |
| Exact max | Free text, up to 7 characters |

Visual notation:

- The line is drawn from the relationship centre to the nearest free anchor on the entity.
- **Minimum zero:** a small circle near the entity.
- **Minimum one:** a short perpendicular bar.
- **Maximum one:** a second perpendicular bar.
- **Maximum many:** a crow’s foot with three lines.
- **Role / exact values:** white tag at the midpoint of the line.

Each entity has **8 anchor points** (top, top-right, right, bottom-right, bottom, bottom-left, left, top-left). The editor greedily picks the nearest free anchor for each connection. An entity cannot have more than **8 connections**.

## 4. Interaction model

### 4.1 Selection

```mermaid
flowchart LR
  Click[Click / tap element] --> Select[Red outline + side panel]
  ClickEmpty[Click empty canvas] --> Deselect[Close side panel]
  Close[Close button] --> Deselect
```

- Only one element can be selected at a time in the legacy editor.
- Selection is global state (`selector.current`).
- The selected element gets a red stroke/outline.
- The side panel chooses the form based on `selector.current.type`.

### 4.2 Dragging

- Every element except the side panel can be dragged.
- Dragging updates the element position on every `dragMove`.
- Entity, relationship and attribute drags also move their child attributes.
- On drag end, all elements are clamped inside the stage.
- Lines are re-derived on every render, so they follow the elements.
- There is no multi-selection and no modifier to move neighbours.

### 4.3 Touch

- `onTap` selects.
- `onTouchStart` / `onTouchMove` are used by the label resize handle.
- The side panel adapts to mobile width.
- The page itself is scrollable on small screens; the canvas remains fixed in logical size.

### 4.4 Creation flows

```mermaid
flowchart TD
  Toolbar[New Entity / Relationship / Label] --> Spawn[Create at viewport centre]
  SidepanelEntity[Entity properties] --> AddAttribute[New Attribute]
  SidepanelEntity --> AddExtension[Extend]
  SidepanelRelationship[Relationship properties] --> AddConnection[Add Connection]
  SidepanelRelationship --> AddAttribute
  SidepanelAttribute[Composite attribute properties] --> AddChild[New Attribute]
```

- Toolbar buttons create entities, relationships and labels at the visible centre.
- Attributes and extensions are created from the selected element’s side panel.
- A relationship connection is created from the relationship side panel by choosing an entity.
- There is no drag-to-connect interaction in the legacy editor.

### 4.5 Editing

- Name changes are immediate; each keystroke updates Redux and the canvas.
- Type changes are immediate radio buttons/checkboxes.
- Attribute flags are checkboxes and update the visual shape immediately.
- Extension settings are selects.
- Connection settings are selects and text inputs.
- Deleting is immediate; there is no undo.

### 4.6 Clearing

- **Clear Diagram** is only shown when cloud saving is unavailable (guest or limit reached).
- The user must press and hold for **3 seconds**.
- It resets components and metadata.

## 5. Persistence and user flows

### 5.1 Guest

- The user can enter the editor without an account.
- The document lives in Redux and is mirrored to `localStorage` on every state change.
- No cloud autosave.
- The user can export `.erdm` files and JPG images (server-side file codec; image is local).
- Refreshing the page restores the local state.

### 5.2 Logged-in user

```mermaid
sequenceDiagram
  participant U as User
  participant UI as Editor
  participant API as Backend
  U->>UI: Open a diagram from profile
  UI->>API: POST /diagram/getdiagram
  API-->>UI: components + meta
  UI->>UI: makeCompatible + reposition
  UI->>API: POST /diagram/savediagram every savePeriod
  API-->>UI: id / status
```

- The profile lists cloud diagrams.
- Opening a diagram sets `activeDiagramId` and navigates to `/editor`.
- The editor fetches the diagram after mount.
- The autosave interval starts only after `diagramFetched` is true.
- Saving sends the entire document (`components` + `meta`).
- If the diagram is new, the server returns the new id and the client stores it.
- Opening an existing diagram and importing a file does **not** clear `activeDiagramId`; the next save can overwrite the diagram with the imported content.

### 5.3 Import / export

- **Export file:** sends the document to `/diagram/exportdiagram`, receives a token, downloads it as `.erdm`.
- **Import file:** reads a `.erdm` file with `FileReader`, sends the raw text to `/diagram/importdiagram`, gets `{ meta, components }`, resets the editor and applies it.
- **Export image:** copies the Konva canvas into a hidden canvas, crops to the bounding box of used elements and downloads a JPG.
- The image export crops unused/blank space and includes only the diagram content, not the toolbar or side panel.
- There is no selected-elements-only image export in the legacy editor; the new app adds it.

## 6. Visual states and feedback

| State | Feedback |
|---|---|
| Selected | Red stroke/outline; side panel opens. |
| Hovered | No persistent hover state; the cursor changes on draggable elements. |
| Dragging | Element follows the pointer; children move with entity/relationship/attribute. |
| Out of bounds | Position is clamped to the stage. |
| Saving | Save icon blue. |
| Saved | Save icon green and last-save time. |
| Save failed | Save icon red with a warning. |
| Selection panel open | Side panel visible on the left or right. |
| Empty canvas | No special empty state; the canvas is blank. |

## 7. Limits and quirks

- Fixed canvas: **2560 × 1412**, no zoom/pan.
- Maximum **8 connections per entity**.
- Maximum **5 connections per relationship**.
- Maximum **30 child entities per extension**.
- Maximum name length: **80** characters.
- Title maximum: **17** characters.
- Label text maximum: **200** characters.
- No multi-selection.
- No undo/redo.
- No copy/paste.
- No keyboard shortcuts for editing.
- No auto-layout.
- No grid or snapping.
- No real infinite canvas.
- The editor uses the DOM (`.stage` scroll position, `window.innerWidth`) inside reducers to place new elements.
- `DELETE_RELATIONSHIP` mutates entity objects from the previous Redux state instead of producing new objects.
- The side panel can cover the canvas and the selected element.
- The fixed canvas is not centred automatically on large screens.
- The save warning is shown even when autosave is active.
- The editor exports only JPG; no SVG/PDF.

## 8. Glossary

| Term | Meaning in the UI |
|---|---|
| ERD | Entity–Relationship Diagram; the product and UI term used by the rewrite. |
| EER | Extended Entity–Relationship model; the legacy UI also used this term for its extended shapes. |
| Entity | Rectangle element that represents a thing. |
| Weak entity | Entity with an inner rectangle; depends on an identifying relationship. |
| Associative entity | Entity drawn as a rectangle with an inscribed diamond; it also acts as a relationship. |
| Relationship | Diamond that connects entities. |
| Identifying relationship | Weak relationship, drawn with an inner diamond. |
| Attribute | Ellipse attached to an entity/relationship/attribute. |
| Composite attribute | Attribute with child attributes; name in parentheses. |
| Multivalued attribute | Attribute with a double ellipse. |
| Derived attribute | Attribute with a dashed ellipse. |
| Optional attribute | Attribute whose connector is dashed. |
| Extension | Circle that groups entities through specialization or union. |
| Participation | Partial/total line style for extensions. |
| Cardinality | Disjoint/overlap for extensions; min/max for connections. |
| Anchor | One of the 8 points where a relationship line meets an entity. |
| Label | Free text box with no semantic meaning. |

## 9. What the rewrite should preserve

- The ERD notation and the meaning of every shape and symbol.
- The direct-manipulation feel: select → edit → canvas updates immediately.
- Contextual properties for the selected element.
- The classic visual language as the default theme.
- The creation flows (toolbar for top-level elements, properties for attributes/extensions/connections).
- Image export that crops unused space.

## 10. What the rewrite intentionally changes

- Infinite canvas with zoom/pan instead of a fixed 2560 × 1412 stage.
- Popup inspector on double-click instead of a side panel.
- Multi-selection and modifier-based neighbour dragging.
- Undo/redo.
- Local YAML documents and a code source panel.
- CSS-variable themes stored in the diagram.
- Local image export with an option for selected elements only.
- No backend, no login, no cloud storage.
