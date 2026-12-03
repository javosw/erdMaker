# ERD Maker Offline

Offline ERD diagram editor. No backend, no account, no network calls.

## Run

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

The production PWA is generated in `dist/`.

## Desktop (Tauri)

```bash
export PATH="$HOME/.cargo/bin:$PATH"
npm run desktop:dev
npm run desktop:build          # deb + rpm
npm run desktop:build:appimage # AppImage
```

Linux bundles are generated under `src-tauri/target/release/bundle/` and copied to `../release/linux/`. See `../docs/install/linux-executable.md`.

## Test

```bash
npm test
```

Browser smoke tests require the dev server on port 4173:

```bash
npm run dev -- --host 127.0.0.1 --port 4173
npm run smoke
npm run smoke:neighbors
npm run smoke:export
npm run smoke:export-full
npm run smoke:minimap
npm run smoke:help
npm run smoke:extension-connection
```

## Document format

Native documents are `.erd.yaml`. They are lossless, versioned, human-readable and Git-friendly. See `../docs/design/file-format.md`.

## Interaction cheat sheet

- Click: select.
- Ctrl/Cmd+click: multi-select. Ctrl/Cmd+drag: selection box.
- Drag empty canvas: pan.
- Double-click empty canvas: add an entity, relationship or label.
- Double-click an element: open the property popup.
- Double-click a connection: inspect it and delete it.
- Zoom and fit view: grouped in the canvas controls at the bottom-left; `Ctrl/Cmd++`, `Ctrl/Cmd+-` and `Ctrl/Cmd+0` also zoom the canvas.
- Shift+drag: move a node and its attribute cluster.
- Ctrl/Cmd+Z: undo.
- Delete/Backspace: delete selection.
- File menu: New diagram, Open diagram, Save diagram, Download YAML copy, Export whole/selection as PNG and Edit YAML source.
- PNG exports cover the whole diagram or only the selection, cropped to used bounds with a 48 px margin. Selection exports omit editor chrome and connections or labels outside the exported snapshot.
- Help menu: instructions, keyboard shortcuts and About with product facts, the technology list and a repository link.

## Themes

- App themes and diagram themes are separate.
- Bundled in `src/themes/app/` and `src/themes/diagram/`.
- App default: **Office** (light); **Office Dark** is the dark variant.
- Diagram default: **Classic** (light); **Classic Dark** is the dark variant.
- **Joy** is an app-only light/dark pair.
- Monochrome and grayscale light/dark families: **Monochrome** and **Grayscale**, available for both app and diagram themes. Grayscale uses stronger tonal separation and solid node fills without gradients.
- App and diagram themes are presented as cards with a full preview.
- Diagram grain textures are token-driven and survive PNG export. The `paper` texture kind remains available for user themes.
- The minimap inherits the app theme frame and has themeable background, mask and viewport-border colours.
- Users can import/export diagram themes as `.erd-theme.json`.
- The diagram YAML embeds its diagram-theme snapshot.

See `../docs/design/theme-system.md` and `../docs/dev/theme-authoring.md`.

## Stack

React 18, TypeScript, Vite, React Flow, Zustand, Immer, Zod, YAML, CodeMirror 6, Radix, html-to-image, Tauri 2.

All runtime dependencies are open source.
