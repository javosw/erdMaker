# Visual Language

The rewrite keeps the EER notation of the legacy editor. The default app theme is **Office**, a formal blue/slate workspace, and the default diagram theme is **Classic**, with the flat legacy palette, sharp corners and compact padding. The Aero pair remains available for glossy application chrome. All colours and visual geometry are CSS variables.

## Shapes

| Element | Shape | Default fill | Default stroke |
|---|---|---|---|
| Entity | Rectangle | `#ffdd91` | `#1f2430` |
| Weak entity | Rectangle + inner rectangle | `#ffdd91` | `#1f2430` |
| Associative entity | Rectangle with an inscribed diamond | `#ffdd91` | `#1f2430` |
| Relationship | Diamond | `#94dfea` | `#1f2430` |
| Identifying relationship | Diamond + inner diamond | `#94dfea` | `#1f2430` |
| Attribute | Ellipse | `#ff9b8e` | `#1f2430` |
| Extension | Circle | `#ffffff` | `#1f2430` |
| Label | Rectangle | `#ffffff` | `#1f2430` |

The associative-entity diamond is inscribed so its corners touch the four sides of the outer rectangle. Accent lines belong to the application chrome, not to the inside of diagram shapes.

Selection uses the theme’s `selection` token. In Classic it is `#d62839`. Selected nodes also paint a slightly thicker border, which keeps selection visible in the pure **Monochrome** pair where the normal and selection strokes are both black or both white.

The **Office** diagram pair keeps the semantic mapping with stronger borders
and solid fills: blue entities, amber relationships, violet attributes and
green extensions. Its dark canvas is `#0f172a` rather than pure black. **Joy**
is available as an app-only palette. **Classic Dark** keeps the legacy
flat hue mapping on a `#111318` canvas with bright strokes.

Two additional families are available in light/dark pairs:

- **Monochrome** uses only `#000000` and `#ffffff`, with no grays and no
  texture.
- **Grayscale** uses neutral tonal steps with stronger separation and a subtle grain texture.

Textures never introduce extra colours: they are drawn with the theme's edge or
node-stroke colour at `textureStrength` opacity. The `paper` texture kind
remains available for user-authored themes even though the bundled Paper and
Colored Paper families were removed. See `theme-system.md`.

The minimap frame inherits the app theme border, radius and shadow. Its
background, mask and viewport-border colours are app theme tokens, and the
viewport border always keeps a legible contrast against the minimap surface.

Labels use the theme’s `labelStroke` token and the same node border width as the
other EER shapes. A selected label paints its bottom-right corner with the
theme’s `labelResizeFill` and `labelResizeSize` tokens instead of showing eight
separate handles. The wedge is painted in node units, so it shrinks and grows
with the label when the canvas zooms instead of staying at a fixed screen size.

## Attribute decorations

| Flag | Decoration |
|---|---|
| Unique | Underlined name |
| Unique in a weak entity (partial key) | Dashed underline and **Partially Unique** in the inspector |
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
