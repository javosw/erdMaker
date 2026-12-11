# Theme Authoring

There are two kinds of themes: **app themes** and **diagram themes**.

## What belongs to each theme

Choose the theme by ownership, not by proximity:

- **Diagram theme:** diagram content (entities, relationships, attributes,
  extensions, labels, connections, cardinalities and relationship connection
  labels) and diagram manipulation (canvas background, grid, texture, selection
  and hover halos, selection box, label resize grip, connection preview and the
  node-added pulse).
- **App theme:** editor chrome and navigation (toolbar, File/Help/Theme buttons,
  status bar, minimap, zoom controls, inspector popup, connection popup, canvas
  add menu, dialogs and toasts).

Do not use `--ui-*` inside a diagram element or `--erd-*` inside app chrome.
The minimap is app chrome: it navigates the viewport and never edits diagram
elements. Popups, menus and modals are app chrome even when they edit a diagram
element.

## App theme

Location: `app/src/themes/app/<id>.json`.

App themes are bundled with the application. A user can select them but cannot import them at runtime. The default is `office`.

Required shape:

```json
{
  "version": 1,
  "scope": "app",
  "id": "my-app-theme",
  "name": "My App Theme",
  "tokens": {
    "mode": "light",
    "uiBackground": "#e9f8fc",
    "uiBackgroundTop": "#f4fdff",
    "uiBackgroundBottom": "#dff3fa",
    "uiPanel": "#ffffff",
    "uiPanelTop": "rgba(255,255,255,0.94)",
    "uiPanelBottom": "rgba(235,250,255,0.88)",
    "uiText": "#10313a",
    "uiMuted": "#5b7a84",
    "uiBorder": "#a9dce8",
    "uiAccent": "#0891b2",
    "uiAccentText": "#ffffff",
    "uiAccentLine": "#7dd3e5",
    "uiDanger": "#dc2626",
    "uiDangerText": "#ffffff",
    "uiDangerHover": "#b91c1c",
    "uiDangerBorder": "#991b1b",
    "uiSuccess": "#15803d",
    "uiMinimapBackground": "#ffffff",
    "uiMinimapBorder": "#a9dce8",
    "uiMinimapBorderWidth": 1,
    "uiMinimapRadius": 0,
    "uiMinimapShadow": "#10313a",
    "uiMinimapNode": "#0891b2",
    "uiMinimapNodeRadius": 0,
    "uiMinimapMask": "rgba(16,49,58,0.18)",
    "uiMinimapViewport": "#0e7490",
    "uiMinimapViewportWidth": 2,
    "uiRadius": 0,
    "uiBorderWidth": 1,
    "uiAccentLineWidth": 1,
    "uiToolbarHeight": 48,
    "uiControlHeight": 28,
    "uiSpaceXs": 4,
    "uiSpaceSm": 6,
    "uiSpaceMd": 8,
    "uiFontSize": 12,
    "uiFontFamily": "\"Inter\", \"Segoe UI\", sans-serif",
    "uiPanelBlur": 10,
    "uiTexture": "none"
  }
}
```

### Minimap tokens

The minimap is fully app-themed:

- `uiMinimapBackground`: minimap surface.
- `uiMinimapBorder`, `uiMinimapBorderWidth`, `uiMinimapRadius` and `uiMinimapShadow`: frame.
- `uiMinimapNode` and `uiMinimapNodeRadius`: the single colour and corner radius used for every diagram node; diagram-theme node fills are ignored here.
- `uiMinimapMask`: dim overlay outside the viewport rectangle.
- `uiMinimapViewport` and `uiMinimapViewportWidth`: viewport rectangle.

Keep `uiMinimapNode` and `uiMinimapViewport` at 3:1 contrast or better against
`uiMinimapBackground` (and the viewport against the effective masked surface).
`smoke:minimap` checks the single node colour, frame tokens and computed colours.

Popup **Delete** buttons use `uiDanger`, `uiDangerText`, `uiDangerHover` and
`uiDangerBorder`, and are stretched to the popup content width. Error toasts use
`uiDanger`; success toasts use `uiSuccess`.

## Diagram theme

Location for bundled themes: `app/src/themes/diagram/<id>.json`. The bundled diagram themes are **Classic**, **Office**, **Candy**, **Corporate**, **Halogen**, and the **Monochrome** and **Grayscale** light/dark families; users can import additional themes at runtime. The `paper` texture kind remains available for user themes. **Classic Light** is the default for new documents; the app default is **Office Light**.

