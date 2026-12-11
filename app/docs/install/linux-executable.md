# Linux Executable (Tauri)

This document describes how the Linux binaries are built and how to reproduce the process.

## Artifacts

The current build is in `app/release/linux/`:

```text
app/release/linux/
├── erdmaker-offline_0.1.0_amd64.AppImage
├── erdmaker-offline_0.1.0_amd64.deb
├── erdmaker-offline-0.1.0-1.x86_64.rpm
└── SHA256SUMS
```

- **AppImage** — double-click to run. May need `chmod +x` once.
- **.deb** — install with your package manager; it creates a desktop entry.
- **.rpm** — for RPM distributions.

`app/release/` is gitignored by design. Publish the files through GitHub Releases or CI.

## Prerequisites

### Rust

```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y --profile minimal
source "$HOME/.cargo/env"
```

### System libraries (Ubuntu/Debian/Mint)

```bash
sudo apt update
sudo apt install \
  libwebkit2gtk-4.1-dev libgtk-3-dev libsoup-3.0-dev \
  libjavascriptcoregtk-4.1-dev libwebkit2gtk-4.1-0 \
  build-essential curl wget file pkg-config \
  libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev \
  libglib2.0-dev libpango1.0-dev libcairo2-dev libgdk-pixbuf-2.0-dev \
  libatk1.0-dev libatk-bridge2.0-dev libatspi2.0-dev libxtst-dev \
  libfontconfig-dev libfreetype-dev libharfbuzz-dev libfribidi-dev \
  libx11-dev libxext-dev libxrender-dev libxfixes-dev libxi-dev \
  libxcomposite-dev libxcursor-dev libxdamage-dev libxrandr-dev \
  libxinerama-dev libxkbcommon-dev libwayland-dev \
  libpng-dev libjpeg-turbo8-dev libtiff-dev libwebp-dev \
  libegl-dev libgl-dev libglvnd-dev
```

Tauri 2.8.2 is pinned because its GTK 0.18 dependency is compatible with `tauri-plugin-dialog` 2.4.0. Newer plugin/Tauri combinations can conflict on `gtk-sys`.

## Build

```bash
cd app
npm ci
export PATH="$HOME/.cargo/bin:$PATH"

# Interactive target selection (default: AppImage)
npm run release

# Non-interactive AppImage only
npm run release:appimage

# Reuse an existing build and only copy/hash artifacts
npm run release -- --targets appimage --package-only

# Multiple targets
npm run release -- --targets appimage,deb,rpm
```

The release script runs the frontend build, invokes the Tauri bundler for the
selected targets, applies the AppImage fallback when necessary, copies normalized
artifact names to `app/release/linux/` and regenerates `SHA256SUMS`.

Outputs:

```text
app/release/linux/
├── erdmaker-offline_0.1.0_amd64.AppImage
├── erdmaker-offline_0.1.0_amd64.deb          (when selected)
├── erdmaker-offline-0.1.0-1.x86_64.rpm      (when selected)
└── SHA256SUMS
```

## Fast preview without packaging

```bash
cd app
npm run dev:server
```

Open `http://127.0.0.1:4173/`. Vite HMR updates the UI without rebuilding Tauri.

## AppImage workaround

On minimal Linux environments, Tauri’s `linuxdeploy` GTK plugin can fail while collecting GTK modules. The AppDir and binary are usually built correctly before that step. You can package the AppDir manually:

```bash
cd app/src-tauri/target/release/bundle/appimage

chmod -R a+rX "ERD Maker.AppDir"
chmod a+rx "ERD Maker.AppDir/AppRun"

# Download appimagetool once
curl -L \
  https://github.com/AppImage/appimagetool/releases/download/continuous/appimagetool-x86_64.AppImage \
  -o /tmp/appimagetool
chmod +x /tmp/appimagetool

ARCH=x86_64 /tmp/appimagetool --appimage-extract-and-run \
  "ERD Maker.AppDir" \
  "ERD Maker_0.1.0_amd64.AppImage"
```

Copy the result to `app/release/linux/` and regenerate `SHA256SUMS`.

## No-sudo builds

If system development packages cannot be installed globally, they can be downloaded and extracted into a local sysroot:

```bash
mkdir -p /tmp/tauri-deps && cd /tmp/tauri-deps
apt-get download libglib2.0-dev libgtk-3-dev libwebkit2gtk-4.1-dev ...
mkdir -p sysroot
for f in *.deb; do dpkg-deb -x "$f" sysroot; done
find sysroot -name '*.pc' -print0 | xargs -0 \
  sed -i 's|^prefix=/usr|prefix=/tmp/tauri-deps/sysroot/usr|g'
```

Then export:

