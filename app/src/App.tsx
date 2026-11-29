import { lazy, Suspense, useEffect } from "react";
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
      if ((event.key === "Delete" || event.key === "Backspace") && selectedIds.length) {
        event.preventDefault();
        deleteSelected();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [clearSelection, deleteSelected, redo, selectedIds.length, undo]);

  const style = {
    ...appThemeToCssVars(appTheme),
    ...diagramThemeToCssVars(diagramTheme),
    colorScheme: appTheme.mode,
  } as CSSProperties;

  return (
    <div className="app" style={style}>
      <ReactFlowProvider>
        <Toolbar />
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
