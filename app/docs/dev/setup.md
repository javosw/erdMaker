# Developer Setup

## Requirements

- Node.js 20+ (the rewrite was developed and tested on Node 22.16).
- npm 10+.
- A Chromium-based browser for the File System Access API and the Playwright smoke tests.
- Optional: a static file server for the production build.
- Optional desktop build: Rust toolchain, Tauri CLI, WebKitGTK/GTK development packages.

The legacy app in `app-legacy/` requires Node 16 and `node-sass@8`; those constraints do **not** apply to the rewrite in `app/`.

## Install

```bash
cd app
npm install
```

## Development

```bash
cd app
npm run dev
```

Open the URL printed by Vite (usually `http://localhost:5173`).

## Production build

```bash
cd app
npm run build
```

Output: `app/dist/`.

## Preview the build

```bash
cd app
npm run preview
```

## Desktop development

```bash
cd app
export PATH="$HOME/.cargo/bin:$PATH"
npm run desktop:dev
```

## Desktop build (Linux)

```bash
cd app
export PATH="$HOME/.cargo/bin:$PATH"
npm run desktop:build          # deb + rpm
npm run desktop:build:appimage # AppImage
```

Artifacts:

- `app/src-tauri/target/release/bundle/deb/`
- `app/src-tauri/target/release/bundle/rpm/`
- `app/src-tauri/target/release/bundle/appimage/`

Copies for distribution are in `app/release/linux/`. See `app/docs/install/linux-executable.md`.

## Type checking

```bash
cd app
npm run typecheck
```

## Unit tests

```bash
cd app
npm test
```

## Browser smoke tests

These use `playwright-core` with the system Chromium. Start the dev server first:

```bash
cd app
npm run dev:server
```

Then, in another terminal:

```bash
cd app
npm run smoke
npm run smoke:neighbors
npm run smoke:export
npm run smoke:theme
npm run smoke:pinch
npm run smoke:halo
npm run smoke:inspector
```

`CHROMIUM_PATH` can override `/usr/bin/chromium`.

## Project layout

```text
app/
├── public/                 static icons
├── scripts/                Playwright smoke scripts
├── src/
│   ├── components/
│   │   ├── nodes/          custom React Flow nodes
│   │   ├── edges/          custom edge + cardinality glyph
│   │   ├── Canvas.tsx      React Flow host, selection/drag logic
│   │   ├── Toolbar.tsx     file, history, add, export, theme
│   │   ├── Inspector.tsx   floating property popup
│   │   ├── SourceDialog.tsx
│   │   └── ThemePanel.tsx
│   ├── domain/             types, YAML schema, document operations
│   ├── themes/             app/diagram JSON themes, schema, registry
│   ├── lib/                flow mapping, file system, image export
│   ├── store/              Zustand stores
│   ├── App.tsx
│   └── styles.css
├── src-tauri/              Tauri desktop shell, capabilities, icons
├── vite.config.ts
├── vitest.config.ts
└── package.json
```

## Editing the legacy app

The legacy app is retained for reference in `app-legacy/`. It is not required to run the rewrite. If you need to run it, use Node 16.18.1 or replace `node-sass` with `sass`; see `app-legacy/docs/analysis/current-architecture.md`.

## Useful commands

| Command | Purpose |
|---|---|
| `npm run dev` | Vite dev server |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Preview the production build |
| `npm run typecheck` | TypeScript project references |
| `npm test` | Vitest |
| `npm run smoke` | Main browser smoke test |
| `npm run smoke:neighbors` | Coherent Shift attribute-cluster drag test |
| `npm run smoke:export` | Selection PNG export test |
| `npm run smoke:theme` | Single Theme button and App/Diagram/Custom tabs |
| `npm run smoke:pinch` | Canvas pinch bridge, selection flash guard and box selection |
| `npm run smoke:halo` | Halo connections, extension children and associative shape |
| `npm run smoke:inspector` | Popup drag, new-element inspector, name preselection, add-button timing |
| `npm run smoke:notation` | Cardinality glyphs, partial keys, composite cascade and legacy microcopy |
| `npm run smoke:connection` | Connection selection, details popup, deletion, undo and 100% zoom reset |
| `npm run smoke:help` | Help menu, shortcut dialog, About link, double-click add menu and modal delete guard |
| `npm run smoke:extension-connection` | Specialization connection popup, info, deletion, Delete key and undo |
| `npm run dev:server` | Vite dev server at `127.0.0.1:4173` for fast preview |
| `npm run release` | Interactive release target selection and packaging |
| `npm run release:appimage` | Build/package only the AppImage |
| `npm run desktop:dev` | Tauri desktop dev window |
| `npm run desktop:build` | Native bundles (deb/rpm/AppImage) |
