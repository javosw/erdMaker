import { useEffect, useRef, useState } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { useReactFlow } from "@xyflow/react";
import {
  BookOpen,
  CircleHelp,
  Code2,
  Download,
  FileDown,
  FilePlus2,
  FolderOpen,
  Image,
  Info,
  Keyboard,
  Palette,
  Redo2,
  Save,
  Undo2,
} from "lucide-react";
import { useDiagramStore } from "../store/useDiagramStore";
import { useUiStore } from "../store/useUiStore";
import { SHORTCUT_KEYS, shortcutLabel } from "../lib/shortcuts";
import { createEmptyDocument, createSampleDocument } from "../domain/document";
import { parseDiagramYaml, serializeDiagramYaml } from "../domain/schema";
import type { FileHandleLike } from "../lib/fileSystem";
import {
  downloadTextFile,
  openTextFile,
  sanitizeFileName,
  saveTextFile,
} from "../lib/fileSystem";
import { buildFlowNodes, type EerFlowNode } from "../lib/flowMapping";
import { parseExtensionChildSelectionId } from "../domain/edgeSelection";
import { exportDiagramImage } from "../lib/imageExport";
import { canvasTextureSource } from "../lib/textures";
import { CommitInput } from "./CommitInput";

function waitForCanvasPaint(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });
}

