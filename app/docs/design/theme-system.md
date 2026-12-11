# Theme System

The rewrite separates **app themes** from **diagram themes**. Both are compact by design, and both are plain data that maps to CSS variables.

## 1. Two scopes

| Scope | Controls | Stored in |
|---|---|---|
| **App theme** | Toolbar, panels, menus, dialogs, status bar, spacing, radii, accent lines, UI font | `localStorage` (`erdmaker.themes.v1`) |
| **Diagram theme** | Entity/relationship/attribute/extension colours, gradients, node borders, radii, padding, line widths, diagram font | The YAML document (`meta.theme`) |

The diagram theme is a **snapshot** inside the document. The app theme is a global preference.

### Scope boundary

Theme ownership follows three layers:

| Layer | Examples | Theme |
|---|---|---|
| **Diagram content** | Entities, relationships, attributes, extensions, labels, connection lines, cardinalities, relationship connection labels | Diagram |
| **Diagram manipulation** | Canvas background, grid, texture, selection and hover halos, selection box, label resize grip, connection preview, node-added pulse | Diagram |
| **App chrome** | Toolbar, File/Help/Theme buttons, status bar, minimap, zoom controls, inspector popup, connection popup, canvas add menu, dialogs, toasts | App |

The minimap is app chrome: it navigates the viewport and does not edit diagram
elements, so it uses `uiMinimap*` tokens and never the diagram-theme node fills.
Popups, menus and modals are app chrome even when they edit a diagram element.
Relationship connection labels are diagram content because they are painted as
part of a connection.

## 2. Files

```text
app/src/themes/
├── app/
│   ├── aero-compact.json
│   ├── aero-compact-dark.json
│   ├── aero-flow.json
│   ├── aero-flow-dark.json
│   ├── lagoon-flat.json
│   ├── lagoon-flat-dark.json
│   ├── pop-flat.json
│   ├── pop-flat-dark.json
│   ├── monochrome.json
│   ├── monochrome-dark.json
│   ├── grayscale.json
│   ├── grayscale-dark.json
│   ├── joy.json
│   ├── joy-dark.json
│   ├── office.json
│   └── office-dark.json
├── diagram/
│   ├── candy-flat.json
│   ├── candy-flat-dark.json
│   ├── classic.json
│   ├── classic-dark.json
│   ├── corporate.json
│   ├── corporate-dark.json
│   ├── halogen.json
│   ├── halogen-dark.json
│   ├── monochrome.json
│   ├── monochrome-dark.json
│   ├── grayscale.json
│   ├── grayscale-dark.json
│   ├── office.json
│   └── office-dark.json
├── schema.ts
└── registry.ts
```

`registry.ts` loads every `*.json` with `import.meta.glob` and validates it with Zod. Adding a bundled theme is just adding a JSON file and rebuilding; no registry code change.

## 3. Theme file format

```json
{
  "version": 1,
  "scope": "diagram",
  "id": "classic",
  "name": "Classic",
  "tokens": {
    "revision": 8,
    "canvas": "#ffffff",
    "canvasTexture": "none",
    "nodeTexture": "none",
    "textureStrength": 0.14,
    "entityFill": "#ffdd91",
    "relationshipFill": "#94dfea",
    "attributeFill": "#ff9b8e",
    "labelFill": "#ffffff",
    "labelStroke": "#475569",
    "labelResizeFill": "#d62839",
    "labelResizeSize": 16,
    "labelScrollbarWidth": 6,
    "labelScrollbarThumb": "#94a3b8",
    "labelScrollbarTrack": "#f1f5f9",
    "nodeRadius": 0,
    "nodeBorderWidth": 2,
    "nodePadding": 4,
    "edgeWidth": 2,
    "fontSize": 12
  }
}
```

The runtime theme is `{ id, name, ...tokens }`. The YAML document stores that full flat object, which makes it self-contained.

## 4. Compact constraints

The schema enforces compact values:

| Token | Range |
|---|---|
| App radius | 0–2 px |
| App border width | 0.5–2 px |
| App accent line | 0–3 px |
| App toolbar height | 40–56 px |
| App control height | 24–32 px |
| App spacing | 2–12 px |
| Diagram node radius | 0–2 px |
| Diagram node border | 0.5–3 px |
| Diagram connection halo | 1–6 px |
| Diagram node padding | 2–8 px |
| Diagram label padding | 2–10 px |
| Diagram label resize corner | 8–28 px |
| Diagram texture strength | 0–0.30 |
| Diagram edge width | 0.5–3 px |
| Diagram font size | 10–16 px |

