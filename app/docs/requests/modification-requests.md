# Modification Requests

This document consolidates every product, UX, technical, theme, packaging and documentation request made for ERD Maker. Status values:

- **Done** — implemented and covered by the current build.
- **Implemented, pending verification** — code changed but the user should test it in the running app.
- **Pending** — planned, not implemented.
- **Decision needed** — requires a product decision.

## 1. Product scope and platform

| ID | Request | Status | Notes |
|---|---|---|---|
| P-01 | Offline local app | Done | PWA plus Tauri desktop shell; no runtime backend. |
| P-02 | Remove backend and API code | Done | No axios, auth, profile, cloud save or server codec. |
| P-03 | Modern technology stack | Done | React 18, TypeScript, Vite, React Flow, Zustand, Immer, Zod, CodeMirror, Tauri. |
| P-04 | Open-source, free technologies only | Done | See `app/docs/dev/stack.md`. |
| P-05 | Linux executable | Done | AppImage, deb and rpm in `app/release/linux/`. |
| P-06 | Double-click launch | Done | Use the AppImage; the deb creates a desktop entry. |
| P-07 | Executable build instructions | Done | `app/docs/install/linux-executable.md`. |
| P-08 | Keep the legacy editor as reference | Done | Legacy code lives in `app-legacy/`; documented in `app-legacy/docs/analysis/`. |

## 2. Themes and visual system