```bash
export PKG_CONFIG_PATH=/tmp/tauri-deps/sysroot/usr/lib/x86_64-linux-gnu/pkgconfig:/tmp/tauri-deps/sysroot/usr/share/pkgconfig
export LIBRARY_PATH=/tmp/tauri-deps/sysroot/usr/lib/x86_64-linux-gnu:/usr/lib/x86_64-linux-gnu
export LD_LIBRARY_PATH=/tmp/tauri-deps/sysroot/usr/lib/x86_64-linux-gnu:/usr/lib/x86_64-linux-gnu
export CPATH=/tmp/tauri-deps/sysroot/usr/include:/tmp/tauri-deps/sysroot/usr/include/x86_64-linux-gnu
```

Also make sure the dev `.so` symlinks resolve to the system runtime libraries. The build environment used for this repository followed this route because `sudo` and the dev packages were unavailable.

## Test the AppImage

```bash
chmod +x app/release/linux/erdmaker-offline_0.1.0_amd64.AppImage
./app/release/linux/erdmaker-offline_0.1.0_amd64.AppImage
```

On this machine the AppImage was launched successfully with `--appimage-extract-and-run` when FUSE was unavailable.

## App data and reset

The Linux desktop builds use the Tauri identifier `com.erdmaker.offline`. App
data lives under the XDG data directory:

```text
${XDG_DATA_HOME:-$HOME/.local/share}/com.erdmaker.offline/
```

The relevant files are:

```text
com.erdmaker.offline/
├── localstorage/
│   └── tauri_localhost_0.localstorage   # SQLite localStorage
├── storage/                             # WebKit origin metadata
└── mediakeys/                           # WebKit media keys
```

The localStorage database contains two keys:

- `erdmaker.offline.workspace.v1` — recovery snapshot of the current document and viewport;
- `erdmaker.themes.v1` — selected app theme and user diagram themes.

Close the app before deleting anything. To reset all desktop app data:

```bash
APP_ID=com.erdmaker.offline
rm -rf "${XDG_DATA_HOME:-$HOME/.local/share}/$APP_ID"
rm -rf "${XDG_CACHE_HOME:-$HOME/.cache}/$APP_ID"
rm -rf "${XDG_CONFIG_HOME:-$HOME/.config}/$APP_ID"
```

This does **not** delete saved `.erd.yaml` documents or exported theme files.

To clear only the recovery snapshot while keeping the selected and custom
themes:

```bash
python3 - <<'PY'
import os
import sqlite3

data_home = os.environ.get("XDG_DATA_HOME", os.path.expanduser("~/.local/share"))
path = os.path.join(
    data_home,
    "com.erdmaker.offline",
    "localstorage",
    "tauri_localhost_0.localstorage",
)
con = sqlite3.connect(path)
con.execute("delete from ItemTable where key = 'erdmaker.offline.workspace.v1'")
con.commit()
con.close()
PY
```

Older development builds may leave WebKit data in `~/.local/share/app` and
`~/.cache/app`. Those paths are not used by the current bundle, but `app` is a
generic directory name, so inspect them before deleting them.

The browser/PWA build stores the same localStorage keys in the browser origin
instead of these directories. Clear the site data for the origin that serves
the app, for example `http://127.0.0.1:4173`.

## Touchpad pinch zoom

WebKitGTK handles touchpad pinch as a native page zoom. JavaScript
`preventDefault` cannot stop it, so the Linux shell does two things:

1. removes WebKit's built-in `wk-view-zoom-gesture` handlers;
2. installs a `GtkGestureZoom` on the webview and forwards the scale and centre
   point to the React Flow canvas through `window.__erdPinchZoom`.

The frontend also blocks `Ctrl+wheel` page zoom outside the canvas. Browser
builds therefore zoom only the diagram as well.

The GTK integration is Linux-specific (`src-tauri/src/lib.rs`) and is guarded by
`#[cfg(target_os = "linux")]`. The rest of the app does not depend on GTK APIs.
Because the gesture is handled by WebKitGTK internals, re-test pinch after
upgrading Tauri, wry or WebKitGTK.

## Tauri file access

The Rust side registers:

- `tauri-plugin-dialog`
- `tauri-plugin-fs`

The renderer detects Tauri with `isTauri()` and uses native open/save dialogs and file reads/writes. In a browser, it falls back to the File System Access API or download/upload.

Capabilities are in `app/src-tauri/capabilities/default.json` and allow read/write under `$HOME`, `$DOCUMENT`, `$DESKTOP` and `$DOWNLOAD`.

## Signing

These builds are unsigned. Linux does not require signing for AppImage/deb; Windows/macOS will show warnings until certificates are configured.
