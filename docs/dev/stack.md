# Technology Stack and Licences

All runtime technologies are open source and free to use.

| Technology | Role | Licence |
|---|---|---|
| React 18 | UI runtime | MIT |
| TypeScript | Types | Apache-2.0 |
| Vite | Build/dev server | MIT |
| React Flow (`@xyflow/react`) | Infinite canvas, nodes, edges, selection | MIT |
| Zustand | Application state | MIT |
| Immer | Immutable document updates | MIT |
| Zod | Runtime schema validation | MIT |
| YAML (`yaml`) | Parser/serializer | ISC |
| CodeMirror 6 (`@uiw/react-codemirror`) | YAML source editor | MIT |
| Radix UI | Dialog/menu primitives | MIT |
| Lucide React | Icons | ISC |
| html-to-image | PNG rasterisation | MIT |
| vite-plugin-pwa | Service worker + manifest | MIT |
| Vitest | Unit tests | MIT |
| Playwright Core | Browser smoke tests | Apache-2.0 |
| Tauri 2 | Desktop shell | MIT/Apache-2.0 |
| tauri-plugin-dialog | Native open/save dialogs | MIT/Apache-2.0 |
| tauri-plugin-fs | Native file reads/writes | MIT/Apache-2.0 |

## Why these choices

- **React Flow** supplies infinite canvas, zoom/pan, selection, connectors and custom nodes. Konva would require rebuilding all of that.
- **Zustand + Immer** is a small state layer; the editor needs custom history transactions rather than Redux ceremony.
- **YAML + Zod** gives a human-readable native format with validation and deterministic serialisation.
- **Radix** gives accessible popups/dialogs without a design system lock-in.
- **Vite** replaces CRA and works on modern Node.
- **PWA** makes the web build installable and offline-capable without a native shell.
- **Tauri 2** provides a small native Linux executable and uses native file dialogs. The renderer detects Tauri and keeps the browser path as fallback.

## Deliberately excluded

- **GoJS / JointJS Rappid**: commercial licences.
- **tldraw**: check the current licence before distributing; not chosen for this open-source build.
- **SaaS storage/collaboration**: no backend is required for the offline app.
- **Backend frameworks**: there is no server in this rewrite.
- **Electron**: kept as a fallback, not used because the Tauri build is smaller.

## Future options

- **AntV X6** (MIT) if richer port/routing/history behaviour is needed.
- **Tauri 2** (MIT/Apache-2.0) for a lightweight native desktop package.
- **Electron** (MIT) if consistent Chromium rendering across operating systems is more important than bundle size.
- **ELK.js** (EPL-2.0) for automatic layout. Check the licence compatibility before bundling.
- **Yjs** (MIT) if real-time collaboration is added later.
