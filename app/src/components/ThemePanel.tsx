import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Download, Save, Trash2, Upload, X } from "lucide-react";
import { useDiagramStore } from "../store/useDiagramStore";
import { useThemeStore } from "../store/useThemeStore";
import { useUiStore } from "../store/useUiStore";
import {
  APP_THEMES,
  DEFAULT_DIAGRAM_THEME_ID,
  DIAGRAM_THEMES,
  getDiagramTheme,
  uniqueThemeId,
} from "../themes/registry";
import { diagramThemeToFile, parseThemeFile } from "../themes/schema";
import {
  DIAGRAM_COLOR_FIELDS,
  DIAGRAM_METRIC_FIELDS,
  cloneTheme,
} from "../domain/theme";
import type { DiagramTheme } from "../domain/types";
import { downloadJsonFile, openThemeFile } from "../lib/fileSystem";
import { CommitInput } from "./CommitInput";

type Tab = "app" | "diagram" | "custom";

function AppSwatch({ theme }: { theme: (typeof APP_THEMES)[number] }) {
  return (
    <span
      className="theme-swatch app-swatch"
      style={{
        background: `linear-gradient(135deg, ${theme.uiBackgroundTop}, ${theme.uiBackgroundBottom})`,
        borderColor: theme.uiAccent,
        boxShadow: `inset 0 0 0 2px ${theme.uiPanel}`,
      }}
    />
  );
}

function DiagramSwatch({ theme }: { theme: DiagramTheme }) {
  return (
    <span
      className="theme-swatch"
      style={{
        background: `linear-gradient(135deg, ${theme.entityFill} 0 33%, ${theme.relationshipFill} 33% 66%, ${theme.attributeFill} 66% 100%)`,
        borderColor: theme.entityStroke,
      }}
    />
  );
}

