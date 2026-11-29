# Dark-Mode Canvas Bug (Post-Mortem)

Status: fixed.

## Symptoms

In the web build, the diagram area could start completely black even though the
document used **Classic Compact**, whose canvas token is `#ffffff`.

- Changing the diagram theme changed the React Flow container background but
  the visible canvas stayed black.
- Changing the app theme appeared not to affect the canvas, which was correct,
  but made the bug look like an app/diagram theme coupling problem.
- The issue only appeared when the operating system or browser preferred a dark
  colour scheme.

## Root cause

React Flow renders its dot pattern in an SVG:

```html
<svg class="react-flow__background">...</svg>
```

That SVG sits above `.react-flow` and has its own background:

```css
.react-flow__background {
  background-color: var(
    --xy-background-color-props,
    var(--xy-background-color, var(--xy-background-color-default))
  );
}

/* React Flow 13 default */
--xy-background-color-default: light-dark(transparent, #141414);
```

`.react-flow` itself declares `color-scheme: light dark`, so the `light-dark()`
value resolves against the **system/OS preference**, not against the app theme.
With a dark system preference, the SVG painted `#141414` over the diagram
canvas.

The diagram theme was working: `.react-flow` had the correct
`background-color: #ffffff`. The SVG simply covered it.

## Evidence

Reproduced with Chromium `colorScheme: "dark"` and Classic Compact:

```text
--erd-canvas:                  #ffffff
.react-flow background:        rgb(255, 255, 255)
.react-flow__background svg:   rgb(20, 20, 20)
actual canvas pixel:           rgb(20, 20, 20)
```

After passing the theme canvas to the Background component:

```text
.react-flow__background svg:   rgb(255, 255, 255)
actual canvas pixel:           rgb(255, 255, 255)
```

## Fix

`app/src/components/Canvas.tsx` now passes the diagram canvas explicitly:

```tsx
<Background
  variant={BackgroundVariant.Dots}
  gap={22}
  size={1.4}
  color="var(--erd-grid)"
  bgColor={document.meta.theme.canvas}
/>
```

`bgColor` sets `--xy-background-color-props`, bypassing React Flow's
`light-dark()` default. The SVG now always paints the diagram theme canvas and
cannot be affected by the app theme or the OS colour scheme.

## Why the existing tests missed it

The browser smoke tests ran with Playwright's default light colour scheme. In
light mode `light-dark(transparent, #141414)` resolves to `transparent`, so the
SVG did not cover the canvas. The tests checked `--erd-canvas` and the
`.react-flow` background, but not the SVG's computed background or the final
pixel.

## Regression test

`npm run smoke:dark-canvas` starts Chromium with `colorScheme: "dark"` and
checks:

1. Classic starts with a white `.react-flow__background` SVG.
2. High Contrast Reserved Dark paints `#0f172a`.
3. Switching the app to Aero Compact Dark does not change that canvas.
4. Switching back to Classic restores white.
5. High Contrast Colorful paints `#fffdf7`.
6. No console or page errors.

## Guardrails kept

- `.react-flow` and `.canvas-shell` still have a white CSS fallback for an
  unresolved `--erd-canvas`.
- An embedded theme that is not in the library still offers **Use default
  theme**.
- Theme matrix tests run all bundled app and diagram themes independently.

These are safeguards; the actual bug fix is the explicit `bgColor` prop.