```json
{
  "version": 1,
  "scope": "diagram",
  "id": "my-diagram-theme",
  "name": "My Diagram Theme",
  "tokens": {
    "revision": 8,
    "canvas": "#ffffff",
    "grid": "#e5e9f0",
    "canvasTexture": "none",
    "nodeTexture": "none",
    "textureStrength": 0.14,
    "entityFill": "#ffdd91",
    "entityFillAlt": "#ffdd91",
    "entityStroke": "#8a5a00",
    "entityText": "#1f2430",
    "relationshipFill": "#94dfea",
    "relationshipFillAlt": "#94dfea",
    "relationshipStroke": "#155e75",
    "attributeFill": "#ff9b8e",
    "attributeFillAlt": "#ff9b8e",
    "attributeStroke": "#7f1d1d",
    "extensionFill": "#ffffff",
    "extensionFillAlt": "#ffffff",
    "extensionStroke": "#475569",
    "edge": "#252b36",
    "edgeSelected": "#2563eb",
    "labelFill": "#ffffff",
    "labelStroke": "#475569",
    "labelText": "#1f2430",
    "labelResizeFill": "#d62839",
    "labelResizeSize": 16,
    "labelScrollbarWidth": 6,
    "labelScrollbarThumb": "#94a3b8",
    "labelScrollbarTrack": "#f1f5f9",
    "selection": "#d62839",
    "selectionBoxStroke": "#d62839",
    "selectionBoxWidth": 2,
    "connectionHalo": "#2563eb",
    "accentLine": "#93c5fd",
    "nodeRadius": 0,
    "nodeBorderWidth": 2,
    "connectionHaloWidth": 4,
    "nodePadding": 4,
    "labelRadius": 0,
    "labelPadding": 6,
    "edgeWidth": 2,
    "edgeSelectedWidth": 2.5,
    "cardinalityScale": 1,
    "fontSize": 12,
    "fontFamily": "\"Inter\", \"Segoe UI\", sans-serif",
    "fontWeight": 600
  }
}
```

### Textures

- `canvasTexture` and `nodeTexture`: `none`, `paper` or `grain`.
- `textureStrength`: ink opacity from `0` to `0.30`.

The texture colour is derived from the theme's `edge` token on the canvas and
from each shape's stroke token on nodes, so textures never add an independent
palette. Use `none` for pure high-contrast themes. The **Monochrome** pair
must contain only `#000000` and `#ffffff`; the unit tests enforce that.

## Revisions

Every theme has an integer `revision`. Bump it whenever the visual tokens change in a way users should be able to adopt.

- Existing diagrams keep their embedded snapshot.
- A newer library revision produces a manual “Theme update available” banner.
- The editor never applies it automatically.
- Tests in `app/src/themes/themes.test.ts` verify that saving a diagram after a library revision bump preserves the document revision and tokens.

## Validation

The schema in `app/src/themes/schema.ts` enforces compact values:

- radii 0–2 px;
- spacing 2–12 px;
- node padding 2–8 px;
- label padding 2–10 px;
- label resize corner 8–28 px;
- texture strength 0–0.30;
- node border 0.5–3 px;
- edge width 0.5–3 px;
- font size 10–16 px.

Invalid files are rejected and listed in the UI error.

## Adding a bundled theme

1. Add the JSON file to `app/src/themes/app/` or `app/src/themes/diagram/`.
2. Run `npm run typecheck` and `npm test`.
3. Run `npm run dev`.
4. Open **Theme** and confirm it appears.
5. Optional: make it the default in `app/src/themes/registry.ts`.

No registry code is needed because `import.meta.glob` loads all JSON files.

## User-imported diagram theme

1. Open **Theme → Diagram theme**.
2. Press **Import theme**.
3. Select a `.erd-theme.json` file.
4. The theme is validated, added to the local library and applied to the current diagram.
5. Use **Save current** to name the current token set as a new user theme.
6. Use **Export current** to obtain a reusable `.erd-theme.json`.

The diagram YAML stores the full theme snapshot. A separate theme file is a template, not a live reference.

## Tests

`app/src/themes/themes.test.ts` checks:

- all bundled app/diagram themes load;
- the Aero and Aero Flow pairs, the Joy, Pop and Lagoon app pairs, the Office/Monochrome/Grayscale pairs and the Candy/Classic/Corporate/Halogen diagram pairs exist;
- Office light is the default app theme and Classic light is the default diagram theme;
- the Monochrome pair contains only `#000000` and `#ffffff`;
- the Grayscale pair uses neutral grays and grain textures;
- every app theme keeps the minimap viewport border at 3:1 contrast;
- every app theme exposes `uiSuccess` and maps it to `--ui-success`;
- every bundled theme respects compact metrics;
- diagram theme file round-trip;
- invalid themes are rejected;
- old diagram themes migrate without losing their colours.