| ID | Request | Status | Notes |
|---|---|---|---|
| T-01 | Themes controlled by CSS | Done | App and diagram tokens map to CSS variables. |
| T-02 | Separate app theme from diagram theme | Done | App theme in `localStorage`; diagram theme in YAML. |
| T-03 | Theme files for the whole app | Done | `app/src/themes/app/*.json`, loaded by `import.meta.glob`. |
| T-04 | Bundled diagram themes | Done | `app/src/themes/diagram/*.json`. |
| T-05 | User can load their own diagram themes | Done | Import `.erd-theme.json` from the Custom tab of the Theme dialog. |
| T-06 | User can export/remove diagram themes | Done | Export current, save current, remove custom theme. |
| T-07 | App and diagram themes must be compact | Done | Zod enforces compact radii, spacing, padding and border ranges. |
| T-08 | Aero default | Done | Initially the app default; superseded by T-23. The theme is now named Aero. |
| T-09 | Aero Dark | Done | App variant; still available. |
| T-10 | Diagram theme discoverability | Done | One Theme button opens a dialog with App, Diagram and Custom tabs. |
| T-11 | Theme revisioning | Done | Every theme has a `revision`; newer library revisions produce a manual update banner. |
| T-12 | Never update themes automatically | Done | Opening and saving preserve the embedded snapshot; applying is explicit. |
| T-13 | Theme update tests | Done | Tests cover current, update available, embedded, modified and save/reopen behavior. |
| T-14 | Solid theme-aware popups/modals | Done | Theme variables are mirrored on `:root`, so portals inherit the app theme; dialog surfaces are solid and the overlay has no blur. |
| T-15 | Customizable borders, radii, padding and spacing | Done | Visual tokens exposed in the Custom tab theme editor and theme files. |
| T-16 | One theme button and three tabs | Done | Toolbar shows only **Theme**. The dialog has App, Diagram and Custom tabs. |
| T-17 | Custom theme management | Done | The Custom tab imports, exports, saves, removes and edits user diagram themes. |
| T-18 | Themeable connection halo | Done | Diagram themes expose `connectionHalo` and `connectionHaloWidth`; revision 3. |
| T-19 | Theme interface redesign | Done | Two-pane workbench, search, live previews, grouped editor and contextual actions. |
| T-20 | Reduce bundled themes | Superseded | The initial reduced set was Aero/Aero Dark (app) plus Classic (diagram). Later requests added the pairs below. |
| T-21 | High contrast theme pairs | Superseded | Colorful remains an app-only pair; Reserved remains available for app and diagram. The Colorful diagram pair was removed by T-27. |
| T-22 | Classic Dark | Done | Dark legacy diagram palette on a `#111318` canvas with bright strokes. |
| T-23 | Default app theme | Superseded | High Contrast Reserved was the previous fresh-install default. T-29 renames it to Office; Office Light remains the default app theme, while T-32 makes Classic Light the default diagram theme. |
| T-24 | Label resize corner tokens | Done | `labelResizeFill` and `labelResizeSize` are editable from the diagram theme. |
| T-25 | Monochrome, Grayscale, Paper and Colored Paper pairs | Superseded | Monochrome and Grayscale remain in both scopes. The app and diagram Paper/Colored Paper pairs were removed by T-27. |
| T-26 | Token-driven surface textures | Done | `canvasTexture`, `nodeTexture` and `textureStrength`; textures appear on the canvas, ERD nodes, labels, theme previews and PNG exports. The `paper` kind remains available for user themes. |
| T-27 | Trim bundled theme library | Done | Removed app Paper/Colored Paper pairs, diagram Paper/Colored Paper pairs and the diagram High Contrast Colorful pair. At that time the library had ten app themes and eight diagram themes; later theme requests expand it to sixteen app and fourteen diagram themes. |
| T-28 | Themeable minimap | Done | Initial minimap theming: background, mask and viewport border with a 3:1 contrast requirement. T-44 extends it with dedicated frame and single-node tokens. |
| T-29 | Office and Joy theme names + Office default | Done | High Contrast Reserved is now **Office**, High Contrast Colorful is now **Joy**, and Office Light is the default app theme. Old app-theme ids are aliased and migrated. |
| T-30 | Card-based app and diagram theme gallery | Done | App and Diagram tabs use large cards with real previews. The Custom tab keeps the two-pane editor. |
| T-31 | Grayscale without gradients | Done | Both bundled Grayscale diagram themes use equal fill and alternative-fill tokens for every shape, so nodes render as solid surfaces. |
| T-32 | Monochrome and Classic names + Classic diagram default | Done | Black & White becomes **Monochrome** and Classic Compact becomes **Classic** in app/diagram scopes where they exist. Classic Light is the default diagram theme; Office Light remains the app default. Previous ids are aliased and app selections migrate. |
| T-33 | Stronger grayscale contrast | Done | Both Grayscale app and diagram themes now use a wider neutral tonal range; diagram fills remain solid with no gradient. |
| T-34 | Natural theme descriptions | Superseded | Replaced by T-37: theme cards no longer show descriptions. |
| T-35 | Faster add pulse | Done | The node-added animation is now 240 ms instead of 760 ms, and the transient state clears after 320 ms. |
| T-36 | Themeable label scrollbars | Done | `labelScrollbarWidth`, `labelScrollbarThumb` and `labelScrollbarTrack` are diagram-theme tokens. Defaults are 6 px, square and stable on hover. |
| T-37 | Description-free theme cards | Done | Removed every app and diagram card description; cards now show a full live preview, name and mode/badge. |
| T-38 | Label rail placement and vertical wheel | Done | Scrollbar rails sit against the inner label border, text padding moved inside the scroll area, the halo is centred, and unwrapped multiline labels scroll vertically with the wheel. |
| T-39 | Slower vertical label wheel | Done | Vertical wheel travel in labels uses 25% of the horizontal reference pace, on both the text and the rail. |
| T-40 | YAML performance benchmark | Done | `npm run bench:yaml` measures import, export, format and visual mapping; results and remaining edge cases are in `app/docs/dev/yaml-performance.md`. |
| T-41 | Import integrity hardening and visual lookup index | Done | Rejects duplicate connection ids/pairs, duplicate or parent extension children and attribute cycles; `buildFlowNodes`/`buildFlowEdges` use id maps instead of linear searches. |
| T-42 | Additional theme pairs | Done | App: Pop, Aero Flow (flow chrome texture) and Lagoon light/dark. Diagram: Candy, Corporate and Halogen light/dark, all flat-fill and high contrast where requested. |
| T-43 | Themeable diagram selection box | Done | `selectionBoxStroke` and `selectionBoxWidth` are diagram-theme tokens; the drag selection box uses them and is tested for contrast against every canvas. |
| T-44 | Single-colour app-themed minimap | Done | Every minimap node uses one `uiMinimapNode` colour; frame, node, mask and viewport are controlled by app-theme tokens and contrast-checked. |
| T-45 | Themeable full-width popup delete buttons | Done | Inspector and connection popups use `uiDanger`, `uiDangerText`, `uiDangerHover` and `uiDangerBorder`; the Delete button spans the popup content width in every app theme. |
| T-46 | Office Dark black-tone background and library cleanup | Done | App and diagram Office Dark use neutral black-tone surfaces at the same intensity; Executive becomes Halogen and the Cyberpunk/Hacker Tropical pairs are retired. |
| T-47 | Welcome card and app icon | Done | The initial card says Welcome to ERD Maker, links the public repository, and the top bar uses the app icon instead of the ER letters. |
| T-48 | Distinct grayscale tonalities | Done | Diagram Grayscale uses different neutral fill/border steps for entities, relationships, attributes and extensions; light and dark revisions are 8. |
| T-49 | Candy diagram theme name | Done | The diagram pair is named Candy / Candy Dark; theme ids stay candy-flat / candy-flat-dark for compatibility. |
| T-50 | Welcome card restyle | Done | The initial card keeps its title, description, tip and repository link but gains clearer type hierarchy, a themed tip callout, a divider and a themed repository button. |
| T-51 | Diagonal app icon | Done | Replaced the app icon with the selected diagonal relationship/entity/attribute icon, regenerated favicon, PWA and Tauri icon sets, and removed rounding from the toolbar mark. |
| T-52 | Attribute hover halo | Done | Attributes now render the same shape-aware hover halo as entities and relationships while keeping their invisible edge anchor and no connection border. |
| T-53 | Help menu and shortcut reference | Done | A right-side Help menu opens instructions, a keyboard-shortcut matrix and an About panel with the repository link. Shortcuts are documented in `app/docs/design/keyboard-shortcuts.md`. |
| T-54 | Double-click add menu and shortcut cleanup | Done | Empty-canvas double-click opens the add menu; right-click no longer does. Removed the redundant Ctrl/Cmd+Shift+click and hidden Alt+click multi-select paths, added real Ctrl/Cmd +, - and 0 canvas zoom, guarded Delete behind modals and standardised Ctrl/Cmd labels. |
| T-55 | Remove the former slogan | Done | User-facing copy now describes ERD Maker as open-source and offline; the former "-first" slogan was removed from the app and documentation. |
| T-56 | Specialization connection popup | Done | Double-clicking an extension-child line selects it and opens a themed popup with parent entity, child entity, specialization/union type, participation, cardinality and a full-width Delete connection button. Delete/Backspace and undo are supported. |
| T-57 | Single multi-select modifier | Done | Ctrl/Cmd+click is now the only multi-select shortcut. Shift+click, Ctrl/Cmd+Shift+click and Alt+click behave as normal clicks. Box selection moved to Ctrl/Cmd+drag in T-59. |
| T-58 | Connection line halos | Done | Deletable relationship and extension-child lines show a theme-styled `connectionHalo` band on hover and while selected; its stroke width is exactly the node-halo `connectionHaloWidth` and it is hidden from PNG exports. |
| T-59 | Swap drag modifiers | Done | Box selection now uses Ctrl/Cmd+drag. The coherent attribute-cluster drag now uses Shift+drag. Ctrl/Cmd+click remains the only multi-select click. |
| T-60 | About technologies | Done | The About panel lists React 18, TypeScript, Vite, React Flow, Zustand, Immer, Zod, YAML, CodeMirror 6, Radix UI, html-to-image and Tauri 2. |
| T-61 | Help guide title | Done | The instructions section is titled and labelled **User guide** instead of "How to use ERD Maker". |
| T-62 | Shorten app theme names | Done | Aero Compact becomes Aero, Lagoon Flat becomes Lagoon and Pop Flat becomes Pop, including their dark variants. Theme ids stay unchanged for compatibility. |
| T-63 | About repository link | Done | The About panel removes the GitHub button and keeps a single repository URL link with a GitHub icon on its left. |
| T-64 | Exported connection halos | Done | Edge halos are no longer rendered while an image capture is in progress. The previous CSS-only hide was lost when html-to-image deep-cloned descendant SVG paths, so relationship and extension-child halos leaked into PNG exports. |
| T-65 | Uniform selection halo width | Done | Connection halos now use `connectionHaloWidth` directly, exactly like node halos. The previous `connectionHaloWidth * 2 + edgeWidth` formula made line halos wider than entity, relationship and attribute halos. |
| T-66 | Clean selection exports | Done | Selection exports snapshot the selected nodes and render only that snapshot unselected, so selection borders, label resize wedges, and connections/labels outside the snapshot cannot leak into the PNG. Labels are measured into the export bounds, the 48 px margin is enforced, and selected connections export with their endpoints. |
| T-67 | Focused header and refreshed entry screens | Done | The top bar uses a plain ERD Maker wordmark with no app icon or repository link. The welcome card gets a diagram motif, three quick-start steps and a YAML note; About gets a product hero, three fact cards and the technology stack, also without a repository link. Superseded in part by T-68. |
| T-68 | ERD terminology and About/welcome refinements | Done | User-facing app copy, metadata and current documentation use ERD consistently. About restores the GitHub repository link with source-code context, removes the right-aligned "A small, typed stack" tagline and uses ERD terminology. Welcome removes the large diagram illustration and uses a compact text-and-steps card. |
| T-69 | File menu cleanup and connection label contrast | Done | File menu options use action-first names, Save As and Load example are removed, and the remaining shortcuts/docs are aligned. Connection labels now use the diagram `labelText`/`labelFill` tokens so every diagram theme meets 4.5:1 contrast. |
| T-70 | Theme scope boundary and cross-scope cleanup | Done | Documented the three ownership layers: diagram content and diagram manipulation use the diagram theme; app chrome, minimap, zoom controls, popups and modals use the app theme. Relationship labels now use the diagram label padding, radius, font family and font weight; the connection popup accent uses the app accent; app toasts expose `uiSuccess`/`uiDanger`; and the source-error panel uses app danger tokens in light and dark themes. |

