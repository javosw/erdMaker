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
| Label | Rectangle | `#ffffff` | transparent until selected |

The gradients are vertical and subtle. The `Classic Compact` theme uses flat legacy colours (`#ffdd91`, `#94dfea`, `#ff9b8e`).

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
| Specialization/union | Small curved marker near the midpoint of the relevant line |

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
