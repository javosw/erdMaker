import { useMemo, useState } from "react";
import { RefreshCw, Save, X } from "lucide-react";
import { useDiagramStore } from "../store/useDiagramStore";
import { useThemeStore } from "../store/useThemeStore";
import { useUiStore } from "../store/useUiStore";
import {
  DEFAULT_DIAGRAM_THEME_ID,
  DIAGRAM_THEMES,
  getDiagramTheme,
  uniqueThemeId,
} from "../themes/registry";
import {
  getThemeUpdateStatus,
  themeUpdateKey,
} from "../themes/updates";

export function ThemeUpdateBanner() {
  const documentTheme = useDiagramStore((state) => state.document.meta.theme);
  const setTheme = useDiagramStore((state) => state.setTheme);
  const userDiagramThemes = useThemeStore((state) => state.userDiagramThemes);
  const addUserDiagramTheme = useThemeStore((state) => state.addUserDiagramTheme);
  const showToast = useUiStore((state) => state.showToast);
  const [dismissed, setDismissed] = useState<string | null>(null);

  const libraryThemes = useMemo(
    () => [
      ...DIAGRAM_THEMES,
      ...userDiagramThemes.filter(
        (theme) => !DIAGRAM_THEMES.some((builtIn) => builtIn.id === theme.id),
      ),
    ],
    [userDiagramThemes],
  );
  const status = useMemo(
    () => getThemeUpdateStatus(documentTheme, libraryThemes),
    [documentTheme, libraryThemes],
  );
  const key = themeUpdateKey(status);

  if (status.kind === "current" || dismissed === key) return null;

  const applyLibraryTheme = () => {
    if (!status.libraryTheme) return;
    setTheme(status.libraryTheme);
    showToast(`Applied ${status.libraryTheme.name} revision ${status.libraryTheme.revision}.`, "success");
  };

  const applyDefaultTheme = () => {
    const theme = getDiagramTheme(DEFAULT_DIAGRAM_THEME_ID);
    setTheme(theme);
    showToast(`Applied ${theme.name}.`, "success");
  };

  const saveCurrentAsTheme = () => {
    const allIds = libraryThemes.map((theme) => theme.id);
    const name = `${status.documentTheme.name} (custom)`;
    const theme = {
      ...status.documentTheme,
      id: uniqueThemeId(name, allIds),
      name,
      revision: status.documentTheme.revision,
    };
    addUserDiagramTheme(theme);
    setTheme(theme);
    showToast(`Saved ${theme.name} to your themes.`, "success");
  };

  return (
    <div className="theme-update-banner" role="status">
      <div className="theme-update-copy">
        <strong>
          {status.kind === "update-available" && "Theme update available"}
          {status.kind === "modified" && "Embedded customized theme"}
          {status.kind === "embedded" && "Embedded theme"}
        </strong>
        <span>
          {status.kind === "update-available" && status.libraryTheme && (
            <>
              This diagram keeps revision {status.documentTheme.revision} of{" "}
              {status.documentTheme.name}. Revision {status.libraryTheme.revision} is
              available in your library.
            </>
          )}
          {status.kind === "modified" && (
            <>
              This diagram uses a customized snapshot of {status.documentTheme.name}.
              Applying the library theme would replace those colors.
            </>
          )}
          {status.kind === "embedded" && (
            <>
              {status.documentTheme.name} is embedded in this file and is not in your
              library. You can save it for reuse.
            </>
          )}
        </span>
      </div>
      <div className="theme-update-actions">
        {status.kind === "update-available" && (
          <button type="button" className="button primary" onClick={applyLibraryTheme}>
            <RefreshCw size={14} /> Apply update
          </button>
        )}
        {status.kind === "modified" && (
          <>
            <button type="button" className="button secondary" onClick={saveCurrentAsTheme}>
              <Save size={14} /> Save as theme
            </button>
            <button type="button" className="button ghost" onClick={applyLibraryTheme}>
              Reset to library
            </button>
          </>
        )}
        {status.kind === "embedded" && (
          <>
            <button type="button" className="button primary" onClick={applyDefaultTheme}>
              <RefreshCw size={14} /> Use default theme
            </button>
            <button type="button" className="button secondary" onClick={saveCurrentAsTheme}>
              <Save size={14} /> Save to my themes
            </button>
          </>
        )}
        <button
          type="button"
          className="icon-button"
          title="Keep current theme"
          onClick={() => setDismissed(key)}
        >
          <X size={15} />
        </button>
      </div>
    </div>
  );
}
