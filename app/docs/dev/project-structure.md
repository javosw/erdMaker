# Project Structure

```text
app/
├── index.html
├── package.json
├── tsconfig.json
├── tsconfig.app.json
├── tsconfig.node.json
├── vite.config.ts
├── vitest.config.ts
├── docs/                   # documentation for this app
├── examples/               # full-syntax YAML showcase
├── release/                # packaged Linux artifacts (gitignored)
├── public/
│   ├── favicon.svg
│   └── icon.svg
├── scripts/
│   ├── smoke.mjs
│   ├── smoke-neighbors.mjs
│   ├── smoke-export-selection.mjs
│   ├── smoke-inspector.mjs
│   ├── smoke-inspector-bottom.mjs
│   ├── smoke-theme-tabs.mjs
│   ├── smoke-theme-matrix.mjs
│   ├── smoke-theme-reset.mjs
│   ├── smoke-dark-canvas.mjs
│   ├── smoke-default-theme.mjs
│   ├── smoke-extension-placement.mjs
│   ├── smoke-label.mjs
│   ├── smoke-helpers.mjs
│   ├── smoke-pinch-selection.mjs
│   ├── smoke-halo-connections.mjs
│   ├── bench-yaml.mjs
│   └── release.mjs
├── src-tauri/
│   ├── src/                Rust entrypoint + plugins
│   ├── capabilities/       native dialog/fs allowlist
│   ├── icons/
│   ├── tauri.conf.json
│   └── Cargo.toml
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── styles.css
    │
    ├── domain/
    │   ├── types.ts          DiagramNode, AppTheme, DiagramTheme
    │   ├── theme.ts          CSS variable mapping, field lists
    │   ├── document.ts       create, IDs, cascade delete, sample
    │   ├── edgeSelection.ts  encoded extension-child selection ids
    │   ├── schema.ts         Zod, YAML parse/serialize, validation
    │   ├── neighbors.ts      coherent Shift+drag cluster
    │   └── domain.test.ts    unit tests
    │
    ├── themes/
    │   ├── app/              bundled app themes (JSON)
    │   ├── diagram/          bundled diagram themes (JSON)
    │   ├── schema.ts         theme file schemas/codecs
    │   ├── registry.ts       import.meta.glob loading + normalization
    │   └── themes.test.ts    theme tests
    │
    ├── store/
    │   ├── useDiagramStore.ts  document, selection, viewport, history
    │   └── useUiStore.ts       toast, dialogs, inspector target, clean-export flag
    │
    ├── lib/
    │   ├── flowMapping.ts    domain → React Flow nodes/edges
    │   ├── shortcuts.ts      keyboard shortcut labels and groups
    │   ├── fileSystem.ts     open/save/download + File System Access API
    │   ├── imageExport.ts    PNG, crop, selection-only
    │   ├── textures.ts       seeded paper/grain SVG tiles and data URLs
    │   └── spawn.ts          staggered spawn positions
    │
    └── components/
        ├── Canvas.tsx        React Flow host, selection/drag/connect, add menu
        ├── Toolbar.tsx       file, undo/redo, export, theme, help
        ├── Inspector.tsx     floating editor for the selected node
        ├── HelpDialog.tsx    instructions, shortcuts and about
        ├── GithubIcon.tsx    GitHub mark for the About repository link
        ├── EmptyState.tsx
        ├── StatusBar.tsx
        ├── Toast.tsx
        ├── SourceDialog.tsx  CodeMirror YAML
        ├── ThemePanel.tsx
        ├── CommitInput.tsx
        ├── NodeHalo.tsx      shape-aware connection halo + edge anchors
        ├── AddNodeButton.tsx in-place add confirmation
        ├── nodes/
        │   ├── NodeTexture.tsx   SVG paper/grain pattern paint server
        │   ├── EntityNodeView.tsx
        │   ├── RelationshipNodeView.tsx
        │   ├── AttributeNodeView.tsx
        │   ├── ExtensionNodeView.tsx
        │   └── LabelNodeView.tsx
        └── edges/
            ├── EerEdge.tsx   line + cardinality + extension markers
            └── EerConnectionLine.tsx
```

## Responsibilities

- `domain/` is framework-independent. It can be tested in Node.
- `store/` owns the document, history and UI state. It does not import React.
- `lib/flowMapping.ts` is the only bridge between the domain and React Flow.
- `components/nodes` and `components/edges` are presentation only. They read the domain node from `data.node`.
- `lib/fileSystem.ts` is the only place that touches files.
- `lib/imageExport.ts` is the only place that rasterises the canvas.

## Adding a new node kind

1. Add a variant to `DiagramNode` in `domain/types.ts`.
2. Add a Zod schema and include it in `diagramNodeSchema`.
3. Add creation/update/delete behaviour in the store.
4. Add a custom node component and register it in `nodeTypes`.
5. Add a node halo if it needs connections.
6. Add edge mapping if it participates in links.
7. Add inspector form.
8. Add theme tokens if it needs new colours.
9. Update `app/docs/design/visual-language.md` and the parity checklist.
10. Add a round-trip test and a smoke step.