### Theme update policy

- The diagram YAML stores the full diagram-theme snapshot plus its revision.
- App theme updates do not affect saved diagrams.
- Bundled/custom diagram-theme updates do not affect existing diagrams.
- A non-blocking banner offers **Apply update** or **Keep current**.
- If a theme is missing from the library, the diagram still renders from its snapshot and offers **Save to my themes**.
- Node positions and node dimensions are not changed by themes; layout remains stable.

## 3. Canvas, connections and geometry

| ID | Request | Status | Notes |
|---|---|---|---|
| C-01 | Infinite canvas | Done | React Flow, zoom/pan, no bounds. |
| C-02 | Fit view | Done | Toolbar and React Flow controls. |
| C-03 | Adjustable line endpoints | Done | Connection inspector exposes relationship and entity side: Auto/Right/Bottom/Left/Top. |
| C-04 | Lines must touch the elements | Done | Edge path now intersects the actual rectangle, diamond, ellipse or circle. |
| C-05 | Lines can be moved to another side | Done | Manual side selectors persist in the connection. Drag-reconnect can be added later. |
| C-06 | Relationship/attribute/extension lines follow movement | Done | Derived from the model on every render. |
| C-07 | Connection role and exact min/max | Done | Editable in the relationship inspector. |
| C-08 | Visible connection handles | Replaced | Handles were replaced by a shape-aware connection halo. |
| C-09 | Connection border instead of handles | Done | Hover/connection halo; drag from the shape border; valid targets light up. |
| C-10 | Associative entity shape | Done | Outer rectangle plus inset diamond; edges attach to the rectangle. |
| C-11 | Extension visual parity | Done | Specialization/union splines restored; the new extension inspector opens after the add pulse; circle size reduced to 48 px. |
| C-12 | Extension child linking by halo | Done | Extension halo adds child entities only; parent remains fixed. |
| C-13 | Associative diamond fits the rectangle | Done | The inscribed diamond corners touch the four sides of the outer rectangle. |
| C-14 | Canvas context menu for new nodes | Done | Right-click originally added Entity, Relationship or Label at the clicked point; toolbar add buttons removed. Superseded by T-54: the add menu now opens on double-click. |
| C-15 | Group zoom and fit view | Done | Zoom in, zoom out and fit view share the React Flow controls; the toolbar fit button is gone. |
| C-16 | Classic border tints | Done | Classic light derives each node border from its fill: `#8a5a00` entities, `#155e75` relationships, `#7f1d1d` attributes and `#475569` extensions/labels, all at least 4.5:1 against their fills. Mirror of the Classic Dark logic; Classic is now revision 8. |
| C-17 | Shape sizes over legacy | Done | Entity 105 × 52.5 (1.05× legacy); relationship 144 × 84, attribute 120 × 64.8 and extension 48 × 48 (1.20×). New labels keep the legacy 150 × 40 initial size. |
| C-18 | 2 px borders on every diagram theme | Done | Every diagram theme now uses `nodeBorderWidth: 2`; inner double shapes also use 2 px. Selected outlines stay 2 px when the selection colour differs, with a thicker Monochrome exception. |
| C-19 | Select and delete connections | Done | Relationship ↔ entity lines are selectable, show full details in a double-click popup and can be deleted from the popup or with Delete, with undo and status-bar feedback. |
| C-20 | Reset zoom to 100% | Done | The canvas controls include a **1:1** button that returns the viewport scale to 1. |
| C-21 | Untyped extension creation | Done | An extension starts with no type, an empty circle and a disabled **Select Type** option, exactly like the legacy editor. Participation, cardinality and child controls appear after a type is chosen. |

