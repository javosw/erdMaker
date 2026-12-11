# Visual Language

The rewrite keeps the ERD notation of the legacy editor. **ERD** is the product and UI term for the diagrams; **EER** is reserved for the extended model when the distinction matters. The default app theme is **Office**, a formal blue/slate workspace, and the default diagram theme is **Classic**, with the flat legacy palette, sharp corners and compact padding. The Aero pair remains available for glossy application chrome. All colours and visual geometry are CSS variables.

## Shapes

| Element | Shape | Default fill | Default stroke |
|---|---|---|---|
| Entity | Rectangle | `#ffdd91` | `#8a5a00` |
| Weak entity | Rectangle + inner rectangle | `#ffdd91` | `#8a5a00` |
| Associative entity | Rectangle with an inscribed diamond | `#ffdd91` | `#8a5a00` |
| Relationship | Diamond | `#94dfea` | `#155e75` |
| Identifying relationship | Diamond + inner diamond | `#94dfea` | `#155e75` |
| Attribute | Ellipse | `#ff9b8e` | `#7f1d1d` |
| Extension | Circle | `#ffffff` | `#475569` |
| Label | Rectangle | `#ffffff` | `#475569` |

The associative-entity diamond is inscribed so its corners touch the four sides of the outer rectangle. Accent lines belong to the application chrome, not to the inside of diagram shapes.

## Element sizes

Current ERD elements use a per-shape scale over the legacy dimensions: the
entity uses the 1.05× scale, while relationships, attributes and extensions
keep the 1.20× scale. New labels keep the legacy 150 × 40 initial size (1.00×).

| Element | Legacy | Current | Factor |
| --- | ---: | ---: | ---: |
| Entity | 100 × 50 | **105 × 52.5** | **1.05×** |
| Relationship | 120 × 70 | **144 × 84** | **1.20×** |
| Attribute | 100 × 54 | **120 × 64.8** | **1.20×** |
| Extension | 40 × 40 | **48 × 48** | **1.20×** |
| Label | 150 × 40 | **150 × 40** | **1.00×** |

The legacy relationship stores 60 × 35 half-extents and the attribute stores
50 × 27 radii, so the table uses their full bounding boxes. Every diagram theme
uses a 2 px node border; inner double shapes also use 2 px. Selected nodes keep
that 2 px border when the selection colour differs from the normal stroke.
Monochrome keeps a slightly thicker selected outline because its selection
colour is the same as the normal stroke.

Classic derives each coloured node border from its fill: a darker shade of the same hue with at least 4.5:1 contrast. Labels use the same neutral slate border as extensions. Classic Dark mirrors the rule with a brighter tint on its dark fills.

Selection uses the theme’s `selection` token. In Classic it is `#d62839`. Selected nodes also paint a slightly thicker border, which keeps selection visible in the pure **Monochrome** pair where the normal and selection strokes are both black or both white. The drag selection box uses `selectionBoxStroke` and `selectionBoxWidth`; every bundled theme keeps its border at least 3:1 against the canvas.

The **Office** diagram pair keeps the semantic mapping with stronger borders
and solid fills: blue entities, amber relationships, violet attributes and
green extensions. Its dark canvas is `#101010` rather than pure black. **Joy**
is available as an app-only palette. **Classic Dark** keeps the legacy
flat hue mapping on a `#111318` canvas with bright strokes.

Additional app families are **Pop**, **Aero Flow** and **Lagoon**.
Additional diagram families are **Candy**, **Corporate** and **Halogen**. All are available in light/dark pairs.
**Monochrome** uses only `#000000` and `#ffffff`, with no grays and no texture;
**Grayscale** assigns distinct neutral tonal steps to entities, relationships,
attributes and extensions, with strong separation and a subtle grain texture.

Textures never introduce extra colours: they are drawn with the theme's edge or
node-stroke colour at `textureStrength` opacity. The `paper` texture kind
remains available for user-authored themes even though the bundled Paper and
Colored Paper families were removed. See `theme-system.md`.

The minimap frame, node colour, background, mask and viewport border are app
theme tokens. Diagram nodes are deliberately rendered with one themeable colour
instead of their individual diagram fills. The viewport border and node colour
always keep a legible contrast against the minimap surface.

Labels use the theme’s `labelStroke` token and the same node border width as the
other ERD shapes. A selected label paints its bottom-right corner with the
theme’s `labelResizeFill` and `labelResizeSize` tokens instead of showing eight
separate handles. The wedge is painted in node units, so it shrinks and grows
with the label when the canvas zooms instead of staying at a fixed screen size.

Label scrollbars are theme tokens: `labelScrollbarWidth`, `labelScrollbarThumb`
and `labelScrollbarTrack`. The default is a fixed 6 px square rail rendered by
the label itself, so it does not change size or colour on hover. Rails sit
against the inner label border; the theme `labelPadding` is applied inside the
text area instead of leaving a gap around the rails. The border and background
are painted on an inner label surface above the selection halo, so the halo
sits outside the border exactly like the other shapes.

Connection role labels use the diagram `labelText` on `labelFill`; every
bundled diagram theme keeps at least 4.5:1 contrast for that pair. They also use
the diagram `labelPadding` horizontally, `labelRadius`, font family and font
weight, so the app theme never changes their geometry or typography.

Theme ownership follows the same boundary: diagram content and diagram
manipulation use the diagram theme; app chrome, the minimap, zoom controls,
popups and modals use the app theme. The minimap is navigation chrome, not
diagram content.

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
| Unset | Empty circle until a type is chosen |
| Specialization, disjoint | `d` inside the circle |
| Specialization, overlap | `o` inside the circle |
| Union | `U` inside the circle |
| Total participation | Thick parent line with a canvas-coloured inner line |
| Partial participation | Thin parent line |
| Specialization | Small curved marker at the midpoint of each child line |
| Union | Small curved marker at the midpoint of the parent line |

The marker is perpendicular to the line and uses the theme edge colour/width.
The extension circle is 48 px, i.e. 1.20× the legacy 40 px circle.

## Connection halo

Entities, relationships and extensions expose a connection halo. Attributes
and labels show the same halo only while selected:

- visible on hover, while the element is selected, and during a connection;
- valid targets light up in the theme `connectionHalo` colour;
- the halo follows the actual shape, not the rectangular bounding box;
- width is theme-controlled (`connectionHaloWidth`);
- square corners and sharp joins on every diagram theme;
- hidden in PNG export;
- the interior remains selectable/draggable.

Deletable relationship and extension-child lines reuse the same
`connectionHalo` and `connectionHaloWidth` tokens as a solid band around the
line on hover and while selected. The stroke width is exactly the node-halo
`connectionHaloWidth`, so every selectable element in a theme uses the same
halo width. Attribute, extension-parent and label links do not show it. It is
hidden from PNG exports.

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
