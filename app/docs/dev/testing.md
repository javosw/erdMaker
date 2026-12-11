# Testing

## Unit tests

```bash
cd app
npm test
```

Locations: `app/src/domain/*.test.ts` and `app/src/themes/themes.test.ts`.

Covered:

- The full syntax showcase in `app/examples/full-syntax-showcase.erd.yaml`: every node kind, attribute flag, extension state, label mode, connection cardinality and side option.
- Connection label text/background contrast in every bundled diagram theme.
- YAML round-trip of the sample diagram.
- Empty document round-trip.
- IDs, positions, flags, extension children and connections.
- Canonical serialisation stability.
- Dangling-reference rejection.
- Next-ID generation.
- Cascade deletion of attributes and extensions.
- Direct-neighbour computation.
- Bundled app/diagram theme loading.
- Aero/Aero Dark, Aero Flow/Aero Flow Dark, Joy, Pop, Lagoon, Office, Monochrome and Grayscale, plus Candy, Classic, Corporate and Halogen for diagrams.
- Office light is the default app theme; Classic light is the default diagram theme.
- The Monochrome pair uses only `#000000` and `#ffffff`.
- Grayscale uses neutral grays with stronger tonal separation, grain and solid fills with no gradient.
- Every app theme keeps the minimap viewport border and single node colour at 3:1 contrast.
- Every app theme keeps popup Delete text at 4.5:1 contrast.
- Compact metric constraints on every bundled theme.
- Diagram theme file round-trip.
- Invalid theme rejection.
- Old theme migration preserving colours.
- Theme revision update detection: current, update available, embedded, modified.
- Saving a diagram after a library revision bump preserves the embedded revision and tokens.
- Manual apply becomes current.
- Manual connection sides survive YAML round-trip.
- Duplicate connection ids and relationship/entity pairs are rejected.
- Duplicate extension children and an extension parent used as a child are rejected.
- Attribute parent cycles are rejected and descendant traversal terminates.

## Browser smoke tests

Start the dev server first:

```bash
cd app
npm run dev:server
```

Then:

```bash
cd app
npm run smoke
npm run smoke:neighbors
npm run smoke:export
npm run smoke:export-full
npm run smoke:theme
npm run smoke:theme-matrix
npm run smoke:minimap
npm run smoke:theme-reset
npm run smoke:dark-canvas
npm run smoke:default-theme
npm run smoke:extension-placement
npm run smoke:label
npm run smoke:pinch
npm run smoke:halo
npm run smoke:inspector
npm run smoke:inspector-bottom
npm run smoke:notation
npm run smoke:connection
npm run smoke:help
npm run smoke:extension-connection
```

`npm run smoke` covers:

- boot and title,
- the welcome card title, three-step quick start, absence of the former illustration and no repository link,
- the top-bar wordmark without an app icon or repository link,
- add entity/relationship through the double-click add menu and attribute through the inspector,
- relationship inspector,
- connection creation,
- multi-selection with Ctrl/Cmd+click,
- node drag and undo,
- no Source button in the top bar,
- the source dialog opening from **File → Edit YAML source…** and containing YAML,
- theme switch to Dark,
- whole-diagram PNG download,
- reload and localStorage recovery.

`npm run smoke:neighbors` covers:

- connection and attribute creation,
- entity and relationship attributes, including a nested composite attribute,
- `Shift+drag` of an entity moving only its attribute cluster,
- `Shift+drag` of a relationship moving only its attributes,
- connected entities/relationships staying put,
- undo restoring the cluster.

`npm run smoke:export` covers:

- an entity selected alone with an attribute and a labelled connection nearby,
- no edge, label, attribute or selection-colour pixels in that export,
- a selected entity plus relationship with its role and cardinality,
- normal node borders and included connection labels,
- a selected label without its selection border or resize wedge,
- a selected connection exporting both endpoints,
- the fixed 48 px export margin,
- the editor selection surviving every export.

`npm run smoke:export-full` covers:

- a whole-diagram export while three nodes are selected,
- a relationship connection with an edge halo path in the diagram,
- no selection-colour pixels in the PNG,
- no node or connection-halo pixels in the PNG,
- the editor selection surviving the export.

`npm run smoke:inspector` covers:

- inspector double-click,
- draggable popup header,
- the add button confirming for one 240 ms pulse,
- a new attribute opening in its own inspector,
- the new element's name field being focused and fully selected,
- no **Duplicate** button in the inspector,
- the Theme dialog and diagram theme selection.

