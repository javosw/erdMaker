# ERD Maker Offline — Documentation

This folder documents the offline rewrite in `app/`. The legacy editor lives in
`app-legacy/` and is kept as a reference.

## Start here

- **Understanding the old editor:** [`app-legacy/docs/analysis/editor-visual-logic.md`](../../app-legacy/docs/analysis/editor-visual-logic.md)
- **Old code structure:** [`app-legacy/docs/analysis/current-architecture.md`](../../app-legacy/docs/analysis/current-architecture.md)
- **UX findings:** [`app-legacy/docs/analysis/ux-findings.md`](../../app-legacy/docs/analysis/ux-findings.md)
- **Dark-mode canvas bug:** [`app-legacy/docs/analysis/dark-mode-canvas.md`](../../app-legacy/docs/analysis/dark-mode-canvas.md)
- **New interaction model:** [`design/interaction-spec.md`](design/interaction-spec.md)
- **Keyboard shortcuts:** [`design/keyboard-shortcuts.md`](design/keyboard-shortcuts.md)
- **Native YAML format:** [`design/file-format.md`](design/file-format.md)
- **New architecture:** [`design/architecture.md`](design/architecture.md)
- **Themes:** [`design/theme-system.md`](design/theme-system.md)
- **Parity checklist:** [`design/parity-checklist.md`](design/parity-checklist.md)

## Requests

- [Modification requests](requests/modification-requests.md)

## Developer

- [Setup](dev/setup.md)
- [Stack and licences](dev/stack.md)
- [Project structure](dev/project-structure.md)
- [Testing](dev/testing.md)
- [YAML performance and import edge cases](dev/yaml-performance.md)

## Install

- [Build and run](install/build.md)
- [Linux executable](install/linux-executable.md)
- [Packaging](install/packaging.md)
- [Release artifacts](install/release-artifacts.md)

## Quick commands

```bash
cd app
npm install
npm run dev
npm run build
npm test
```

## Principles

- Works offline, no backend.
- Native YAML document, lossless round-trip.
- Local files via File System Access API, with download fallback.
- Open-source, free technologies only.
- Preserve the legacy ERD visual language while modernising the interaction model.
