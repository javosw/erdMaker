# Linux Executable (Tauri)

This document describes how the Linux binaries are built and how to reproduce the process.

## Artifacts

The current build is in `release/linux/`:

```text
release/linux/
├── erdmaker-offline_0.1.0_amd64.AppImage
├── erdmaker-offline_0.1.0_amd64.deb
├── erdmaker-offline-0.1.0-1.x86_64.rpm
└── SHA256SUMS
```

- **AppImage** — double-click to run. May need `chmod +x` once.
- **.deb** — install with your package manager; it creates a desktop entry.
- **.rpm** — for RPM distributions.

`release/` is gitignored by design. Publish the files through GitHub Releases or CI.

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
npm run desktop:build          # .deb + .rpm
npm run desktop:build:appimage # AppImage (may need the workaround below)
```

Outputs:

```text
app/src-tauri/target/release/bundle/
├── appimage/
├── deb/
└── rpm/
```

## AppImage workaround

On minimal Linux environments, Tauri’s `linuxdeploy` GTK plugin can fail while collecting GTK modules. The AppDir and binary are usually built correctly before that step. You can package the AppDir manually:

```bash
cd app/src-tauri/target/release/bundle/appimage

chmod -R a+rX "ERD Maker Offline.AppDir"
chmod a+rx "ERD Maker Offline.AppDir/AppRun"

# Download appimagetool once
curl -L \
  https://github.com/AppImage/appimagetool/releases/download/continuous/appimagetool-x86_64.AppImage \
  -o /tmp/appimagetool
chmod +x /tmp/appimagetool

ARCH=x86_64 /tmp/appimagetool --appimage-extract-and-run \
  "ERD Maker Offline.AppDir" \
  "ERD Maker Offline_0.1.0_amd64.AppImage"
```

Copy the result to `release/linux/` and regenerate `SHA256SUMS`.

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
chmod +x release/linux/erdmaker-offline_0.1.0_amd64.AppImage
./release/linux/erdmaker-offline_0.1.0_amd64.AppImage
```

On this machine the AppImage was launched successfully with `--appimage-extract-and-run` when FUSE was unavailable.

## Tauri file access

The Rust side registers:

- `tauri-plugin-dialog`
- `tauri-plugin-fs`

The renderer detects Tauri with `isTauri()` and uses native open/save dialogs and file reads/writes. In a browser, it falls back to the File System Access API or download/upload.

Capabilities are in `app/src-tauri/capabilities/default.json` and allow read/write under `$HOME`, `$DOCUMENT`, `$DESKTOP` and `$DOWNLOAD`.

## Signing

These builds are unsigned. Linux does not require signing for AppImage/deb; Windows/macOS will show warnings until certificates are configured.
