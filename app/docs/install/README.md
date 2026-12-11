# Installation Documentation

This folder documents how to build, package and distribute the offline editor.

- [Build and run](build.md)
- [Linux executable (Tauri)](linux-executable.md)
- [Packaging](packaging.md)
- [Release artifacts](release-artifacts.md)

## Quick start

```bash
cd app
npm ci
npm run dev
```

## Production

```bash
cd app
npm run build
```

The app is a static PWA in `app/dist/`. No backend is required.

## Native installers

A Linux build is available in `app/release/linux/`:

```text
erdmaker-offline_0.1.0_amd64.AppImage
erdmaker-offline_0.1.0_amd64.deb
erdmaker-offline-0.1.0-1.x86_64.rpm
```

See [Linux executable](linux-executable.md) for the full build and packaging
process, including the app data directory and reset/cleanup commands.

## Documentation map

- `app/docs/design/` — visual language, interactions, file format, architecture, themes, parity.
- `app/docs/dev/` — setup, stack and testing.
- `app/docs/install/` — build and distribution.
- `app-legacy/docs/analysis/` — legacy editor reference and UX findings.
