# Testing

## Unit tests

```bash
cd app
npm test
```

Locations: `src/domain/domain.test.ts` and `src/themes/themes.test.ts`.

Covered:

- YAML round-trip of the sample diagram.
- Empty document round-trip.
- IDs, positions, flags, extension children and connections.
- Canonical serialisation stability.
- Dangling-reference rejection.
- Next-ID generation.
- Cascade deletion of attributes and extensions.
- Direct-neighbour computation.
- Bundled app/diagram theme loading.
- Aero Compact and Aero Compact Dark presence.
- Compact metric constraints on every bundled theme.
- Diagram theme file round-trip.
- Invalid theme rejection.
- Old theme migration preserving colours.

## Browser smoke tests

Start the dev server first:

```bash
cd app
npm run dev -- --host 127.0.0.1 --port 4173
```

Then:

```bash
cd app
npm run smoke
npm run smoke:neighbors
npm run smoke:export
```

`npm run smoke` covers:

- boot and title,
- add entity/relationship/attribute,
- relationship inspector,
- connection creation,
- multi-selection,
- node drag and undo,
- source dialog contains YAML,
- theme switch to Dark,
- whole-diagram PNG download,
- reload and localStorage recovery.

`npm run smoke:neighbors` covers:

- connection and attribute creation,
- clearing selection,
- `Ctrl+drag` of a relationship moving its entity and attribute neighbours,
- undo restoring the neighbours.

`npm run smoke:export` covers:

- multi-selection,
- Export → PNG selection,
- PNG signature and dimensions.

## Manual checks

Use the checklist in `docs/design/parity-checklist.md`.

## Future automation

- Add Playwright visual snapshots for each node kind and flag combination.
- Add an accessibility audit (axe-core).
- Add a CI workflow that runs typecheck, unit tests and browser smoke tests.
- Add a Tauri packaging smoke test that launches the AppImage.
- Add visual snapshots for Aero Compact and Aero Compact Dark.
- Add fuzz/property tests for YAML parser robustness.
- Add a large-document performance test (500+ nodes).