export function ThemePanel() {
  const open = useUiStore((state) => state.themeOpen);
  const setOpen = useUiStore((state) => state.setThemeOpen);
  const showToast = useUiStore((state) => state.showToast);
  const document = useDiagramStore((state) => state.document);
  const setTheme = useDiagramStore((state) => state.setTheme);
  const appThemeId = useThemeStore((state) => state.appThemeId);
  const setAppThemeId = useThemeStore((state) => state.setAppThemeId);
  const userDiagramThemes = useThemeStore((state) => state.userDiagramThemes);
  const addUserDiagramTheme = useThemeStore((state) => state.addUserDiagramTheme);
  const removeUserDiagramTheme = useThemeStore((state) => state.removeUserDiagramTheme);
  const [tab, setTab] = useState<Tab>("diagram");

  const currentTheme = document.meta.theme;
  const allDiagramThemes = [
    ...DIAGRAM_THEMES,
    ...userDiagramThemes.filter(
      (theme) => !DIAGRAM_THEMES.some((builtIn) => builtIn.id === theme.id),
    ),
  ];
  const allIds = allDiagramThemes.map((theme) => theme.id);
  const isUserTheme = userDiagramThemes.some((theme) => theme.id === currentTheme.id);

  const updateTheme = (patch: Partial<DiagramTheme>) => {
    setTheme({ ...currentTheme, ...patch });
  };

  const applyDiagramTheme = (theme: DiagramTheme) => {
    setTheme(cloneTheme(theme));
    showToast(`Diagram theme: ${theme.name}`, "success");
  };

  const importTheme = async () => {
    try {
      const result = await openThemeFile();
      if (!result) return;
      const parsed = parseThemeFile(result.text);
      if (parsed.scope !== "diagram") {
        showToast("App themes are bundled by the app. Import a diagram theme instead.", "error");
        return;
      }
      const imported = parsed.theme;
      const id = DIAGRAM_THEMES.some((builtIn) => builtIn.id === imported.id)
        ? uniqueThemeId(imported.name, allIds)
        : imported.id;
      const theme = { ...imported, id };
      addUserDiagramTheme(theme);
      setTheme(theme);
      showToast(`Imported theme: ${theme.name}`, "success");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not import theme.", "error");
    }
  };

  const exportCurrentTheme = async () => {
    try {
      const file = diagramThemeToFile(currentTheme);
      await downloadJsonFile(
        JSON.stringify(file, null, 2),
        `${currentTheme.id || "theme"}.erd-theme.json`,
      );
      showToast("Theme exported.", "success");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not export theme.", "error");
    }
  };

  const saveCurrentTheme = () => {
    const name = window.prompt("Name for this diagram theme:", currentTheme.name);
    if (!name?.trim()) return;
    const id = uniqueThemeId(name, allIds);
    const theme = { ...currentTheme, id, name: name.trim() };
    addUserDiagramTheme(theme);
    setTheme(theme);
    showToast(`Saved theme: ${theme.name}`, "success");
  };

  const removeTheme = (id: string) => {
    const theme = userDiagramThemes.find((item) => item.id === id);
    if (!theme) return;
    if (!window.confirm(`Remove "${theme.name}" from your theme library?`)) return;
    removeUserDiagramTheme(id);
    if (currentTheme.id === id) setTheme(getDiagramTheme(DEFAULT_DIAGRAM_THEME_ID));
    showToast("Custom theme removed.", "info");
  };

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-content theme-dialog">
          <div className="dialog-head">
            <div>
              <Dialog.Title className="dialog-title">Themes</Dialog.Title>
              <Dialog.Description className="dialog-description">
                App themes style the shell. Diagram themes style the EER notation and travel
                inside the YAML document. Custom themes stay in your library.
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button type="button" className="icon-button" aria-label="Close">
                <X size={18} />
              </button>
            </Dialog.Close>
          </div>

          <div className="theme-tabs" role="tablist" aria-label="Theme categories">
            <button
              type="button"
              role="tab"
              id="theme-tab-app"
              aria-controls="theme-panel-app"
              aria-selected={tab === "app"}
              className={`theme-tab ${tab === "app" ? "active" : ""}`}
              onClick={() => setTab("app")}
            >
              App
            </button>
            <button
              type="button"
              role="tab"
              id="theme-tab-diagram"
              aria-controls="theme-panel-diagram"
              aria-selected={tab === "diagram"}
              className={`theme-tab ${tab === "diagram" ? "active" : ""}`}
              onClick={() => setTab("diagram")}
            >
              Diagram
            </button>
            <button
              type="button"
              role="tab"
              id="theme-tab-custom"
              aria-controls="theme-panel-custom"
              aria-selected={tab === "custom"}
              className={`theme-tab ${tab === "custom" ? "active" : ""}`}
              onClick={() => setTab("custom")}
            >
              Custom
            </button>
          </div>

          {tab === "app" && (
            <div
              className="theme-tab-panel"
              id="theme-panel-app"
              role="tabpanel"
              aria-labelledby="theme-tab-app"
            >
              <p className="muted">
                App themes are bundled with the application. To add one, drop a JSON file in
                <code> src/themes/app/</code> and rebuild. Changing an app theme never changes
                the diagram.
              </p>
              <div className="theme-presets">
                {APP_THEMES.map((theme) => (
                  <button
                    key={theme.id}
                    type="button"
                    className={`theme-preset ${appThemeId === theme.id ? "active" : ""}`}
                    onClick={() => {
                      setAppThemeId(theme.id);
                      showToast(`App theme: ${theme.name}`, "success");
                    }}
                  >
                    <AppSwatch theme={theme} />
                    <span>
                      {theme.name}
                      <small>{theme.mode}</small>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {tab === "diagram" && (
            <div
              className="theme-tab-panel"
              id="theme-panel-diagram"
              role="tabpanel"
              aria-labelledby="theme-tab-diagram"
            >
              <p className="muted">
                Apply a diagram theme to this document. It never changes node positions, and it
                never changes the app theme.
              </p>
              <div className="theme-presets">
                {allDiagramThemes.map((theme) => (
                  <button
                    key={theme.id}
                    type="button"
                    className={`theme-preset ${currentTheme.id === theme.id ? "active" : ""}`}
                    onClick={() => applyDiagramTheme(theme)}
                  >
                    <DiagramSwatch theme={theme} />
                    <span>
                      {theme.name}
                      <small>
                        {userDiagramThemes.some((item) => item.id === theme.id)
                          ? "custom"
                          : "bundled"}
                      </small>
                    </span>
                  </button>
                ))}
              </div>
              <p className="muted compact-note">
                Your imported and saved themes appear here too. Use the Custom tab to import,
                export, edit or remove them.
              </p>
            </div>
          )}

          {tab === "custom" && (
            <div
              className="theme-tab-panel"
              id="theme-panel-custom"
              role="tabpanel"
              aria-labelledby="theme-tab-custom"
            >
              <div className="theme-toolbar">
                <button type="button" className="button secondary" onClick={() => void importTheme()}>
                  <Upload size={15} /> Import theme
                </button>
                <button type="button" className="button secondary" onClick={() => void exportCurrentTheme()}>
                  <Download size={15} /> Export current
                </button>
                <button type="button" className="button secondary" onClick={saveCurrentTheme}>
                  <Save size={15} /> Save current
                </button>
              </div>

              <div className="theme-current">
                <DiagramSwatch theme={currentTheme} />
                <div>
                  <strong>{currentTheme.name}</strong>
                  <span>
                    {isUserTheme ? "Custom theme" : "Bundled theme / editable snapshot"}
                  </span>
                </div>
              </div>

              {userDiagramThemes.length > 0 && (
                <div className="theme-custom-list">
                  <span className="theme-custom-list-title">My themes</span>
                  {userDiagramThemes.map((theme) => (
                    <div
                      key={theme.id}
                      className={`theme-custom-row ${
                        currentTheme.id === theme.id ? "active" : ""
                      }`}
                    >
                      <button
                        type="button"
                        className="theme-custom-apply"
                        onClick={() => applyDiagramTheme(theme)}
                      >
                        <DiagramSwatch theme={theme} />
                        <span>{theme.name}</span>
                      </button>
                      <button
                        type="button"
                        className="icon-button"
                        title={`Remove ${theme.name}`}
                        aria-label={`Remove ${theme.name}`}
                        onClick={() => removeTheme(theme.id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="theme-meta">
                <label>
                  Theme name
                  <CommitInput
                    value={currentTheme.name}
                    maxLength={40}
                    onCommit={(name) => updateTheme({ name })}
                  />
                </label>
                <label>
                  Font family
                  <CommitInput
                    value={currentTheme.fontFamily}
                    maxLength={120}
                    onCommit={(fontFamily) => updateTheme({ fontFamily })}
                  />
                </label>
              </div>

              <div className="theme-colors">
                {DIAGRAM_COLOR_FIELDS.map((field) => (
                  <label key={field.key} className="color-field">
                    <input
                      type="color"
                      value={currentTheme[field.key] as string}
                      onChange={(event) => updateTheme({ [field.key]: event.target.value })}
                    />
                    <span>{field.label}</span>
                    <code>{currentTheme[field.key] as string}</code>
                  </label>
                ))}
              </div>

              <div className="theme-metrics">
                {DIAGRAM_METRIC_FIELDS.map((field) => (
                  <label key={field.key}>
                    {field.label}
                    <input
                      type="number"
                      min={field.min}
                      max={field.max}
                      step={field.step ?? 1}
                      value={currentTheme[field.key] as number}
                      onChange={(event) =>
                        updateTheme({ [field.key]: Number(event.target.value) })
                      }
                    />
                  </label>
                ))}
              </div>

              <p className="muted compact-note">
                Diagram themes are embedded in the YAML when you save. Importing or applying a
                theme never changes node positions. The separate theme file is a reusable
                template; this document keeps its own snapshot.
              </p>
            </div>
          )}

          <div className="dialog-actions">
            <div className="spacer" />
            <Dialog.Close asChild>
              <button type="button" className="button primary">
                Done
              </button>
            </Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