## 4. Selection and movement

| ID | Request | Status | Notes |
|---|---|---|---|
| S-01 | Select one element | Done | Click. |
| S-02 | Multi-select | Done | Original request used Shift+click and a drag selection box. Superseded by T-57 and T-59: multi-select uses Ctrl/Cmd+click and box selection uses Ctrl/Cmd+drag. |
| S-03 | Move one element without breaking relations | Done | Drag a single element; edges follow. |
| S-04 | Move a multi-selection | Done | Drag any selected node. |
| S-05 | Move neighbours with a modifier | Done | Originally Ctrl/Cmd+drag; now Shift+drag moves the coherent attribute cluster (T-59). |
| S-06 | Neighbours are easy to understand | Done | Direct-neighbour set; status bar hint. |
| S-07 | Undo/redo of moves | Done | Drag grouped into one history entry. |
| S-08 | Selection flicker/larger selection | Done | The redundant React Flow multi-selection rectangle is hidden; individual node outlines and selection count remain. |
| S-09 | Selection remains after move | Done | Model only changes positions. |
| S-10 | No native text selection on the canvas | Done | `user-select: none` on the canvas prevents WebKitGTK from painting a text-selection flash during box selection. |
| S-11 | Coherent cluster drag | Done | Shift+drag moves entity/relationship + recursive attributes, attribute + descendants; extension/label alone. Superseded the original Ctrl/Cmd modifier in T-59. |
| S-12 | Label resize UX | Done | Single triangular bottom-right grip, live dimensions while dragging, one undo entry per resize. |
| S-13 | Label border | Done | Labels use the diagram theme `labelStroke` token and the same node border width as other shapes. |
| S-14 | Extension placement | Done | Extensions share the radial child placement used by attributes, avoiding stacked extensions. |
| S-15 | Label resize corner | Done | The bottom-right corner is painted inside the label border and uses theme tokens for fill and size. |
| S-16 | Canvas drag pans | Done | Left drag on empty canvas pans; Ctrl/Cmd+drag boxes; Ctrl/Cmd/Shift+click originally multi-selected. Superseded by T-57 and T-59: use Ctrl/Cmd+click only. |
| S-17 | Selected halos | Done | Every selected element keeps its shape-aware halo lit, including attributes, labels and all members of a multi-selection. |

## 5. Inspector and popups