No bundled theme uses large radii or expansive spacing. User themes are validated against the same limits, so they cannot break the compact layout.

## 5. App theme tokens

- `mode`: light/dark for native controls and CodeMirror.
- Background: `uiBackground`, `uiBackgroundTop`, `uiBackgroundBottom`.
- Panels: `uiPanel`, `uiPanelTop`, `uiPanelBottom`, `uiPanelBlur`.
- Surface: `uiTexture` (`none` or `flow` for the Frutiger-Aero chrome wash).
- Text: `uiText`, `uiMuted`.
- Lines: `uiBorder`, `uiAccentLine`.
- Accent: `uiAccent`, `uiAccentText`.
- Danger: `uiDanger`, `uiDangerText`, `uiDangerHover`, `uiDangerBorder`. Popup **Delete** buttons and error toasts use these tokens; popup **Delete** buttons span the popup content width.
- Success: `uiSuccess` paints the success-toast accent.
- Minimap: `uiMinimapBackground`, `uiMinimapBorder`, `uiMinimapBorderWidth`, `uiMinimapRadius`, `uiMinimapShadow`, `uiMinimapNode`, `uiMinimapNodeRadius`, `uiMinimapMask`, `uiMinimapViewport`, `uiMinimapViewportWidth`.
- Metrics: `uiRadius`, `uiBorderWidth`, `uiAccentLineWidth`, `uiToolbarHeight`, `uiControlHeight`, `uiSpaceXs/Sm/Md`, `uiFontSize`, `uiFontFamily`.

Mapped to `--ui-*` variables by `appThemeToCssVars`.

### Minimap

The minimap is part of the app chrome, not the diagram snapshot:

- the frame uses `uiMinimapBorder`, `uiMinimapBorderWidth`, `uiMinimapRadius` and `uiMinimapShadow`;
- `uiMinimapBackground` paints the minimap surface;
- every diagram node is drawn with the single `uiMinimapNode` colour, never the diagram-theme node fills; `uiMinimapNodeRadius` controls their corner radius;
- `uiMinimapMask` dims the area outside the viewport rectangle;
- `uiMinimapViewport` and `uiMinimapViewportWidth` control the viewport rectangle.

Every app theme must keep `uiMinimapNode` and `uiMinimapViewport` at a contrast
ratio of at least 3:1 against `uiMinimapBackground` (and the viewport against the
effective masked surface). The `smoke:minimap` test verifies the single node
colour, the frame tokens and the contrast for the default and Aero dark themes.

## 6. Diagram theme tokens

- Surface: `canvas`, `grid`, `canvasTexture`, `nodeTexture`, `textureStrength`.
- Elements: `entityFill/Alt/Stroke/Text`, `relationshipFill/Alt/Stroke`, `attributeFill/Alt/Stroke`, `extensionFill/Alt/Stroke`, `labelFill/Stroke/Text`, `labelResizeFill/Size`, `labelScrollbarWidth/Thumb/Track`, `selection`, `selectionBoxStroke/Width`, `connectionHalo`, `edge`, `edgeSelected`, `accentLine`.
- Geometry: `nodeRadius`, `nodeBorderWidth`, `connectionHaloWidth`, `nodePadding`, `labelRadius`, `labelPadding`, `edgeWidth`, `edgeSelectedWidth`, `cardinalityScale`.
- `connectionHalo` and `connectionHaloWidth` style node hover rings and the band around deletable relationship and extension-child lines.
- Typography: `fontSize`, `fontFamily`, `fontWeight`.

Label scrollbars use `labelScrollbarWidth`, `labelScrollbarThumb` and
`labelScrollbarTrack`. The label renders fixed square rails with the same width and thumb colour at
rest and on hover, which avoids layout or cue changes in small labels.

Relationship connection labels use `labelFill`, `labelText`, `labelRadius`,
horizontal `labelPadding`, `fontFamily` and `fontWeight`, with a
connection-label font size derived from `fontSize`. Popups, menus and modals that edit diagram content are
app chrome, not diagram surfaces.

