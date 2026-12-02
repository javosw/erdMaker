import { lazy, Suspense, useEffect, useMemo } from "react";
import { ReactFlowProvider } from "@xyflow/react";
import { Toolbar } from "./components/Toolbar";
import { Canvas } from "./components/Canvas";
const SourceDialog = lazy(() =>
  import("./components/SourceDialog").then((module) => ({ default: module.SourceDialog })),
);
const ThemePanel = lazy(() =>
  import("./components/ThemePanel").then((module) => ({ default: module.ThemePanel })),
);
import { Toast } from "./components/Toast";
import { StatusBar } from "./components/StatusBar";
import { ThemeUpdateBanner } from "./components/ThemeUpdateBanner";
import { useDiagramStore } from "./store/useDiagramStore";
import { appThemeToCssVars, diagramThemeToCssVars, getAppTheme } from "./domain/theme";
import { useThemeStore } from "./store/useThemeStore";
import type { CSSProperties } from "react";

export default function App() {
  const diagramTheme = useDiagramStore((state) => state.document.meta.theme);
  const appThemeId = useThemeStore((state) => state.appThemeId);
  const appTheme = getAppTheme(appThemeId);
  const undo = useDiagramStore((state) => state.undo);
  const redo = useDiagramStore((state) => state.redo);
  const clearSelection = useDiagramStore((state) => state.clearSelection);
  const deleteSelected = useDiagramStore((state) => state.deleteSelected);
  const selectedIds = useDiagramStore((state) => state.selectedIds);
  const selectedConnectionId = useDiagramStore((state) => state.selectedConnectionId);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const editing =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target?.isContentEditable;

      if (editing) return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
        return;
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "y") {
        event.preventDefault();
        redo();
        return;
      }
      if (event.key === "Escape") {
        clearSelection();
      }
      if (
        (event.key === "Delete" || event.key === "Backspace") &&
        (selectedIds.length > 0 || selectedConnectionId !== null)
      ) {
        event.preventDefault();
        deleteSelected();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [clearSelection, deleteSelected, redo, selectedConnectionId, selectedIds.length, undo]);

  useEffect(() => {
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey) return;
      // React Flow already handles pinch over the canvas. Everywhere else this
      // stops WebKit/Chromium from scaling the whole application UI.
      event.preventDefault();
    };
    const onZoomKey = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      if (!["+", "-", "=", "0"].includes(event.key)) return;
      const target = event.target as HTMLElement | null;
      const editing =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target?.isContentEditable;
      if (editing) return;
      event.preventDefault();
    };
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onZoomKey);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onZoomKey);
    };
  }, []);

  const themeVars = useMemo(
    () => ({
      ...appThemeToCssVars(appTheme),
      ...diagramThemeToCssVars(diagramTheme),
    }),
    [appTheme, diagramTheme],
  );

  // Portals (Radix dialogs/menus) render under document.body, outside .app.
  // Mirror the theme variables on the root so every popup inherits the theme.
  useEffect(() => {
    const root = document.documentElement;
    for (const [name, value] of Object.entries(themeVars)) {
      root.style.setProperty(name, value);
    }
    root.style.colorScheme = appTheme.mode;
    root.dataset.theme = appTheme.id;
  }, [appTheme, diagramTheme, themeVars]);

  const style = {
    ...themeVars,
    colorScheme: appTheme.mode,
  } as CSSProperties;

  return (
    <div className="app" data-app-texture={appTheme.uiTexture} style={style}>
      <ReactFlowProvider>
        <Toolbar />
        <ThemeUpdateBanner />
        <main className="workspace">
          <Canvas />
        </main>
        <StatusBar />
      </ReactFlowProvider>
      <Suspense fallback={null}>
        <SourceDialog />
        <ThemePanel />
      </Suspense>
      <Toast />
    </div>
  );
}
