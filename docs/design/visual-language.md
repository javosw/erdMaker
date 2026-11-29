# Visual Language

The rewrite keeps the EER notation of the legacy editor. The default diagram theme is **Aero Compact**: sharp corners, compact padding, subtle gradients and accent lines. The classic palette remains available as **Classic Compact**. All colours and visual geometry are CSS variables.

## Shapes

| Element | Shape | Default fill | Default stroke |
|---|---|---|---|
| Entity | Rectangle | `#fff6c9` → `#ffd86b` | `#3b351a` |
| Weak entity | Rectangle + inner rectangle | `#fff6c9` → `#ffd86b` | `#3b351a` |
| Associative entity | Diamond | `#fff6c9` → `#ffd86b` | `#3b351a` |
| Relationship | Diamond | `#e5fcff` → `#8fe3f0` | `#153d46` |
| Identifying relationship | Diamond + inner diamond | `#e5fcff` → `#8fe3f0` | `#153d46` |
| Attribute | Ellipse | `#ffe9e3` → `#ff9b8e` | `#5b1f1b` |
| Extension | Circle | `#ffffff` → `#e8fbff` | `#24454c` |
| Associative entity | Rectangle with an inset diamond | Entity gradient | Entity stroke |
| Label | Rectangle | `#ffffff` | transparent until selected |

The gradients are vertical and subtle. The `Classic Compact` theme uses flat legacy colours (`#ffdd91`, `#94dfea`, `#ff9b8e`). Accent lines belong to the application chrome, not to the inside of diagram shapes.

Selection uses the theme’s `selection` token. In Aero Compact it is `#d62839`; Aero Compact Dark uses `#ff6b81`.

## Attribute decorations

| Flag | Decoration |
|---|---|
| Unique | Underlined name |
| Multivalued | Inner ellipse |
| Optional | Dashed connector |
| Composite | Parentheses around the name; may have child attributes |
| Derived | Dashed ellipse |

## Extension decorations

| Concept | Decoration |
|---|---|
| Specialization, disjoint | `d` inside the circle |
| Specialization, overlap | `o` inside the circle |
| Union | `U` inside the circle |
| Total participation | Thick parent line with a canvas-coloured inner line |
| Partial participation | Thin parent line |
| Specialization | Small curved marker at the midpoint of each child line |
| Union | Small curved marker at the midpoint of the parent line |

The marker is perpendicular to the line and uses the theme edge colour/width.
The extension circle keeps its current 56 px size in the rewrite; the legacy
reference used a 40 px circle.

## Connection halo

Entities, relationships and extensions expose a connection halo:

- visible on hover and during a connection;
- valid targets light up in the theme `connectionHalo` colour;
- the halo follows the actual shape, not the rectangular bounding box;
- width is theme-controlled (`connectionHaloWidth`);
- hidden in PNG export;
- the interior remains selectable/draggable.

Attributes keep only an invisible edge anchor because their links are managed
from the inspector.

## Connection decorations

The line runs from the relationship to the entity. Near the entity:

- **Minimum zero:** small circle.
- **Minimum one:** perpendicular bar.
- **Maximum one:** perpendicular bar.
- **Maximum many:** three-line crow’s foot.

Role and exact min/max are rendered in a small canvas-coloured tag at the midpoint.

## Theme tokens

The diagram theme is embedded in the YAML document. See `theme-system.md` for the full token list.

## Parity rule

A new implementation is visually correct when, for the same semantic model:

1. Every element has the same shape and decoration.
2. Every connection has the same cardinality symbols.
3. Selection is clearly visible and does not alter the model.
4. The default theme reproduces the classic colours.
5. Exporting an image crops to used bounds and keeps the theme background.

The detailed checklist is in `parity-checklist.md`.