`npm run smoke:theme` covers:

- exactly one Theme button,
- App, Diagram and Custom tabs,
- the modal opening on Diagram,
- app theme changes not affecting the diagram theme,
- diagram theme changes not affecting the app theme,
- import/export/save controls in the Custom tab,
- label border and label resize corner fields in the Custom editor,
- canvas/node texture selectors and the canvas texture CSS variable,
- theme search and live preview,
- the Custom tab's two-pane workbench layout,
- a canvas colour edit repainting the real React Flow surface,
- switching from a dark/custom canvas back to Classic repainting the canvas,
- Joy (app) and Office (app/diagram) applying independently in their scopes,
- the App and Diagram tabs rendering description-free card galleries with full previews,
- sixteen app theme cards and fourteen diagram theme cards.

`npm run smoke:theme-matrix` covers:

- every bundled app theme applying its expected `--ui-background-top`,
- every bundled diagram theme applying its expected canvas colour and repainting `.react-flow`,
- every diagram theme exposing a 2 px node border and a 6 px scrollbar width with thumb/track tokens,
- every app theme exposing `--ui-success`,
- app and diagram scopes remaining independent for every pair,
- the sixteen app themes and fourteen diagram themes, including the Office app default and Classic diagram default.

`npm run smoke:minimap` covers:

- the minimap frame using `uiMinimapBorder`, `uiMinimapBorderWidth` and `uiMinimapRadius`,
- `uiMinimapBackground`, `uiMinimapNode`, `uiMinimapMask`, `uiMinimapViewport` and `uiMinimapViewportWidth` reaching the SVG,
- every diagram node using the same `uiMinimapNode` fill,
- 3:1 node and viewport-border contrasts against the minimap and the masked surface,
- the tokens updating when switching to Aero Dark.

`npm run smoke:inspector-bottom` covers:

- a relationship inspector opened near the bottom edge,
- the popup clamping its bottom edge above the status bar,
- scrolling to the bottom controls,
- re-clamping above the status bar after a viewport resize.

`npm run smoke:theme-reset` covers:

- a document with an embedded legacy black theme,
- the embedded-theme banner and its **Use default theme** action,
- the canvas repainting white and persisting after reload.

`npm run smoke:dark-canvas` runs Chromium with `colorScheme: "dark"` and covers:

- Classic starting on a white `.react-flow__background` SVG,
- a dark diagram theme painting its own canvas,
- app theme changes not altering the diagram canvas,
- returning to Classic restoring white,
- the light Grayscale canvas token.

This test exists because the default light colour scheme hid the React Flow
`light-dark()` background overlay. See
[`app-legacy/docs/analysis/dark-mode-canvas.md`](../../../app-legacy/docs/analysis/dark-mode-canvas.md).

`npm run smoke:default-theme` covers:

- a fresh install starting on Office Light,
- migration of a version-0 theme store from an older app theme.

`npm run smoke:extension-placement` covers:

- the first child attribute above the parent,
- the first extension at the next 45° radial slot,
- the second extension at the next clockwise slot,
- a new extension starting with no type, an empty circle and **Select Type** without participation, cardinality or child controls.

`npm run smoke:label` covers:

- a new label of exactly 150 × 40 px with its `<New>` text focused and selected,
- themeable square scrollbar tokens and a 6 px default width,
- live resize from the bottom-right handle,
- undo after a resize,
- vertical overflow with wrapped text,
- horizontal overflow when wrapping is disabled,
- vertical wheel scrolling over unwrapped multiline text and over its rail,
- the vertical wheel using 25% of the horizontal reference sensitivity,
- scrollbar rails sitting flush against the label border,
- a centred selection halo with equal margins on every label edge,
- the label border and background painting above the halo so the ring never covers the border,
- wheel scrolling inside the label without panning the canvas,
- the resize wedge shrinking with the label and staying inside it after zoom out.

`npm run smoke:pinch` covers:

- `user-select: none` on the canvas (WebKitGTK selection-flash guard),
- the `__erdPinchZoom` canvas bridge,
- blocking `Ctrl+wheel` page zoom outside the canvas,
- `Shift+click`, `Alt+click` and `Ctrl/Cmd+Shift+click` no longer creating a multi-selection,
- the attribute hover halo appearing on mouse-over,
- `Ctrl/Cmd+drag` box selection using the diagram-theme selection-box tokens with a visible contrast, every selected element keeping its halo lit (including attributes and labels), and the hidden duplicate selection rectangle,
- a plain left drag panning the diagram instead of drawing a selection box.

