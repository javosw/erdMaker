# Build and Run

The current deliverable is a static **Progressive Web App**. It runs entirely in the browser, works offline after the first load and does not require a backend.

## Install dependencies

```bash
cd app
npm ci
```

Use `npm install` if the lockfile is being changed during development.

## Development server

```bash
cd app
npm run dev
```

## Production build

```bash
cd app
npm run build
```

This runs `tsc -b` and `vite build`. The output is `app/dist/`.

## Preview

```bash
cd app
npm run preview
```

## Serve the static build

Any static file server works:

```bash
cd app
npx serve dist
```

For SPA routing there is no client router, so no rewrite rules are required. The app is a single page.

## Desktop build

```bash
cd app
export PATH="$HOME/.cargo/bin:$PATH"
npm run desktop:build          # deb + rpm
npm run desktop:build:appimage # AppImage
```

This produces Tauri bundles in `app/src-tauri/target/release/bundle/`. The Linux artifacts are copied to `app/release/linux/`. See [Linux executable](linux-executable.md).

## Install as a PWA

1. Build the app.
2. Serve `dist/` over HTTPS (or localhost).
3. Open it in a Chromium-based browser.
4. Use the browser’s **Install** action.

The service worker precaches the app shell and static assets. Runtime data never leaves the browser.

## What is in `dist/`

```text
dist/
├── index.html
├── manifest.webmanifest
├── registerSW.js
├── sw.js
├── workbox-*.js
├── favicon.svg
├── icon.svg
├── icon-192.png
├── icon-512.png
└── assets/
    ├── index-*.js
    ├── index-*.css
    └── index-*.js.map
```

`dist/` is generated and gitignored. Do not commit build output.
