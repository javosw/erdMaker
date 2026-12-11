# Visual Parity Checklist

This checklist compares the legacy editor (`app-legacy/src/`) with the offline rewrite (`app/`). “Parity” means the ERD notation and the direct-manipulation feel are preserved; some deliberate UX changes are listed separately.

## Notation

| Item | Legacy | Rewrite | Status |
|---|---|---|---|
| Entity rectangle | Yes | Yes | ✅ |
| Weak entity inner rectangle | Yes | Yes | ✅ |
| Associative entity inscribed diamond | Yes | Yes | ✅ |
| Relationship diamond | Yes | Yes | ✅ |
| Identifying relationship inner diamond | Yes | Yes | ✅ |
| Attribute ellipse | Yes | Yes | ✅ |
| Unique underline | Yes | Yes | ✅ |
| Partial-key dashed underline (weak entity) | Yes | Yes | ✅ |
| Multivalued inner ellipse | Yes | Yes | ✅ |
| Optional dashed connector | Yes | Yes | ✅ |
| Composite parentheses | Yes | Yes | ✅ |
| Derived dashed ellipse | Yes | Yes | ✅ |
| Extension circle | Yes | Yes, with specialization/union splines | ✅ |
| Associative entity | Rectangle + diamond | Rectangle + diamond | ✅ |
| `d` / `o` / `U` | Yes | Yes | ✅ |
| Total participation thick line | Yes | Yes | ✅ |
| Cardinality circle/bar/crow’s foot | Yes | Yes (zero = circle only; one = bar) | ✅ |
| Role/exact tag | Yes | Yes | ✅ |
| Selection outline | Red stroke | Theme selection token | ✅ |
| Label box and resize | Yes | Yes (theme border + triangular grip) | ✅ |
| Shape dimensions | 100 × 50 / 120 × 70 / 100 × 54 / 40 × 40 | Entity 105 × 52.5 (1.05×); relationship 144 × 84, attribute 120 × 64.8 and extension 48 × 48 (1.20×); label 150 × 40 (1.00×) | ✅ |
| Node border width | 2 px | 2 px on every diagram theme | ✅ |

## Interaction

| Item | Legacy | Rewrite | Notes |
|---|---|---|---|
| Single selection | Yes | Yes | |
| Multi-selection | No | Yes | Ctrl/Cmd+click and box selection |
| Drag one element | Yes | Yes | |
| Move attributes with entity | Yes | No by default | Deliberate: `Shift+drag` moves neighbours |
| Move neighbours with modifier | No | Yes | One hop |
| Double-click inspector popup | No | Yes | Replaces the sidebar |
| Undo/redo | No | Yes | Drag grouped |
| Delete key | No | Yes | Ignored while editing text |
| Keyboard shortcuts | No | Yes | New/Open/Save etc. |
| Infinite canvas | No | Yes | React Flow |
| Zoom/pan | No | Yes | |
| Drag-to-connect | No | Yes | Plus inspector fallback |
| Select connection line | No | Yes | Relationship and extension-child lines open a details popup on double-click; Delete removes |
| Zoom reset 100% | No | Yes | **1:1** control |
| Inline label editing | No | No | Inspector textarea |
| Touch support | Partial | React Flow + HTML controls | |

## Persistence

| Item | Legacy | Rewrite |
|---|---|---|
| Guest local document | `localStorage` full store | `localStorage` document + viewport, debounced |
| Cloud save | Yes | Removed |
| Login/profile | Yes | Removed |
| Native file | Server `.erdm` token | Local `.erd.yaml` |
| Code source | No | YAML source panel |
| Image export | Whole canvas, JPG | Whole or selection, PNG, cropped |
| Exact restore | Server snapshot | Lossless YAML + theme + node order |
| Undo history persistence | No | No (session only) |

## Deliberate differences

- Side panel → floating inspector on double-click.
- Fixed canvas → infinite canvas.
- Numeric IDs → stable string IDs.
- Server-owned `.erdm` → local, versioned YAML.
- One selection → multi-selection and neighbour dragging.
- No history → undo/redo.

## Manual test script

1. Add an entity; verify the rectangle, the `<New>` placeholder and the focused/selected name field.
2. Change it to weak; verify inner rectangle.
3. Change it to associative; verify the outer rectangle with the inscribed diamond.
4. Add a relationship; verify diamond.
5. Mark it identifying; verify inner diamond.
6. Add an attribute from the entity; verify the ellipse, its connector and the new attribute inspector with `<New>` selected.
7. Toggle unique/multivalued/composite/derived; verify each decoration.
8. Make an entity weak, add a unique attribute and verify the dashed partial-key underline and the **Partially Unique** label.
9. Add a connection from the relationship; set min zero/one and max one/many; verify symbols.
10. Add an extension; verify its inspector opens after the pulse with **Select Type** and no participation/cardinality or child list; choose specialization/union, then set total/partial; verify circle text, line width and spline marker.
11. Add a label; resize it from edges and corners; verify live dimensions, undo, the 6 px fixed scrollbar rails, no hover resize, and the Wrap text toggle.
12. Select several nodes; drag; verify all move and edges follow.
13. `Shift+drag` a relationship; verify direct entities and attributes move.
14. Undo; verify positions restore in one step.
15. Open **File → Edit YAML source…**; verify YAML; apply; verify canvas.
16. Open Theme; verify the App, Diagram and Custom tabs; switch each scope independently. Confirm App and Diagram use description-free card galleries with full previews, then apply the Monochrome and Grayscale light/dark pairs and verify their textures.
17. Switch app themes; verify the minimap frame, single-colour nodes, background, mask and viewport border follow the app theme and stay legible.
18. `Ctrl/Cmd+drag` a selection box on the Classic canvas; verify the canvas background never flashes and a plain drag pans.
19. Select two nodes and export the whole PNG; verify the image is cropped and contains no selection strokes, resize grips or hover halos.
20. Select two nodes; export selection; verify only those nodes appear, with their normal borders and no selected-node strokes, resize grips, or lines/labels belonging to unselected nodes.
21. Pinch on the touchpad; verify only the diagram zooms.
22. Hover an entity/relationship/extension; drag from its halo to a valid target; verify the target halo and connection.
23. Shift+drag an entity; verify only it and its attributes move.
24. Hover and select deletable connection lines; verify the theme halo. Then inspect the full connection popup, delete it and undo. Repeat with an extension-child specialization line and verify only its child is removed.
25. Zoom in and use the **1:1** control; verify the viewport returns to 100%.
26. Reload; verify the last document and viewport restore.
27. Verify the top bar has a plain wordmark with no app icon or repository link; Welcome shows the compact quick-start steps without an illustration; About shows the product hero, fact cards, technology stack and left-aligned repository link.