| ID | Request | Status | Notes |
|---|---|---|---|
| I-01 | Popups instead of sidebars | Done | Floating inspector on double-click. |
| I-02 | Popup opens near the element | Done | Anchored from node screen position with viewport clamping. |
| I-03 | Popup can be moved | Done | Drag the inspector header; tested in browser. |
| I-04 | Popup inherits app theme | Done | Solid panel, root-level theme variables and accent styling. |
| I-05 | Add multiple attributes without closing | Superseded | Replaced by I-13: the new attribute opens its own inspector, as in the legacy editor. |
| I-06 | Add multiple child attributes without closing | Superseded | Replaced by I-13 for composite children. |
| I-07 | Remove “offline” from the title | Done | Toolbar badge removed; document and Tauri window title use “ERD Maker”. |
| I-08 | Complex forms in dialogs | Done | Source, theme and confirmation dialogs. |
| I-09 | Keep popup open when adding child elements | Superseded | Replaced by I-13; the new element's inspector opens after the add feedback. |
| I-10 | Subtle add feedback | Done | The add button turns accent and swaps `+` for a check for the same 240 ms as the new-node pulse; the button size does not change. |
| I-11 | Label text overflow | Done | Scrollbars when content overflows; optional Wrap text controls horizontal scrolling. |
| I-12 | Inspector near viewport edges | Done | Popup height clamps to the available viewport and re-clamps on resize; bottom controls remain reachable. |
| I-13 | Open the new element inspector | Done | Context-menu creations open immediately; inspector add buttons open the new element after the 240 ms add feedback, matching the legacy editor. |
| I-14 | Preselect the element name | Done | The inspector focuses the Name field and selects its text, including composite-child attributes; labels select their text. |
| I-15 | Remove the Source top-bar button | Done | Source remains available from **File → Edit YAML source…**. |
| I-16 | Remove Duplicate from inspector popups | Done | The button and its `duplicateNode` store action were removed; the legacy editor has no duplicate command. |
| I-17 | Keep diagram popups above the bottom bar | Done | The inspector and canvas add menu clamp to the top of the status bar, including after resize and dragging. |

## 6. Persistence, files and code

| ID | Request | Status | Notes |
|---|---|---|---|
| F-01 | Local import/export | Done | YAML open/save via File System Access API, download/upload and Tauri dialogs. |
| F-02 | Portable code format | Done | `.erd.yaml` is human-readable, versioned and Git-friendly. |
| F-03 | Exact restoration | Done | Node order, positions, flags, connections and theme snapshot. |
| F-04 | Create diagram by code | Done | Source panel with YAML + validation + Apply. |
| F-05 | Export by code | Done | Save diagram and Download YAML copy; source copy. |
| F-06 | Save/Open vs Export terminology | Done | Save is the native document; Export is for derived formats. |
| F-07 | Autosave/recovery | Done | Debounced localStorage, flushed on unload; viewport included. |
| F-08 | Theme file separate from diagram structure | Done | `meta.theme` is a standalone token object; not mixed with nodes/connections. |
| F-09 | Theme update without breaking files | Done | Snapshot + revision; manual update only. |

## 7. Export

| ID | Request | Status | Notes |
|---|---|---|---|
| E-01 | Export image | Done | PNG via `html-to-image`. |
| E-02 | Export selected elements only | Done | File menu item; disabled with no selection. |
| E-03 | Ignore blank/unused space | Done | Bounds + 48 px padding. |
| E-04 | Theme-aware image background | Done | Uses the diagram canvas token. |
| E-05 | Future SVG/PDF/Mermaid/DBML | Pending | Not part of the current build. |

## 8. Desktop and packaging

| ID | Request | Status | Notes |
|---|---|---|---|
| D-01 | Tauri desktop app | Done | `app/src-tauri`. |
| D-02 | Linux AppImage | Done | `app/release/linux/erdmaker-offline_0.1.0_amd64.AppImage`. |
| D-03 | Linux deb | Done | `app/release/linux/erdmaker-offline_0.1.0_amd64.deb`. |
| D-04 | Linux rpm | Done | `app/release/linux/erdmaker-offline-0.1.0-1.x86_64.rpm`. |
| D-05 | Native file dialogs | Done | Tauri dialog + fs plugins; renderer detects Tauri. |
| D-06 | Build without sudo / local sysroot | Done | Documented in `app/docs/install/linux-executable.md`. |
| D-07 | AppImage linuxdeploy workaround | Done | Manual appimagetool packaging documented. |
| D-08 | Touchpad pinch must zoom only the diagram | Done | WebKitGTK page zoom is disabled and a GTK gesture forwards scale to React Flow; the browser build blocks Ctrl+wheel page zoom. |
| D-09 | AppImage-only release and development server | Done | `npm run release` selects targets; `npm run release:appimage` builds only AppImage; `npm run dev:server` provides fast preview. |

## 9. Documentation