Mapped to `--erd-*` variables by `diagramThemeToCssVars` and consumed by SVG/CSS.

### Surface textures

`canvasTexture` and `nodeTexture` accept `none`, `paper` or `grain`.
`textureStrength` is the ink opacity (0–0.30), so a texture always inherits the
theme's own foreground colour instead of introducing new colours. The canvas
texture is painted by `.canvas-texture` above React Flow's background SVG and
below the node renderer. Node textures use SVG `<pattern>` paint servers, which
also survive the PNG export. Labels and the theme preview use the same texture
as an inline SVG data URL.

The pure **Monochrome** pair deliberately uses `none` and a strength of `0`,
so it contains only `#000000` and `#ffffff`. **Grayscale** uses `grain`. The
`paper` texture kind remains available for user-authored themes even though the
bundled Paper and Colored Paper families were removed. The paper tile is made
of short, seeded fibres and specks rather than long waves, so it reads as paper
at normal zoom and stays legible behind text.

### Canvas painting

The React Flow `Background` SVG must receive `bgColor={document.meta.theme.canvas}`.
Without it, React Flow 13 falls back to
`--xy-background-color-default: light-dark(transparent, #141414)`, which paints
`#141414` over the diagram in a dark OS colour scheme. The app theme must never
be used for this prop. See [`app-legacy/docs/analysis/dark-mode-canvas.md`](../../../app-legacy/docs/analysis/dark-mode-canvas.md).

The export captures `.react-flow__viewport`, which is inside the background SVG
but outside the canvas texture layer. `exportDiagramImage` therefore captures
the viewport with a transparent background and composites the final PNG: theme
canvas colour first, the repeating texture tile second, and the captured nodes
on top. This keeps textured exports identical to the on-screen canvas.

## 7. Bundled themes

The app ships sixteen app themes and fourteen diagram themes: the Aero and
Aero Flow app pairs, the Joy, Pop and Lagoon app pairs; the
Office, Monochrome and Grayscale pairs in both scopes; and the Candy,
Classic, Corporate and Halogen diagram pairs.

**Office** is the default app theme. It uses a formal blue/slate palette, solid
panels, 1.5 px borders, no blur and 48 px compact chrome. **Office Dark** uses a
black-tone neutral background at the same intensity as before. The **Aero**
light/dark pair remains available for the glossy glass look.

**Classic** is the default diagram theme. It restores the flat legacy palette
(`#ffdd91` entities, `#94dfea` relationships and `#ff9b8e` attributes) with
sharp corners, thin border shades derived from each coloured shape fill and
short internal padding. **Classic Dark** keeps the same flat semantics on a
`#111318` canvas with brighter tints of those fill hues.
Users can still import or build additional diagram themes in the Custom tab.

### Additional pairs

| Scope | Pair | Character |
|---|---|---|
| App | **Pop** / **Pop Dark** | Flat cream/plum chrome with pink, violet and amber accents |
| App | **Aero Flow** / **Aero Flow Dark** | Glossy cyan, white and lime Frutiger-Aero chrome with the `flow` texture wash and blurred panels |
| App | **Lagoon** / **Lagoon Dark** | Flat mint, teal and blue-green chrome |
| Diagram | **Candy** / **Candy Dark** | Pastel amber, cyan, rose and lavender shapes |
| Diagram | **Corporate** / **Corporate Dark** | Restrained corporate blue and slate, flat fills, black dark canvas |
| Diagram | **Halogen** / **Halogen Dark** | Warm ivory, burgundy and gold palette, flat fills, black dark canvas |

### Joy and Office pairs

- **Joy** is an app-only light/dark pair and uses saturated, clearly different
  hues for a lively workspace.
- **Office** ships for both app and diagram themes with a formal
  office/technical palette: entities blue, relationships amber, attributes
  violet and extensions green.

The diagram Office pair uses zero radius, 2 px borders, 2.5 px lines,
700-weight labels and a `#101010` black-tone dark canvas, never pure black, so light
strokes and labels remain readable. Both app pairs use solid panels (no blur).

### Semantic diagram colours

| Element | Office |
|---|---|
| Entity | Blue |
| Relationship | Amber |
| Attribute | Violet |
| Extension | Green/slate |
| Label | Neutral surface |

