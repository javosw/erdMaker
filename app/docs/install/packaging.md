# Packaging

## Current status

The rewrite ships as:

- a static PWA in `app/dist/`;
- Linux native bundles in `app/release/linux/` built with **Tauri 2**.

The Tauri source lives in `app/src-tauri/`. See [Linux executable](linux-executable.md) for the exact build, version pins, local-sysroot workaround and AppImage packaging.

## Option A — PWA (available now)

- Build `app/dist/`.
- Serve over HTTPS.
- Install from the browser.
- File open/save uses the File System Access API when available; otherwise it falls back to download/upload.

## Option B — Tauri 2 (implemented)

The Tauri project is already configured in `app/src-tauri/`.

```bash
cd app
export PATH="$HOME/.cargo/bin:$PATH"
npm run desktop:build          # .deb + .rpm
npm run desktop:build:appimage # AppImage
```

Expected bundles:

- Linux: `.deb`, `.rpm`, `.AppImage` (the AppImage may need the linuxdeploy workaround).
- Windows: `.msi`, `.exe` (NSIS).
- macOS: `.dmg`, `.app`.

The dialog and fs plugins are registered. The renderer detects Tauri and uses native file dialogs. Capabilities are limited to `$HOME`, `$DOCUMENT`, `$DESKTOP` and `$DOWNLOAD`.

The build uses Tauri 2.8.2, `tauri-plugin-dialog` 2.4.0 and `tauri-plugin-fs` 2.4.2. Do not bump these independently: the GTK 0.18 dependency chain must match.

## Option C — Electron

Use Electron Forge or electron-vite. Keep:

- `contextIsolation: true`
- `nodeIntegration: false`
- a preload script with a narrow `contextBridge`
- native open/save dialogs in the main process
- `HashRouter` or a custom protocol if a router is added later
- the service worker disabled under `file://`

Electron is larger but guarantees the same Chromium engine on every platform.

## Output policy

- `app/dist/` is the web bundle and is gitignored.
- `app/release/` is reserved for packaged native artifacts and is gitignored.
- Publish binaries through GitHub Releases or CI artifacts.
- Do not commit installers to Git; use checksums and release notes instead.
