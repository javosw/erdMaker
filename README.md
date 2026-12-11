# ERD Maker

This repository contains two independent applications. They do not share code,
assets, package managers or build output.

| Folder | Purpose | Status |
|---|---|---|
| [`app/`](app/) | Offline rewrite: React + TypeScript + Vite + Tauri | Active |
| [`app-legacy/`](app-legacy/) | Original Create React App editor, kept as a reference | Legacy |

## New app

```bash
cd app
npm install
npm run dev
```

- [App README](app/README.md)
- [Documentation](app/docs/)
- [Full syntax example](app/examples/full-syntax-showcase.erd.yaml)
- [Linux artifacts](app/release/linux/)

## Legacy app

`app-legacy/` is kept only as a reference for the visual language and the old
behaviour. It requires Node 16 and `node-sass@8`; those constraints do not apply
to the new app.

- [Legacy README](app-legacy/README.md)
- [Legacy visual logic](app-legacy/docs/analysis/editor-visual-logic.md)
