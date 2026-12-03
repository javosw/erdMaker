# ERD Maker Offline — Documentation

This repository contains two things:

1. The **legacy editor** in the repository root (`src/`), kept as a reference.
2. The **offline rewrite** in `app/`, a React + TypeScript + Vite PWA with no backend.

## Start here

- **Understanding the old editor:** [`analysis/editor-visual-logic.md`](analysis/editor-visual-logic.md)
- **Old code structure:** [`analysis/current-architecture.md`](analysis/current-architecture.md)
- **UX findings:** [`analysis/ux-findings.md`](analysis/ux-findings.md)
- **Dark-mode canvas bug:** [`analysis/dark-mode-canvas.md`](analysis/dark-mode-canvas.md)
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