`npm run smoke:halo` covers:

- shape-aware halo handles replacing the old dots,
- hover halos with square corners and miter joins,
- relationship/entity connection via the halo border,
- valid target halos during a drag,
- extension-to-entity child creation,
- the add button confirming in place without adding a pill,
- the 240 ms add pulse on the new extension,
- the new extension inspector opening after that pulse,
- the rectangle-plus-diamond associative entity,
- the halo being hidden while the export class is active.

`npm run smoke:connection` covers:

- selecting a relationship ↔ entity connection with the diagram theme's
  `edgeSelected` colour,
- the status bar showing **1 connection selected** and its delete hint,
- the connection halo appearing on hover and while selected using the diagram theme color and exactly the same computed stroke width as node halos,
- relationship labels using the diagram label padding, radius, font family and font weight,
- the popup accent using the app accent token, and the popup Delete button inheriting the app danger tokens and spanning the popup,
- double-clicking the connection without changing zoom,
- the connection popup showing relationship, entity, min, max, role, exact
  values and both side selectors,
- deleting through the popup button and the `Delete` key,
- undo restoring the deleted connection,
- the **1:1** control returning the viewport to 100%,
- `Ctrl/Cmd++`, `Ctrl/Cmd+-` and `Ctrl/Cmd+0` zooming and resetting the canvas.

`npm run smoke:extension-connection` covers:

- the extension-child line halo appearing on hover and while selected,
- selecting an extension-child line through its direct double-click popup,
- the popup showing parent entity, child entity, specialization type,
  participation and cardinality,
- deleting the child with the popup button,
- undo restoring the child,
- Delete removing the selected extension-child connection and undo restoring it.

`npm run smoke:help` covers:

- the Help menu opening the instructions, shortcuts and about tabs,
- the redesigned About tab using the app icon and its GitHub repository link with source-code context,
- About product facts, ERD notation and the technology list,
- Delete being ignored while a modal dialog is open,
- right-click no longer opening the canvas add menu,
- double-click on empty canvas opening the add menu.

`npm run smoke:notation` covers:

- the legacy **New Entity / New Relationship / New Label** canvas menu labels,
- the double-click add menu staying above the status bar,
- a minimum-zero connection drawing a circle only,
- a zero-to-one connection drawing a circle and one bar,
- a zero-to-many connection drawing a circle and a crow's foot,
- a unique attribute under a weak entity rendering a dashed **Partially Unique** underline,
- unchecking **Composite** deleting child attributes and undo restoring them,
- **Add Attribute to Parent** creating a sibling and opening its inspector,
- new attributes opening their inspector with the `<New>` name focused and selected,
- the legacy **Type**, **Identifying**, **New Attribute**, **Extend**, **Select an Entity** and **Add Connection** microcopy.

## WebKitGTK rendering check

Chromium does not reproduce the selection flash. The fix was verified against
WebKitGTK (the AppImage engine) by loading the production build and recording a
box selection at 30 fps. Before the fix the canvas turned blue for several
frames; with `user-select: none` it stays stable.
Repeat this check after changing canvas selection code.

## YAML performance

```bash
cd app
npm run bench:yaml                 # 100, 500, 1000 and 5000 nodes
npm run bench:yaml -- 500 5000
```

The benchmark is described in `app/docs/dev/yaml-performance.md`. It measures raw
YAML parsing, import, export, formatting and the first visual mapping. Import is
YAML-bound; use it before and after changes to the codec or `flowMapping`.

## Manual checks

Use the checklist in `app/docs/design/parity-checklist.md`.

## Future automation

- Add Playwright visual snapshots for each node kind and flag combination.
- Add an accessibility audit (axe-core).
- Add a CI workflow that runs typecheck, unit tests and browser smoke tests.
- Add a Tauri packaging smoke test that launches the AppImage.
- Add browser tests for the theme update banner and inspector drag.
- Add a repeatable WebKitGTK screenshot check for the selection flash.
- Add visual snapshots for Aero and Aero Dark.
- Add fuzz/property tests for YAML parser robustness.