export function Toolbar() {
  const document = useDiagramStore((state) => state.document);
  const selectedIds = useDiagramStore((state) => state.selectedIds);
  const selectedConnectionId = useDiagramStore((state) => state.selectedConnectionId);
  const fileName = useDiagramStore((state) => state.fileName);
  const fileDirty = useDiagramStore((state) => state.fileDirty);
  const past = useDiagramStore((state) => state.past);
  const future = useDiagramStore((state) => state.future);
  const setTitle = useDiagramStore((state) => state.setTitle);
  const newDocument = useDiagramStore((state) => state.newDocument);
  const markSaved = useDiagramStore((state) => state.markSaved);
  const undo = useDiagramStore((state) => state.undo);
  const redo = useDiagramStore((state) => state.redo);
  const { fitView, getNodesBounds, screenToFlowPosition } = useReactFlow();
  const showToast = useUiStore((state) => state.showToast);
  const setSourceOpen = useUiStore((state) => state.setSourceOpen);
  const setThemeOpen = useUiStore((state) => state.setThemeOpen);
  const setHelpView = useUiStore((state) => state.setHelpView);
  const beginExport = useUiStore((state) => state.beginExport);
  const endExport = useUiStore((state) => state.endExport);
  const fileHandle = useRef<FileHandleLike | null>(null);
  const exportBusy = useRef(false);
  const [exportInFlight, setExportInFlight] = useState(false);

  useEffect(() => {
    window.document.title = `${document.meta.title} — ERD Maker`;
  }, [document.meta.title]);

  const flushFocusedEditor = () => {
    const active = window.document.activeElement;
    if (active instanceof HTMLElement) active.blur();
  };

  const focusCanvas = () => {
    window.setTimeout(() => fitView({ padding: 0.25, duration: 280 }), 50);
  };

  const handleNew = () => {
    if (fileDirty && !window.confirm("Discard the current unsaved changes?")) return;
    newDocument(createEmptyDocument(), "untitled.erd.yaml", true);
    fileHandle.current = null;
    focusCanvas();
  };

  const handleExample = () => {
    if (fileDirty && !window.confirm("Replace the current diagram with the example?")) return;
    newDocument(createSampleDocument(), "library-example.erd.yaml", true);
    fileHandle.current = null;
    focusCanvas();
  };

  const handleOpen = async () => {
    try {
      if (fileDirty && !window.confirm("Discard the current unsaved changes?")) return;
      const result = await openTextFile();
      if (!result) return;
      const next = parseDiagramYaml(result.text);
      newDocument(next, result.fileName);
      fileHandle.current = result.handle;
      focusCanvas();
      showToast(`Opened ${result.fileName}`, "success");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not open the file.", "error");
    }
  };

  const writeFile = async (handle: FileHandleLike | null, forcePicker: boolean) => {
    flushFocusedEditor();
    const current = useDiagramStore.getState().document;
    const text = serializeDiagramYaml(current);
    const suggestedName = sanitizeFileName(current.meta.title);
    try {
      return await saveTextFile(text, suggestedName, forcePicker ? null : handle);
    } catch (error) {
      if (!forcePicker && fileHandle.current) {
        fileHandle.current = null;
        return await saveTextFile(text, suggestedName, null);
      }
      throw error;
    }
  };

  const handleSave = async () => {
    try {
      const result = await writeFile(fileHandle.current, false);
      if (!result) return;
      fileHandle.current = result.handle;
      markSaved(result.fileName);
      showToast(`Saved ${result.fileName}`, "success");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not save the file.", "error");
    }
  };

  const handleSaveAs = async () => {
    try {
      const result = await writeFile(null, true);
      if (!result) return;
      fileHandle.current = result.handle;
      markSaved(result.fileName);
      showToast(`Saved ${result.fileName}`, "success");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not save the file.", "error");
    }
  };

  const handleDownloadYaml = async () => {
    try {
      flushFocusedEditor();
      const current = useDiagramStore.getState().document;
      await downloadTextFile(
        serializeDiagramYaml(current),
        sanitizeFileName(current.meta.title),
      );
      showToast("YAML copy downloaded.", "success");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not save the file.", "error");
    }
  };

  /**
   * React Flow measures nodes in flow coordinates, but edge labels and
   * cardinality glyphs are portaled HTML elements in screen coordinates. Union
   * both so a fixed export margin also covers labels that sit outside the
   * selected node boxes.
   */
  const measureExportBounds = (nodes: EerFlowNode[]) => {
    const base = getNodesBounds(nodes);
    let minX = base.x;
    let minY = base.y;
    let maxX = base.x + base.width;
    let maxY = base.y + base.height;

    const elements = window.document.querySelectorAll<HTMLElement>(
      ".react-flow__viewport .eer-edge-label, .react-flow__viewport .eer-cardinality, .react-flow__viewport .eer-extension-marker",
    );
    for (const element of elements) {
      if (
        element.classList.contains("eer-cardinality") &&
        !element.querySelector("g > *")
      ) {
        continue;
      }
      const style = window.getComputedStyle(element);
      if (style.display === "none" || style.visibility === "hidden") continue;
      const rect = element.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;
      for (const point of [
        { x: rect.left, y: rect.top },
        { x: rect.right, y: rect.top },
        { x: rect.left, y: rect.bottom },
        { x: rect.right, y: rect.bottom },
      ]) {
        const flow = screenToFlowPosition(point);
        minX = Math.min(minX, flow.x);
        minY = Math.min(minY, flow.y);
        maxX = Math.max(maxX, flow.x);
        maxY = Math.max(maxY, flow.y);
      }
    }

    return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
  };

  const handleExportImage = async (selectionOnly: boolean) => {
    if (exportBusy.current) return;
    exportBusy.current = true;
    setExportInFlight(true);
    let exportStarted = false;
    try {
      flushFocusedEditor();
      const state = useDiagramStore.getState();
      const selectionIds = selectionOnly ? [...state.selectedIds] : [];
      if (selectionOnly && state.selectedConnectionId) {
        const extensionChild = parseExtensionChildSelectionId(state.selectedConnectionId);
        if (extensionChild) {
          selectionIds.push(extensionChild.extensionId, extensionChild.entityId);
        } else {
          const connection = state.document.connections.find(
            (item) => item.id === state.selectedConnectionId,
          );
          if (connection) {
            selectionIds.push(connection.relationshipId, connection.entityId);
          }
        }
      }
      const uniqueSelectionIds = [...new Set(selectionIds)];
      const nodes = buildFlowNodes(state.document, uniqueSelectionIds);
      const visibleNodes = selectionOnly ? nodes.filter((node) => node.selected) : nodes;
      if (!visibleNodes.length) {
        throw new Error("Select at least one element before exporting the selection.");
      }
      const theme = state.document.meta.theme;
      // Both export modes rebuild the flow nodes as unselected, so selection
      // strokes and label resize grips never reach the PNG. Selection exports
      // keep only a snapshot of the selected elements; their edges and labels
      // are filtered while the snapshot is active.
      beginExport(selectionOnly ? "selection" : "full", uniqueSelectionIds);
      exportStarted = true;
      await waitForCanvasPaint();
      try {
        await exportDiagramImage({
          selectionOnly,
          bounds: measureExportBounds(visibleNodes),
          fileName: state.fileName,
          backgroundColor: theme.canvas,
          backgroundTexture: canvasTextureSource(theme),
        });
      } finally {
        endExport();
        exportStarted = false;
      }
      showToast(
        selectionOnly ? "Selection exported as PNG." : "Diagram exported as PNG.",
        "success",
      );
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not export the image.", "error");
    } finally {
      if (exportStarted) endExport();
      exportBusy.current = false;
      setExportInFlight(false);
    }
  };

  const actionRef = useRef({
    save: handleSave,
    saveAs: handleSaveAs,
    open: handleOpen,
    newDocument: handleNew,
  });
  actionRef.current = {
    save: handleSave,
    saveAs: handleSaveAs,
    open: handleOpen,
    newDocument: handleNew,
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      const key = event.key.toLowerCase();
      if (key === "s") {
        event.preventDefault();
        if (event.shiftKey) void actionRef.current.saveAs();
        else void actionRef.current.save();
      }
      if (key === "o") {
        event.preventDefault();
        void actionRef.current.open();
      }
      if (key === "n") {
        event.preventDefault();
        actionRef.current.newDocument();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <header className="toolbar">
      <div className="brand">
        <span className="brand-name">ERD Maker</span>
      </div>

      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <button type="button" className="toolbar-button">
            <FilePlus2 size={16} /> File
          </button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content className="menu-content" sideOffset={6} align="start">
            <DropdownMenu.Item className="menu-item" onSelect={handleNew}>
              <FilePlus2 size={15} /> New{" "}
              <span className="menu-shortcut">
                {shortcutLabel(SHORTCUT_KEYS.newDocument)}
              </span>
            </DropdownMenu.Item>
            <DropdownMenu.Item className="menu-item" onSelect={() => void handleOpen()}>
              <FolderOpen size={15} /> Open…{" "}
              <span className="menu-shortcut">{shortcutLabel(SHORTCUT_KEYS.open)}</span>
            </DropdownMenu.Item>
            <DropdownMenu.Item className="menu-item" onSelect={handleExample}>
              <FileDown size={15} /> Load example
            </DropdownMenu.Item>
            <DropdownMenu.Separator className="menu-separator" />
            <DropdownMenu.Item className="menu-item" onSelect={() => void handleSave()}>
              <Save size={15} /> Save{" "}
              <span className="menu-shortcut">{shortcutLabel(SHORTCUT_KEYS.save)}</span>
            </DropdownMenu.Item>
            <DropdownMenu.Item className="menu-item" onSelect={() => void handleSaveAs()}>
              <Save size={15} /> Save as…{" "}
              <span className="menu-shortcut">{shortcutLabel(SHORTCUT_KEYS.saveAs)}</span>
            </DropdownMenu.Item>
            <DropdownMenu.Item className="menu-item" onSelect={() => void handleDownloadYaml()}>
              <Download size={15} /> Download YAML copy
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>

      <div className="toolbar-group">
        <button
          type="button"
          className="toolbar-icon"
          title="Undo (Ctrl/Cmd+Z)"
          disabled={!past.length}
          onClick={undo}
        >
          <Undo2 size={17} />
        </button>
        <button
          type="button"
          className="toolbar-icon"
          title="Redo (Ctrl/Cmd+Shift+Z or Ctrl/Cmd+Y)"
          disabled={!future.length}
          onClick={redo}
        >
          <Redo2 size={17} />
        </button>
      </div>

      <div className="title-wrap">
        <CommitInput
          className="title-input"
          value={document.meta.title}
          maxLength={80}
          aria-label="Diagram title"
          onCommit={setTitle}
        />
        <span className={`dirty-dot ${fileDirty ? "is-dirty" : ""}`} title={fileDirty ? "Unsaved changes" : "Saved"} />
      </div>

      <div className="toolbar-group right">
        <button
          type="button"
          className="toolbar-button"
          title={`Theme — ${document.meta.theme.name}`}
          onClick={() => setThemeOpen(true)}
        >
          <Palette size={16} /> Theme
        </button>
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button type="button" className="toolbar-button">
              <Image size={16} /> Export
            </button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content className="menu-content" sideOffset={6} align="end">
              <DropdownMenu.Item
                className="menu-item"
                disabled={exportInFlight}
                onSelect={() => void handleExportImage(false)}
              >
                <Image size={15} /> PNG — whole diagram
              </DropdownMenu.Item>
              <DropdownMenu.Item
                className="menu-item"
                disabled={exportInFlight || (!selectedIds.length && !selectedConnectionId)}
                onSelect={() => void handleExportImage(true)}
              >
                <Image size={15} /> PNG — selection
              </DropdownMenu.Item>
              <DropdownMenu.Separator className="menu-separator" />
              <DropdownMenu.Item className="menu-item" onSelect={() => setSourceOpen(true)}>
                <Code2 size={15} /> Diagram source (YAML)
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button
              type="button"
              className="toolbar-button toolbar-help"
              title="Help"
              aria-label="Help"
            >
              <CircleHelp size={16} />
              <span className="toolbar-help-label">Help</span>
            </button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content className="menu-content" sideOffset={6} align="end">
              <DropdownMenu.Item
                className="menu-item"
                onSelect={() => setHelpView("instructions")}
              >
                <BookOpen size={15} /> User guide
              </DropdownMenu.Item>
              <DropdownMenu.Item
                className="menu-item"
                onSelect={() => setHelpView("shortcuts")}
              >
                <Keyboard size={15} /> Keyboard shortcuts
              </DropdownMenu.Item>
              <DropdownMenu.Separator className="menu-separator" />
              <DropdownMenu.Item
                className="menu-item"
                onSelect={() => setHelpView("about")}
              >
                <Info size={15} /> About ERD Maker
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </div>

      <div className="file-name" title={fileName}>
        {fileName}
      </div>
    </header>
  );
}
