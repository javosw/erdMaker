# Legacy Architecture (Reference)

> The legacy app lives in the repository root (`src/`) and is the source of the visual logic documented in `editor-visual-logic.md`. The new offline app lives in `app/` and does not import legacy code.

## Stack

| Layer | Technology |
|---|---|
| Build | Create React App 5, `react-scripts`, Node 16.18.1 |
| UI | React 17, Material UI 4 (menus/icons only), SCSS |
| State | Redux 4 + `react-redux` 7, no middleware |
| Canvas | `react-konva` 17 / Konva |
| Routing | React Router 5 |
| HTTP | Axios 0.21 with cookie session (`withCredentials`) |
| PWA | Workbox service worker, optional via `REACT_APP_PWA_ON` |
| Files | Server-side `.erdm` codec, `js-file-download`, canvas-to-JPG |

## Runtime layers

```text
index.js
  ├─ creates Redux store, hydrates from localStorage, saves on every action
  ├─ Provider
  ├─ App router
  └─ service worker registration

App
  ├─ /editor → Editor → Tools + Surface
  │                       Surface → Entity/Relationship/Attribute/Extension/Label
  │                       Surface → Properties → specific property panel
  └─ layout → Home / Login / Register / Profile / About / ResetPassword / ServerMessage

globalFuncs / diagramRequests / userRequests
  ├─ import the store singleton
  ├─ call axios
  └─ dispatch actions
```

## Redux slices

| Slice | Contents |
|---|---|
| `components` | `entities`, `relationships`, `attributes`, `extensions`, `labels`, `count` |
| `selector` | `current { type, id, parentId }`, `selectionExists` |
| `general` | `serverTime`, `activeDiagramId`, `diagramFetched`, `sidepanelWidth` |
| `meta` | `title` |
| `user` | session/profile/diagram lists |

## Document model

- Numeric global IDs; `count` is monotonic and never decreases.
- Attributes nest through `parentId`.
- A relationship owns its `connections`.
- An extension owns `xconnections` (child entity references).
- `connectionCount` is denormalised on each entity.
- Only positions and sizes are persisted; lines, anchors and cardinality glyphs are derived at render time.

## Persistence planes

1. **Local**: `store.subscribe` serialises the whole store to `localStorage` on every action.
2. **Cloud**: `Tools` posts `{ components, meta }` to `/diagram/savediagram` every `savePeriod` ms.
3. **Files**: server-side export/import of `.erdm`; image export is local canvas-to-JPG.

## API surface

- User: `register`, `login`, `logout`, `profile`, `editprofile`, `changepassword`, `forgotpassword`, `resetpassword`, `resend`.
- Diagram: `getdiagram`, `savediagram`, `duplicatediagram`, `deletediagram`, `exportdiagram`, `importdiagram`.

The backend is not in this repository.

## Known defects and risks

- `DELETE_RELATIONSHIP` mutates the previous state's entity objects.
- Importing a file does not clear `activeDiagramId`, so autosave can overwrite a cloud diagram.
- Redux reducers read `document.querySelector`, `window.innerWidth` and scroll positions.
- Dragging dispatches on every pointer move and serialises the entire store to `localStorage`.
- Fixed canvas, no zoom/pan/multi-select/undo.
- `REACT_APP_PWA_ON="false"` is truthy.
- `lodash` is imported but not declared in `package.json`.
- No tests.
- The legacy app cannot install dependencies on Node 22 because `node-sass@8` has no compatible binary; use Node 16 or replace it with `sass`.
