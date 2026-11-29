# Theme System

The rewrite separates **app themes** from **diagram themes**. Both are compact by design, and both are plain data that maps to CSS variables.

## 1. Two scopes

| Scope | Controls | Stored in |
|---|---|---|
| **App theme** | Toolbar, panels, menus, dialogs, status bar, spacing, radii, accent lines, UI font | `localStorage` (`erdmaker.themes.v1`) |
| **Diagram theme** | Entity/relationship/attribute/extension colours, gradients, node borders, radii, padding, line widths, diagram font | The YAML document (`meta.theme`) |

The diagram theme is a **snapshot** inside the document. The app theme is a global preference.

## 2. Files

```text
app/src/themes/
├── app/
│   ├── aero-compact.json
│   ├── aero-compact-dark.json
│   ├── classic-compact.json
│   └── paper-compact.json
├── diagram/
│   ├── aero-compact.json
│   ├── aero-compact-dark.json
│   ├── classic-compact.json
│   ├── paper-compact.json
│   └── mono-compact.json
├── schema.ts
└── registry.ts
```

`registry.ts` loads every `*.json` with `import.meta.glob` and validates it with Zod. Adding a bundled theme is just adding a JSON file and rebuilding; no registry code change.

## 3. Theme file format

```json
{
  "version": 1,
  "scope": "diagram",
  "id": "aero-compact-dark",
  "name": "Aero Compact Dark",
  "tokens": {
    "canvas": "#0e1c22",
    "entityFill": "#3b3418",
    "entityFillAlt": "#5c4c1f",
    "nodeRadius": 0,
    "nodeBorderWidth": 1.5,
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
| Diagram node padding | 2–8 px |
| Diagram label padding | 2–10 px |
| Diagram edge width | 0.5–3 px |
| Diagram font size | 10–16 px |

No bundled theme uses large radii or expansive spacing. User themes are validated against the same limits, so they cannot break the compact layout.

## 5. App theme tokens

- `mode`: light/dark for native controls and CodeMirror.
- Background: `uiBackground`, `uiBackgroundTop`, `uiBackgroundBottom`.
- Panels: `uiPanel`, `uiPanelTop`, `uiPanelBottom`, `uiPanelBlur`.
- Text: `uiText`, `uiMuted`.
- Lines: `uiBorder`, `uiAccentLine`.
- Accent: `uiAccent`, `uiAccentText`.
- Metrics: `uiRadius`, `uiBorderWidth`, `uiAccentLineWidth`, `uiToolbarHeight`, `uiControlHeight`, `uiSpaceXs/Sm/Md`, `uiFontSize`, `uiFontFamily`.

Mapped to `--ui-*` variables by `appThemeToCssVars`.

## 6. Diagram theme tokens

- Surface: `canvas`, `grid`.
- Elements: `entityFill/Alt/Stroke/Text`, `relationshipFill/Alt/Stroke`, `attributeFill/Alt/Stroke`, `extensionFill/Alt/Stroke`, `labelFill/Text`, `selection`, `edge`, `edgeSelected`, `accentLine`.
- Geometry: `nodeRadius`, `nodeBorderWidth`, `nodePadding`, `labelRadius`, `labelPadding`, `edgeWidth`, `edgeSelectedWidth`, `cardinalityScale`.
- Typography: `fontSize`, `fontFamily`, `fontWeight`.

Mapped to `--erd-*` variables by `diagramThemeToCssVars` and consumed by SVG/CSS.

## 7. Aero Compact

The default app and diagram theme is **Aero Compact**:

- glossy light gradients;
- cyan/teal accent lines;
- glassy panels with a light blur;
- sharp corners (`radius: 0`);
- 4–8 px spacing;
- 48 px toolbar, 28 px controls;
- diagram elements with a subtle vertical gradient;
- thin, dark strokes;
- short internal padding.

**Aero Compact Dark** mirrors the same metrics with a dark glass palette.

## 8. Importing and exporting diagram themes

- **Export current** downloads `<theme-id>.erd-theme.json`.
- **Import theme** accepts a `.erd-theme.json` file, validates it, adds it to the user's local theme library and applies it to the current document.
- **Save current** lets the user name the current diagram theme and store it in their library.
- **Remove** deletes a user theme from the library. Bundled themes cannot be removed.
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

1. Copy an existing JSON file in `src/themes/app` or `src/themes/diagram`.
2. Change `id`, `name` and tokens.
3. Keep metrics within the compact ranges.
4. Run `npm test` to validate the schema.
5. Run `npm run dev` and open **Theme**.
6. Optionally add it as the default in `registry.ts`.

## 11. Image export

The PNG exporter uses the diagram theme’s `canvas` as background and the node/edge tokens for the rendering. Exporting the whole diagram or only the selected elements preserves the current theme.