The semantic hue is kept across the light/dark pair; only the fill lightness,
stroke brightness and text colour change. This keeps the meaning of each shape
stable when switching appearances.

### Monochrome and grayscale families

| Family | Light / dark ids | Palette | Texture |
|---|---|---|---|
| **Monochrome** | `monochrome`, `monochrome-dark` | Only `#000000` and `#ffffff`; no gray tokens | None |
| **Grayscale** | `grayscale`, `grayscale-dark` | Distinct neutral tonal steps per shape with strong separation | `grain` |

Both scopes ship both families. In the diagram scope the grain is visible on
the canvas, the ERD shapes and the labels; the app themes use the same neutral
palette without adding texture to the chrome. Selected nodes use a slightly
thicker border, which keeps the pure monochrome pair distinguishable
without introducing a gray or a colour.

Existing app theme stores from before the rename are migrated to **Office** (or
**Office Dark** when the previous dark pair was active); **Classic** is the
default for new diagrams. User-imported diagram themes are preserved and
receive the `labelStroke` fallback when needed. Existing embedded diagram
snapshots keep their original theme until the user explicitly applies a library
theme.

## 7.1 Theme revisions and updates

Each theme has a `revision` number. The diagram YAML stores the full snapshot, including its revision.

- The app **never** updates a diagram theme automatically, neither when opening a file nor when saving.
- If the library has a newer revision of the same theme id, the editor shows a non-blocking banner:
  **“Theme update available”** with **Apply update** and **Keep current**.
- Applying is explicit and undoable. The diagram then stores the new revision and tokens.
- If the library theme is removed, the diagram still renders from its embedded snapshot. The banner offers **Use default theme** (Classic) and **Save to my themes**.
- If the embedded tokens differ from the library at the same revision, the banner calls it a customized theme and offers **Save as theme** or **Reset to library**.

The toolbar exposes one **Theme** button. The dialog has three tabs:

- **App** — bundled application themes only.
- **Diagram** — every available diagram theme, with a `bundled` or `custom` badge.
- **Custom** — import, export, save, remove and edit user diagram themes.

The **App** and **Diagram** tabs use a searchable gallery of large cards. Every
card shows a full app-chrome or ERD preview plus the theme name and
mode/badge. Clicking a card applies it immediately. The **Custom** tab keeps a
two-pane workbench: a searchable theme library on the left and a live preview
plus actions/editor on the right.
The diagram editor groups tokens into Canvas, Entity, Relationship, Attribute,
Extension, Lines/labels/halo, Surface texture and Geometry sections. The dialog
opens on the Diagram tab. Selecting an app theme never changes the diagram
theme, and selecting a diagram theme never changes the app theme.

## 8. Importing and exporting diagram themes

- **Export current** downloads `<theme-id>.erd-theme.json`.
- **Import theme** accepts a `.erd-theme.json` file, validates it, adds it to the user's local theme library and applies it to the current document.
- **Save current** lets the user name the current diagram theme and store it in their library.
- **Remove** deletes a user theme from the library. Bundled themes cannot be removed.
- The **Custom** tab also lists every saved user theme with its own remove button.
- App theme files are bundled; the user selects them but does not import them.

## 9. Diagram vs theme file: no conflict

The diagram YAML includes the full theme snapshot. The separate `.erd-theme.json` is a reusable template.

- Exporting the diagram keeps the exact look.
- Exporting the theme separately lets the user reuse it elsewhere.
- Importing a theme applies it explicitly to the current document.
- Changing a theme file later does not change existing documents.
- If a theme is missing from the library, the diagram still renders from its embedded snapshot.

Node positions never change when a theme is applied. Themes only change visual geometry (border, radius, padding, font, colours), not layout metrics such as node width/height.

## 10. Adding a bundled theme

1. Copy an existing JSON file in `app/src/themes/app` or `app/src/themes/diagram`.
2. Change `id`, `name` and tokens.
3. Keep metrics within the compact ranges.
4. Run `npm test` to validate the schema.
5. Run `npm run dev` and open **Theme**.
6. Optionally add it as the default in `registry.ts`.

## 11. Image export

The PNG exporter uses the diagram theme’s `canvas` as background and the node/edge tokens for the rendering. Exporting the whole diagram or only the selected elements preserves the current theme.
