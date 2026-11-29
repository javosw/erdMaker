import { useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import CodeMirror from "@uiw/react-codemirror";
import { yaml } from "@codemirror/lang-yaml";
import { Check, Clipboard, Download, X } from "lucide-react";
import { useDiagramStore } from "../store/useDiagramStore";
import { useUiStore } from "../store/useUiStore";
import { useThemeStore } from "../store/useThemeStore";
import { getAppTheme } from "../domain/theme";
import {
  formatDiagramYaml,
  parseDiagramYaml,
  serializeDiagramYaml,
} from "../domain/schema";
import { downloadTextFile, sanitizeFileName } from "../lib/fileSystem";

export function SourceDialog() {
  const open = useUiStore((state) => state.sourceOpen);
  const setOpen = useUiStore((state) => state.setSourceOpen);
  const showToast = useUiStore((state) => state.showToast);
  const document = useDiagramStore((state) => state.document);
  const appTheme = getAppTheme(useThemeStore((state) => state.appThemeId));
  const replaceDocument = useDiagramStore((state) => state.replaceDocument);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setDraft(serializeDiagramYaml(document));
      setError(null);
    }
  }, [open, document]);

  const apply = () => {
    try {
      const next = parseDiagramYaml(draft);
      replaceDocument(next);
      setError(null);
      setOpen(false);
      showToast("Source applied.", "success");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Invalid YAML.");
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(draft);
      showToast("Source copied to clipboard.", "success");
    } catch {
      showToast("Could not access the clipboard.", "error");
    }
  };

  const download = async () => {
    try {
      await downloadTextFile(draft, sanitizeFileName(document.meta.title));
      showToast("YAML copy downloaded.", "success");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not save the file.", "error");
    }
  };

  const format = () => {
    try {
      setDraft(formatDiagramYaml(draft));
      setError(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Invalid YAML.");
    }
  };

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-content source-dialog">
          <div className="dialog-head">
            <div>
              <Dialog.Title className="dialog-title">Diagram source</Dialog.Title>
              <Dialog.Description className="dialog-description">
                The YAML below is the same native document used by Save/Open. Apply it to replace
                the current diagram; every id, position and flag is preserved.
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button type="button" className="icon-button" aria-label="Close">
                <X size={18} />
              </button>
            </Dialog.Close>
          </div>
          <div className="source-editor">
            <CodeMirror
              value={draft}
              height="56vh"
              theme={appTheme.mode === "dark" ? "dark" : "light"}
              extensions={[yaml()]}
              onChange={(value) => {
                setDraft(value);
                if (error) setError(null);
              }}
              basicSetup={{
                lineNumbers: true,
                foldGutter: true,
                highlightActiveLine: true,
                bracketMatching: true,
              }}
            />
          </div>
          {error && <pre className="source-error">{error}</pre>}
          <div className="dialog-actions">
            <button type="button" className="button ghost" onClick={copy}>
              <Clipboard size={15} /> Copy
            </button>
            <button type="button" className="button ghost" onClick={() => void download()}>
              <Download size={15} /> Download
            </button>
            <button type="button" className="button ghost" onClick={format}>
              Format
            </button>
            <div className="spacer" />
            <Dialog.Close asChild>
              <button type="button" className="button ghost">
                Cancel
              </button>
            </Dialog.Close>
            <button type="button" className="button primary" onClick={apply}>
              <Check size={15} /> Apply source
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
