import { useEffect, useRef } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { useReactFlow } from "@xyflow/react";
import {
  Code2,
  Download,
  FileDown,
  FilePlus2,
  FolderOpen,
  Image,
  Maximize,
  Palette,
  Plus,
  Redo2,
  Save,
  Undo2,
} from "lucide-react";
import { useDiagramStore } from "../store/useDiagramStore";
import { useUiStore } from "../store/useUiStore";
import { createEmptyDocument, createSampleDocument } from "../domain/document";
import { parseDiagramYaml, serializeDiagramYaml } from "../domain/schema";
import type { FileHandleLike } from "../lib/fileSystem";
import {
  downloadTextFile,
  openTextFile,
  sanitizeFileName,
  saveTextFile,
} from "../lib/fileSystem";
import { buildFlowNodes } from "../lib/flowMapping";
import { exportDiagramImage } from "../lib/imageExport";
import { staggeredSpawn } from "../lib/spawn";
import { CommitInput } from "./CommitInput";

export function Toolbar() {
  const document = useDiagramStore((state) => state.document);
  const selectedIds = useDiagramStore((state) => state.selectedIds);
  const fileName = useDiagramStore((state) => state.fileName);
  const fileDirty = useDiagramStore((state) => state.fileDirty);
  const past = useDiagramStore((state) => state.past);
  const future = useDiagramStore((state) => state.future);
  const setTitle = useDiagramStore((state) => state.setTitle);
  const newDocument = useDiagramStore((state) => state.newDocument);
  const markSaved = useDiagramStore((state) => state.markSaved);
  const undo = useDiagramStore((state) => state.undo);
  const redo = useDiagramStore((state) => state.redo);
  const addEntity = useDiagramStore((state) => state.addEntity);
  const addRelationship = useDiagramStore((state) => state.addRelationship);
  const addLabel = useDiagramStore((state) => state.addLabel);
  const { screenToFlowPosition, fitView, getNodesBounds } = useReactFlow();
  const showToast = useUiStore((state) => state.showToast);
  const setSourceOpen = useUiStore((state) => state.setSourceOpen);
  const setThemeOpen = useUiStore((state) => state.setThemeOpen);
  const fileHandle = useRef<FileHandleLike | null>(null);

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

  const addAtCenter = (kind: "entity" | "relationship" | "label") => {
    const point = screenToFlowPosition({
      x: window.innerWidth / 2,
      y: window.innerHeight / 2,
    });
    const spawn = staggeredSpawn(point.x, point.y, document.nodes.length);
    if (kind === "entity") addEntity(spawn.x, spawn.y);
    if (kind === "relationship") addRelationship(spawn.x, spawn.y);
    if (kind === "label") addLabel(spawn.x, spawn.y);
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

  const handleExportImage = async (selectionOnly: boolean) => {
    try {
      flushFocusedEditor();
      const state = useDiagramStore.getState();
      const nodes = buildFlowNodes(state.document, state.selectedIds);
      const visibleNodes = selectionOnly ? nodes.filter((node) => node.selected) : nodes;
      if (!visibleNodes.length) {
        throw new Error("Select at least one element before exporting the selection.");
      }
      await exportDiagramImage({
        nodes,
        selectionOnly,
        bounds: getNodesBounds(visibleNodes),
        fileName: state.fileName,
        backgroundColor: state.document.meta.theme.canvas,
      });
      showToast(
        selectionOnly ? "Selection exported as PNG." : "Diagram exported as PNG.",
        "success",
      );
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not export the image.", "error");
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
        <span className="brand-mark">ER</span>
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
              <FilePlus2 size={15} /> New <span className="menu-shortcut">Ctrl N</span>
            </DropdownMenu.Item>
            <DropdownMenu.Item className="menu-item" onSelect={() => void handleOpen()}>
              <FolderOpen size={15} /> Open… <span className="menu-shortcut">Ctrl O</span>
            </DropdownMenu.Item>
            <DropdownMenu.Item className="menu-item" onSelect={handleExample}>
              <FileDown size={15} /> Load example
            </DropdownMenu.Item>
            <DropdownMenu.Separator className="menu-separator" />
            <DropdownMenu.Item className="menu-item" onSelect={() => void handleSave()}>
              <Save size={15} /> Save <span className="menu-shortcut">Ctrl S</span>
            </DropdownMenu.Item>
            <DropdownMenu.Item className="menu-item" onSelect={() => void handleSaveAs()}>
              <Save size={15} /> Save as… <span className="menu-shortcut">Ctrl Shift S</span>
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
          title="Redo (Ctrl/Cmd+Shift+Z)"
          disabled={!future.length}
          onClick={redo}
        >
          <Redo2 size={17} />
        </button>
      </div>

      <div className="toolbar-group add-group">
        <button type="button" className="toolbar-button" onClick={() => addAtCenter("entity")}>
          <Plus size={15} /> Entity
        </button>
        <button
          type="button"
          className="toolbar-button"
          onClick={() => addAtCenter("relationship")}
        >
          <Plus size={15} /> Relationship
        </button>
        <button type="button" className="toolbar-button" onClick={() => addAtCenter("label")}>
          <Plus size={15} /> Label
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
        <button type="button" className="toolbar-button" onClick={() => setSourceOpen(true)}>
          <Code2 size={16} /> Source
        </button>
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
              <DropdownMenu.Item className="menu-item" onSelect={() => void handleExportImage(false)}>
                <Image size={15} /> PNG — whole diagram
              </DropdownMenu.Item>
              <DropdownMenu.Item
                className="menu-item"
                disabled={!selectedIds.length}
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
        <button
          type="button"
          className="toolbar-icon"
          title="Fit view"
          onClick={() => fitView({ padding: 0.2, duration: 280 })}
        >
          <Maximize size={17} />
        </button>
      </div>

      <div className="file-name" title={fileName}>
        {fileName}
      </div>
    </header>
  );
}