| ID | Request | Status | Notes |
|---|---|---|---|
| DOC-01 | Document legacy visual logic before changes | Done | `app-legacy/docs/analysis/editor-visual-logic.md`. |
| DOC-02 | Docs folders `design`, `dev`, `install` and `requests` | Done | See `app/docs/README.md`; legacy analysis lives in `app-legacy/docs/analysis/`. |
| DOC-03 | English documentation | Done | All docs in English. |
| DOC-04 | Theme authoring instructions | Done | `app/docs/dev/theme-authoring.md`. |
| DOC-05 | Linux executable instructions | Done | `app/docs/install/linux-executable.md`. |
| DOC-06 | This modification-request log | Done | This file. |
| DOC-07 | Legacy associative-entity description | Done | Corrected from the original `Entity.jsx`: rectangle with an inscribed diamond, not a diamond-only shape. |
| DOC-08 | App data directory and reset instructions | Done | Documented the Tauri WebKit localStorage path, keys, full reset and selective recovery reset in `app/docs/install/linux-executable.md`. |

## 10. Bugs and regressions

| ID | Bug | Status | Fix / next step |
|---|---|---|---|
| B-01 | Popup was not movable | Done | Header drag with pointer capture and clamping. |
| B-02 | Adding an attribute closed the inspector | Done | Parent selection preserved when adding. |
| B-03 | Some modals looked transparent/blurred | Done | Root-level theme variables; solid modal surface; overlay has no blur. |
| B-04 | Diagram themes were hard to find | Done | One Theme button and a Diagram tab in the theme dialog. |
| B-05 | Larger blinking selection | Done | Removed React Flow’s duplicate node-selection rectangle; node outlines remain. |
| B-06 | Lines had a gap near nodes | Done | Shape-aware edge endpoints replace handle coordinates. |
| B-07 | Connection endpoints could not be moved | Done | Side selectors in the connection editor. |
| B-08 | Old diagram themes could lose colors | Done | `normalizeDiagramTheme` merges defaults and preserves known tokens. |
| B-09 | App update could overwrite diagram theme | Done | Impossible by design; app theme is separate, diagram snapshot is preserved. |
| B-10 | Theme update could overwrite a diagram | Done | Manual update banner only. |
| B-11 | Whole canvas flashed while box-selecting | Done | Reproduced in WebKitGTK: native text selection painted the canvas. Canvas now uses `user-select: none`. |
| B-12 | Extension splines were missing | Done | Specialization uses child-line splines; union uses the parent-line spline. |
| B-13 | Adding an extension closed the inspector | Done | The parent stays selected and the new extension pulses. |
| B-14 | Diagram canvas stayed black in system dark mode | Done | React Flow's Background SVG defaulted to `light-dark(transparent, #141414)` and covered the theme. The SVG now receives `bgColor={meta.theme.canvas}`; white fallback and embedded-theme reset remain as safeguards. See `app-legacy/docs/analysis/dark-mode-canvas.md`. |
| B-15 | Whole-diagram PNG contained selection strokes and blue hover halos | Done | A clean export flag rebuilds the flow nodes as unselected without touching the store selection. `html-to-image` deep-clones SVG without descendant CSS, so the halo SVG root is hidden by `.react-flow.exporting .eer-halo-visual`. Covered by `smoke:export-full`. |
| B-16 | Label resize wedge grew when zooming out and overflowed the label | Done | React Flow counter-scaled the handle to keep a fixed screen size. The label handle now uses `autoScale={false}` so the wedge scales with the label. Covered by the zoom-out check in `smoke:label`. |
| B-17 | Minimum-zero connections drew a redundant perpendicular bar | Done | The bar is now drawn only for minimum one; minimum zero is a circle. Covered by `smoke:notation` and the cardinality glyph unit tests. |
| B-18 | A unique attribute under a weak entity looked like a regular unique key | Done | The flow-node data carries `parentWeak`, the attribute paints a dashed underline, and the inspector says **Partially Unique**. Covered by `smoke:notation`. |
| B-19 | Legacy editing and microcopy gaps | Done | Unchecking **Composite** deletes its child attributes in the same undo entry; **Add Attribute to Parent** creates a sibling; relationship connections only target entities; the inspector and canvas menu use the legacy **Type**, **Identifying**, **New Attribute**, **Extend**, **Add Connection**, **Select an Entity**, **New Entity**, **New Relationship** and **New Label** labels, and new nodes use the legacy `<New>` placeholder. |
| B-20 | Diagram and app theme tokens were mixed | Done | Relationship labels no longer use app spacing, radius or typography; `.eer-node` no longer inherits app text colour; label scrollbars fall back to diagram tokens; the connection popup uses the app accent; success and error toasts use `uiSuccess`/`uiDanger`; and the source-error panel uses app danger tokens instead of a fixed light palette. |

## 11. Decisions

| ID | Decision | Recommendation |
|---|---|---|
| DEC-01 | Diagram theme storage | Keep the full snapshot inside the YAML, plus optional `.erd-theme.json` export. |
| DEC-02 | Theme update behavior | Manual only. Never auto-apply on open or save. |
| DEC-03 | User themes | Users can import/export/remove diagram themes. App themes are bundled. |
| DEC-04 | Theme revisions | Bump `revision` when tokens change; show an update banner only when the library revision is newer. |
| DEC-05 | Layout stability | Themes do not change node width/height or positions. |

## 12. Acceptance criteria

1. Opening an old diagram after a theme revision bump keeps its colors and revision.
2. Editing and saving that diagram still keeps the old snapshot.
3. The update banner only appears when a newer revision exists.
4. “Apply update” is the only path that changes the diagram theme to the newer revision.
5. “Keep current” does not modify the YAML.
6. A missing theme still renders from the embedded snapshot.
7. A diagram theme can be selected from the toolbar without editing YAML.
8. Popups are draggable, solid and themed; adding an element opens the new element's inspector and preselects its name.
9. Connection sides can be changed and persisted; lines touch the node boundary.
10. Unit tests and browser smoke tests pass.
11. The theme dialog opens with App, Diagram and Custom tabs, and changing one scope never changes the other.
12. Touchpad pinch changes the diagram viewport, not the application UI.
13. Dragging a node border starts a connection; valid targets show the halo.
14. Shift+drag moves only the coherent attribute cluster.
15. Associative entities render a rectangle with an inset diamond and edges use the rectangle.
16. Extension child and union/specialization markers match the reference notation.
17. Joy is available as an app pair; Office is available as app and diagram pairs; Classic is the default diagram pair.
18. The dark Office diagram theme uses a non-black canvas and semantic shape colours. Office Light is the default app theme; Classic Light is the default diagram theme.
19. A document with an embedded legacy theme offers **Use default theme** and repaints the canvas white.
20. With the OS in dark mode, Classic and every other diagram theme paint the `.react-flow__background` SVG with their own canvas token; app themes never change it.
21. Double-clicking empty canvas opens the themed add menu; right-click does not. The toolbar has no add buttons.
22. A selected label shows one triangular resize grip and a visible theme border.
23. Zoom and fit view are grouped in the canvas controls; the toolbar has no fit button.
24. Classic Dark is available and uses the same semantic shape colours.
25. New attributes and extensions share the same clockwise radial placement.
26. The label resize corner is painted inside the border and its fill/size are theme tokens.
27. A relationship inspector near the bottom edge clamps above the status bar, scrolls to its last control and adapts to window resize.
28. Left-dragging empty canvas pans; Ctrl/Cmd+drag selects a box; only Ctrl/Cmd+click multi-selects. Shift+click, Ctrl/Cmd+Shift+click and Alt+click behave as normal clicks.
29. Whole-diagram PNG exports never include selection strokes, label resize grips or hover/connection halos, and the editor selection is preserved afterwards.
30. Monochrome and Grayscale are available as light/dark app and diagram pairs; textures are token-driven, remain legible and survive PNG export. Paper remains a user-theme texture kind.
31. The minimap frame inherits the app theme, and the viewport rectangle uses a theme colour that contrasts with both the minimap background and the masked area.
32. Both Grayscale diagram themes render every shape with a solid fill and no gradient.
33. The App and Diagram tabs present their themes as description-free cards with a full preview, name and mode/badge; Custom keeps the two-pane editor.
34. The label resize wedge shrinks with the label when zooming out and always stays inside the label border.
35. Monochrome replaces Black & White and Classic replaces Classic Compact throughout the app and documentation.
36. Both Grayscale app and diagram themes use a wider neutral tonal range; diagram fills remain solid with no gradient.
37. Adding an attribute or extension triggers a 240 ms pulse, and the transient state clears after 320 ms.
38. A minimum-zero connection draws only a circle; a minimum-one connection adds a bar; a maximum-many connection draws a crow's foot.
39. A unique attribute under a weak entity shows a dashed partial-key underline and **Partially Unique** in the inspector.
40. Unchecking **Composite** deletes child attributes in the same undo entry; **Add Attribute to Parent** creates a sibling and opens its inspector.
41. The inspector and canvas menu use the legacy **Type**, **Identifying**, **New Attribute**, **Extend**, **Add Connection**, **Select an Entity**, **New Entity**, **New Relationship** and **New Label** microcopy.
42. New entities, relationships, attributes and labels start with the legacy `<New>` placeholder.
43. The add-button confirmation lasts 240 ms, the same as the new-node pulse; when it ends, the new element's inspector opens.
44. Opening an inspector focuses the name field and selects its text, including a new child of a composite attribute; a new label selects its text.
45. The top bar has no **Source** button; the source dialog is available from **File → Edit YAML source…**.
46. Inspector popups have no **Duplicate** button, and the underlying duplicate action is removed.
47. The inspector and canvas add menu never extend below the top edge of the status bar.
48. Classic light coloured shape borders are darker tints of their fills with at least 4.5:1 contrast, mirroring the brighter Classic Dark borders.
49. The entity uses exactly 1.05× the legacy 100 × 50 size; relationship, attribute and extension remain 1.20×, and new labels remain 150 × 40.
50. Every diagram theme uses 2 px node borders, including inner double shapes.
51. Relationship ↔ entity connections can be selected, inspected in a double-click popup and deleted with undo.
52. The canvas controls include a 1:1 reset that returns the zoom to 100%.
53. Label scrollbar width, thumb and track are diagram-theme tokens; the default 6 px bar is square, stable on hover and sits against the label border. The label halo is centred and unwrapped multiline text scrolls vertically at 25% of the horizontal wheel pace.
54. Every selected element keeps its shape-aware halo visible, including attributes, labels and every member of a multi-selection.
55. Selection halos use square corners and sharp joins in every diagram theme; no rounded diamond tips or rounded halo corners remain.
56. A new extension has no preselected type, shows an empty circle and hides participation, cardinality and child controls until a type is chosen.
57. YAML import rejects duplicate connection ids/pairs, duplicate or parent extension children and attribute parent cycles; descendant traversal is cycle-safe.
58. `npm run bench:yaml` reports import, export, format and visual-conversion timings for large generated documents.
59. The theme library includes Aero, Pop, Lagoon and Aero Flow app pairs plus Candy, Corporate and Halogen diagram pairs, each in light and dark mode.
60. The diagram drag-selection box uses the diagram theme selection-box tokens and remains visible with at least 3:1 contrast against every canvas.
61. Every minimap node uses one app-theme colour; the minimap frame, node colour, radius, mask and viewport are app-theme tokens and keep 3:1 contrast.
62. Popup Delete buttons inherit the app danger tokens and span the popup content width.
63. The welcome card says **Welcome to ERD Maker**, links to github.com/javosw/erdMaker, and the top bar uses the app icon instead of the letters ER. *Superseded by 85–86.*
64. Office Dark uses neutral black-tone backgrounds; Executive is renamed Halogen and Cyberpunk/Hacker Tropical are removed from the bundle.
65. Diagram Grayscale uses distinct neutral tonalities for each shape type while staying strictly grayscale.
66. The diagram pair formerly called Candy Flat is named Candy / Candy Dark while keeping its ids.
67. The welcome card keeps the same title, description, tip and repository link, with a themed tip callout and repository button. *Superseded by 86.*
68. The app icon is the selected diagonal relationship icon, with square corners in the toolbar and matching favicon/PWA/Tauri assets.
69. Attributes show the shape-aware hover halo just like entities and relationships, without becoming connection targets.
70. The Help menu opens instructions, keyboard shortcuts and About; About links to the public repository. *Superseded by 86.*
71. Ctrl/Cmd++, Ctrl/Cmd+- and Ctrl/Cmd+0 zoom the canvas; Delete is ignored while a modal dialog is open.
72. The canonical shortcut matrix lives in `app/docs/design/keyboard-shortcuts.md` and the visible file/help labels use Ctrl/Cmd consistently.
73. User-facing copy describes the editor as open-source and offline without the former "-first" slogan.
74. Double-clicking a specialization/union child connection opens a popup with its parent, child, type, participation and cardinality, and deletes only that extension child with undo support.
75. Ctrl/Cmd+click is the only multi-select shortcut; Shift+click, Ctrl/Cmd+Shift+click and Alt+click behave as normal clicks.
76. Every selectable element uses the theme `connectionHaloWidth` for its selection halo. Deletable connection lines show the same solid theme `connectionHalo` band on hover and while selected, and the halo is excluded from PNG exports.
77. Ctrl/Cmd+drag draws a box selection; Shift+drag moves the coherent attribute cluster.
78. The About panel lists the technologies used by the app.
79. The app theme pairs are named Aero/Aero Dark, Lagoon/Lagoon Dark and Pop/Pop Dark; their ids stay aero-compact, lagoon-flat and pop-flat for compatibility.
80. The About panel shows the repository URL as a link with a GitHub icon on its left and no button. *Superseded by 86.*
81. Whole-diagram and selection PNG exports contain no relationship or extension-child connection-halo paths.
82. Every selectable diagram element uses the theme `connectionHaloWidth` as its selection-halo stroke width; connection halos are not wider than node halos.
83. Selection PNG exports contain only the selected snapshot: no selection borders, label resize grips, or connections and labels outside that snapshot.
84. Selection exports keep a fixed 48 px margin, include connection labels and cardinality glyphs in their bounds, and support exporting a selected connection with both endpoints.
85. The top bar shows only the **ERD Maker** wordmark; it contains no app icon and no repository link.
86. The welcome card contains no repository link or illustration; it presents three quick-start steps and a YAML note. About presents a product hero, three fact cards, the technology stack and a GitHub repository link introduced by source-code context, with no right-aligned tagline.
87. User-facing app copy, metadata and current documentation use **ERD** as the general term; **EER** remains only as a technical term for the extended model.
88. The File menu uses the labels New diagram, Open diagram, Save diagram, Download YAML copy, Export whole diagram as PNG, Export selection as PNG and Edit YAML source; Save As and Load example are absent.
89. Connection role labels use the diagram-theme `labelText` on `labelFill`; every bundled diagram theme keeps at least 4.5:1 contrast for those labels.
90. Diagram content and diagram manipulation use diagram tokens; app chrome, minimap, zoom controls, popups and modals use app tokens. Relationship labels follow the diagram label tokens, and the connection popup accent follows the app theme.
91. Success and error toasts use `uiSuccess`/`uiDanger`, and the source-error panel adapts to light and dark app themes.
