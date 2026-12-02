import { useId, useMemo, useState, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  Check,
  ChevronDown,
  Download,
  Save,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useDiagramStore } from "../store/useDiagramStore";
import { useThemeStore } from "../store/useThemeStore";
import { useUiStore } from "../store/useUiStore";
import {
  APP_THEMES,
  DEFAULT_DIAGRAM_THEME_ID,
  DIAGRAM_THEMES,
  getAppTheme,
  getDiagramTheme,
  uniqueThemeId,
} from "../themes/registry";
import { diagramThemeToFile, parseThemeFile } from "../themes/schema";
import {
  DIAGRAM_COLOR_FIELDS,
  DIAGRAM_METRIC_FIELDS,
  DIAGRAM_TEXTURE_FIELDS,
  DIAGRAM_TEXTURE_OPTIONS,
  cloneTheme,
} from "../domain/theme";
import type { AppTheme, DiagramTheme } from "../domain/types";
import { downloadJsonFile, openThemeFile } from "../lib/fileSystem";
import { textureDataUrl } from "../lib/textures";
import { NodeTexturePattern } from "./nodes/NodeTexture";
import { CommitInput } from "./CommitInput";

type Tab = "app" | "diagram" | "custom";

const COLOR_GROUPS: Array<{ label: string; keys: Array<keyof DiagramTheme> }> = [
  { label: "Canvas", keys: ["canvas", "grid"] },
  {
    label: "Entity",
    keys: ["entityFill", "entityFillAlt", "entityStroke", "entityText"],
  },
  {
    label: "Relationship",
    keys: ["relationshipFill", "relationshipFillAlt", "relationshipStroke"],
  },
  {
    label: "Attribute",
    keys: ["attributeFill", "attributeFillAlt", "attributeStroke"],
  },
  {
    label: "Extension",
    keys: ["extensionFill", "extensionFillAlt", "extensionStroke"],
  },
  {
    label: "Lines, labels & halo",
    keys: [
      "edge",
      "edgeSelected",
      "labelFill",
      "labelStroke",
      "labelText",
      "labelResizeFill",
      "labelScrollbarThumb",
      "labelScrollbarTrack",
      "selection",
      "selectionBoxStroke",
      "connectionHalo",
    ],
  },
];

function DiagramThumb({ theme }: { theme: DiagramTheme }) {
  const textureId = `thumb-texture-${theme.id}`;
  return (
    <svg className="theme-thumb" viewBox="0 0 82 50" aria-hidden="true">
      <defs>
        <NodeTexturePattern
          id={textureId}
          kind={theme.canvasTexture}
          color={theme.edge}
          opacity={theme.textureStrength}
        />
      </defs>
      <rect width="82" height="50" fill={theme.canvas} />
      {theme.canvasTexture !== "none" && (
        <rect width="82" height="50" fill={`url(#${textureId})`} />
      )}
      <rect x="5" y="10" width="28" height="18" rx={theme.nodeRadius} fill={theme.entityFill} stroke={theme.entityStroke} strokeWidth="1.2" />
      <polygon points="47,5 64,19 47,33 30,19" fill={theme.relationshipFill} stroke={theme.relationshipStroke} strokeWidth="1.2" />
      <ellipse cx="70" cy="11" rx="10" ry="6" fill={theme.attributeFill} stroke={theme.attributeStroke} strokeWidth="1.2" />
      <circle cx="70" cy="39" r="6" fill={theme.extensionFill} stroke={theme.extensionStroke} strokeWidth="1.2" />
      <line x1="33" y1="19" x2="42" y2="19" stroke={theme.edge} strokeWidth="1.2" />
      <line x1="54" y1="14" x2="62" y2="11" stroke={theme.edge} strokeWidth="1.2" />
      <line x1="54" y1="25" x2="65" y2="35" stroke={theme.edge} strokeWidth="1.2" />
    </svg>
  );
}

function AppPreview({ theme }: { theme: AppTheme }) {
  const radius = `${theme.uiRadius}px`;
  const borderWidth = `${theme.uiBorderWidth}px`;
  return (
    <div
      className="theme-preview theme-preview-app"
      style={{
        background:
          theme.uiTexture === "flow"
            ? `radial-gradient(ellipse 80% 60% at 15% 10%, ${theme.uiAccent}33, transparent 65%), radial-gradient(ellipse 55% 50% at 85% 90%, ${theme.uiAccentLine}33, transparent 70%), linear-gradient(180deg, ${theme.uiBackgroundTop}, ${theme.uiBackgroundBottom})`
            : `linear-gradient(180deg, ${theme.uiBackgroundTop}, ${theme.uiBackgroundBottom})`,
        border: `${borderWidth} solid ${theme.uiBorder}`,
        fontFamily: theme.uiFontFamily,
      }}
    >
      <div
        className="app-preview-toolbar"
        style={{
          background: `linear-gradient(180deg, ${theme.uiPanelTop}, ${theme.uiPanelBottom})`,
          borderBottom: `${theme.uiAccentLineWidth}px solid ${theme.uiAccentLine}`,
        }}
      >
        <span
          className="app-preview-mark"
          style={{
            background: theme.uiAccent,
            color: theme.uiAccentText,
            borderRadius: radius,
          }}
        >
          ER
        </span>
        <span className="app-preview-brand" style={{ color: theme.uiText }}>
          ERD Maker
        </span>
        <span
          className="app-preview-chip"
          style={{
            border: `${borderWidth} solid ${theme.uiBorder}`,
            color: theme.uiMuted,
            borderRadius: radius,
          }}
        >
          File
        </span>
        <span
          className="app-preview-chip"
          style={{
            border: `${borderWidth} solid ${theme.uiBorder}`,
            color: theme.uiMuted,
            borderRadius: radius,
          }}
        >
          Theme
        </span>
        <span className="app-preview-title" style={{ color: theme.uiText }}>
          School
        </span>
        <span className="app-preview-dot" style={{ background: theme.uiAccent }} />
      </div>

      <div className="app-preview-body">
        <div
          className="app-preview-canvas"
          style={{
            backgroundColor: theme.uiBackground,
            backgroundImage: `radial-gradient(${theme.uiBorder} 0.8px, transparent 0.8px)`,
            backgroundSize: "12px 12px",
          }}
        >
          <span
            className="app-preview-entity is-top"
            style={{
              background: theme.uiPanel,
              border: `${borderWidth} solid ${theme.uiBorder}`,
              borderRadius: radius,
            }}
          />
          <span
            className="app-preview-entity is-selected"
            style={{
              background: theme.uiPanel,
              border: `${borderWidth} solid ${theme.uiAccent}`,
              borderRadius: radius,
              boxShadow: `0 0 0 2px ${theme.uiAccent}33`,
            }}
          />
          <span
            className="app-preview-entity is-bottom"
            style={{
              background: theme.uiPanelTop,
              border: `${borderWidth} solid ${theme.uiBorder}`,
              borderRadius: radius,
            }}
          />
          <span
            className="app-preview-connector is-one"
            style={{ background: theme.uiMuted }}
          />
          <span
            className="app-preview-connector is-two"
            style={{ background: theme.uiMuted }}
          />
        </div>

        <div
          className="app-preview-panel"
          style={{
            background: theme.uiPanel,
            border: `${borderWidth} solid ${theme.uiBorder}`,
            borderRadius: radius,
            boxShadow: `0 8px 18px ${theme.uiText}1f`,
          }}
        >
          <span className="app-preview-panel-title" style={{ color: theme.uiText }}>
            Entity
          </span>
          <span className="app-preview-field-label" style={{ color: theme.uiMuted }}>
            Name
          </span>
          <span
            className="app-preview-input"
            style={{
              background: theme.uiBackground,
              border: `${borderWidth} solid ${theme.uiBorder}`,
              borderRadius: radius,
            }}
          >
            <span style={{ background: theme.uiText }} />
          </span>
          <span className="app-preview-field-label" style={{ color: theme.uiMuted }}>
            Type
          </span>
          <span
            className="app-preview-input"
            style={{
              background: theme.uiBackground,
              border: `${borderWidth} solid ${theme.uiBorder}`,
              borderRadius: radius,
            }}
          >
            <span style={{ background: theme.uiMuted }} />
          </span>
          <span
            className="app-preview-action"
            style={{
              background: theme.uiAccent,
              color: theme.uiAccentText,
              borderRadius: radius,
            }}
          >
            Add attribute
          </span>
        </div>
      </div>

      <div
        className="app-preview-status"
        style={{
          background: theme.uiPanel,
          borderTop: `${borderWidth} solid ${theme.uiBorder}`,
          color: theme.uiMuted,
        }}
      >
        <span>2 entities · 2 connections</span>
        <span style={{ color: theme.uiAccent }}>1 selected</span>
      </div>
    </div>
  );
}

function DiagramPreview({ theme }: { theme: DiagramTheme }) {
  const id = useId().replace(/:/g, "");
  const gridId = `preview-grid-${id}`;
  const entityFill = `preview-entity-${id}`;
  const relationshipFill = `preview-relationship-${id}`;
  const attributeFill = `preview-attribute-${id}`;
  const extensionFill = `preview-extension-${id}`;
  const textureId = `preview-texture-${id}`;
  const canvasTexture = textureDataUrl(
    theme.canvasTexture,
    theme.edge,
    theme.textureStrength * 0.5,
  );

  return (
    <div
      className="theme-preview"
      style={{
        backgroundColor: theme.canvas,
        backgroundImage: canvasTexture,
        backgroundRepeat: canvasTexture ? "repeat" : undefined,
      }}
    >
      <svg viewBox="0 0 420 220" role="img" aria-label={`${theme.name} preview`}>
        <defs>
          <pattern id={gridId} width="20" height="20" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1" fill={theme.grid} />
          </pattern>
          <NodeTexturePattern
            id={textureId}
            kind={theme.nodeTexture}
            color={theme.edge}
            opacity={theme.textureStrength}
          />
          <linearGradient id={entityFill} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={theme.entityFill} />
            <stop offset="100%" stopColor={theme.entityFillAlt} />
          </linearGradient>
          <linearGradient id={relationshipFill} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={theme.relationshipFill} />
            <stop offset="100%" stopColor={theme.relationshipFillAlt} />
          </linearGradient>
          <linearGradient id={attributeFill} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={theme.attributeFill} />
            <stop offset="100%" stopColor={theme.attributeFillAlt} />
          </linearGradient>
          <linearGradient id={extensionFill} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={theme.extensionFill} />
            <stop offset="100%" stopColor={theme.extensionFillAlt} />
          </linearGradient>
        </defs>

        <rect width="420" height="220" fill={`url(#${gridId})`} />
        <rect
          x="25"
          y="65"
          width="105"
          height="54"
          rx={theme.nodeRadius}
          fill={`url(#${entityFill})`}
          stroke={theme.entityStroke}
          strokeWidth={theme.nodeBorderWidth}
        />
        {theme.nodeTexture !== "none" && (
          <rect
            x="25"
            y="65"
            width="105"
            height="54"
            rx={theme.nodeRadius}
            fill={`url(#${textureId})`}
            stroke="none"
          />
        )}
        <rect
          x="20"
          y="60"
          width="115"
          height="64"
          rx={theme.nodeRadius}
          fill="none"
          stroke={theme.connectionHalo}
          strokeWidth={theme.connectionHaloWidth}
          opacity="0.8"
        />
        <text
          x="77"
          y="96"
          textAnchor="middle"
          fill={theme.entityText}
          fontFamily={theme.fontFamily}
          fontSize={theme.fontSize}
          fontWeight={theme.fontWeight}
        >
          Entity
        </text>

        <polygon
          points="235,52 290,92 235,132 180,92"
          fill={`url(#${relationshipFill})`}
          stroke={theme.relationshipStroke}
          strokeWidth={theme.nodeBorderWidth}
          strokeLinejoin="miter"
        />
        {theme.nodeTexture !== "none" && (
          <polygon
            points="235,52 290,92 235,132 180,92"
            fill={`url(#${textureId})`}
            stroke="none"
            strokeLinejoin="miter"
          />
        )}
        <text
          x="235"
          y="96"
          textAnchor="middle"
          fill={theme.relationshipStroke}
          fontFamily={theme.fontFamily}
          fontSize={theme.fontSize}
          fontWeight={theme.fontWeight}
        >
          Rel
        </text>

        <ellipse
          cx="352"
          cy="72"
          rx="45"
          ry="24"
          fill={`url(#${attributeFill})`}
          stroke={theme.attributeStroke}
          strokeWidth={theme.nodeBorderWidth}
        />
        {theme.nodeTexture !== "none" && (
          <ellipse
            cx="352"
            cy="72"
            rx="45"
            ry="24"
            fill={`url(#${textureId})`}
            stroke="none"
          />
        )}
        <ellipse
          cx="352"
          cy="72"
          rx="49"
          ry="28"
          fill="none"
          stroke={theme.selection}
          strokeWidth={theme.edgeSelectedWidth}
        />
        <text
          x="352"
          y="76"
          textAnchor="middle"
          fill={theme.attributeStroke}
          fontFamily={theme.fontFamily}
          fontSize={theme.fontSize}
          fontWeight={theme.fontWeight}
        >
          Attribute
        </text>

        <circle
          cx="350"
          cy="168"
          r="23"
          fill={`url(#${extensionFill})`}
          stroke={theme.extensionStroke}
          strokeWidth={theme.nodeBorderWidth}
        />
        {theme.nodeTexture !== "none" && (
          <circle
            cx="350"
            cy="168"
            r="23"
            fill={`url(#${textureId})`}
            stroke="none"
          />
        )}
        <text
          x="350"
          y="173"
          textAnchor="middle"
          fill={theme.extensionStroke}
          fontFamily={theme.fontFamily}
          fontSize={theme.fontSize}
          fontWeight="800"
        >
          d
        </text>

        <line x1="130" y1="92" x2="180" y2="92" stroke={theme.edge} strokeWidth={theme.edgeWidth} />
        <line x1="290" y1="92" x2="307" y2="85" stroke={theme.edge} strokeWidth={theme.edgeWidth} />
        <line x1="265" y1="109" x2="327" y2="151" stroke={theme.edge} strokeWidth={theme.edgeWidth} />
      </svg>
    </div>
  );
}

function ThemeCard({
  name,
  badge,
  large = false,
  active,
  thumb,
  onSelect,
  onRemove,
}: {
  name: string;
  badge: string;
  large?: boolean;
  active: boolean;
  thumb: ReactNode;
  onSelect: () => void;
  onRemove?: () => void;
}) {
  return (
    <div className="theme-card-shell">
      <button
        type="button"
        className={`theme-card${large ? " is-gallery theme-pick-card" : ""}${active ? " active" : ""}`}
        onClick={onSelect}
        aria-pressed={active}
      >
        {thumb}
        <span className="theme-card-copy">
          <strong>{name}</strong>
          <small>{badge}</small>
        </span>
        {active && <Check size={15} className="theme-card-check" />}
      </button>
      {onRemove && (
        <button
          type="button"
          className="icon-button theme-card-remove"
          title={`Remove ${name}`}
          aria-label={`Remove ${name}`}
          onClick={onRemove}
        >
          <Trash2 size={14} />
        </button>
      )}
    </div>
  );
}

function EditorGroup({
  label,
  defaultOpen = false,
  children,
}: {
  label: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="theme-editor-group">
      <button
        type="button"
        className="theme-editor-toggle"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <span>{label}</span>
        <ChevronDown size={14} className={open ? "is-open" : ""} />
      </button>
      {open && <div className="theme-editor-content">{children}</div>}
    </section>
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
  const [query, setQuery] = useState("");

  const currentTheme = document.meta.theme;
  const currentAppTheme = getAppTheme(appThemeId);
  const allDiagramThemes = useMemo(
    () => [
      ...DIAGRAM_THEMES,
      ...userDiagramThemes.filter(
        (theme) => !DIAGRAM_THEMES.some((builtIn) => builtIn.id === theme.id),
      ),
    ],
    [userDiagramThemes],
  );
  const allIds = allDiagramThemes.map((theme) => theme.id);
  const isUserTheme = userDiagramThemes.some((theme) => theme.id === currentTheme.id);
  const normalizedQuery = query.trim().toLowerCase();
  const matches = (name: string) =>
    !normalizedQuery || name.toLowerCase().includes(normalizedQuery);

  const changeTab = (next: Tab) => {
    setTab(next);
    setQuery("");
  };

  const updateTheme = (patch: Partial<DiagramTheme>) => {
    setTheme({ ...currentTheme, ...patch });
  };

  const applyDiagramTheme = (theme: DiagramTheme) => {
    setTheme(cloneTheme(theme));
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

  const diagramBundled = DIAGRAM_THEMES.filter((theme) => matches(theme.name));
  const diagramCustom = userDiagramThemes
    .filter((theme) => !DIAGRAM_THEMES.some((builtIn) => builtIn.id === theme.id))
    .filter((theme) => matches(theme.name));
  const appThemes = APP_THEMES.filter((theme) => matches(theme.name));
  const customThemes = userDiagramThemes.filter((theme) => matches(theme.name));

  const detailDescription =
    "Edit the current diagram theme. Changes apply live; save a copy when you want to reuse it.";

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-content theme-dialog">
          <div className="dialog-head">
            <div>
              <Dialog.Title className="dialog-title">Themes</Dialog.Title>
              <Dialog.Description className="dialog-description">
                App and diagram themes are independent. Diagram themes travel inside the YAML;
                custom themes stay in your library.
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button type="button" className="icon-button" aria-label="Close">
                <X size={18} />
              </button>
            </Dialog.Close>
          </div>

          <div className="theme-tabs" role="tablist" aria-label="Theme categories">
            {(["app", "diagram", "custom"] as const).map((item) => (
              <button
                key={item}
                type="button"
                role="tab"
                id={`theme-tab-${item}`}
                aria-controls="theme-workbench"
                aria-selected={tab === item}
                className={`theme-tab ${tab === item ? "active" : ""}`}
                onClick={() => changeTab(item)}
              >
                {item === "app" ? "App" : item === "diagram" ? "Diagram" : "Custom"}
              </button>
            ))}
          </div>

          {tab !== "custom" && (
            <div
              className="theme-gallery-panel"
              id="theme-workbench"
              role="tabpanel"
              aria-labelledby={`theme-tab-${tab}`}
            >
              <div className="theme-library-toolbar">
                <label className="theme-search">
                  <Search size={14} />
                  <input
                    type="text"
                    role="searchbox"
                    value={query}
                    placeholder="Search themes"
                    aria-label="Search themes"
                    onChange={(event) => setQuery(event.target.value)}
                  />
                </label>
                <span className="theme-gallery-current">
                  Current: {tab === "app" ? currentAppTheme.name : currentTheme.name}
                </span>
              </div>

              <div className="theme-gallery">
                {tab === "app" && (
                  <div className="theme-group">
                    <span className="theme-group-title">
                      App themes · choose the editor chrome
                    </span>
                    {appThemes.length === 0 ? (
                      <p className="theme-empty">No themes match.</p>
                    ) : (
                      <div className="theme-pick-grid">
                        {appThemes.map((theme) => (
                          <ThemeCard
                            key={theme.id}
                            name={theme.name}
                            badge={theme.mode}
                            large
                            active={appThemeId === theme.id}
                            thumb={<AppPreview theme={theme} />}
                            onSelect={() => setAppThemeId(theme.id)}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {tab === "diagram" && diagramBundled.length + diagramCustom.length === 0 && (
                  <p className="theme-empty">No themes match.</p>
                )}

                {tab === "diagram" && diagramBundled.length > 0 && (
                  <div className="theme-group">
                    <span className="theme-group-title">Bundled diagram themes</span>
                    <div className="theme-pick-grid">
                      {diagramBundled.map((theme) => (
                        <ThemeCard
                          key={theme.id}
                          name={theme.name}
                          badge="bundled"
                          large
                          active={currentTheme.id === theme.id}
                          thumb={<DiagramPreview theme={theme} />}
                          onSelect={() => applyDiagramTheme(theme)}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {tab === "diagram" && diagramCustom.length > 0 && (
                  <div className="theme-group">
                    <span className="theme-group-title">Custom diagram themes</span>
                    <div className="theme-pick-grid">
                      {diagramCustom.map((theme) => (
                        <ThemeCard
                          key={theme.id}
                          name={theme.name}
                          badge="custom"
                          large
                          active={currentTheme.id === theme.id}
                          thumb={<DiagramPreview theme={theme} />}
                          onSelect={() => applyDiagramTheme(theme)}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === "custom" && (
          <div
            className="theme-workbench"
            id="theme-workbench"
            role="tabpanel"
            aria-labelledby={`theme-tab-${tab}`}
          >
            <aside className="theme-library">
              <div className="theme-library-toolbar">
                <label className="theme-search">
                  <Search size={14} />
                  <input
                    type="text"
                    role="searchbox"
                    value={query}
                    placeholder="Search themes"
                    aria-label="Search themes"
                    onChange={(event) => setQuery(event.target.value)}
                  />
                </label>
                <button
                  type="button"
                  className="button secondary theme-import"
                  onClick={() => void importTheme()}
                >
                  <Upload size={14} /> Import
                </button>
              </div>

              <div className="theme-library-list">
                <div className="theme-group">
                  <span className="theme-group-title">My themes</span>
                  {customThemes.length === 0 &&
                    (normalizedQuery ? (
                      <p className="theme-empty">No themes match.</p>
                    ) : (
                      <div className="theme-empty-card">
                        <strong>No custom themes yet</strong>
                        <span>Save the current theme or import a `.erd-theme.json` file.</span>
                      </div>
                    ))}
                  {customThemes.map((theme) => (
                    <ThemeCard
                      key={theme.id}
                      name={theme.name}
                      badge="custom"
                      active={currentTheme.id === theme.id}
                      thumb={<DiagramThumb theme={theme} />}
                      onSelect={() => applyDiagramTheme(theme)}
                      onRemove={() => removeTheme(theme.id)}
                    />
                  ))}
                </div>
              </div>
            </aside>

            <section className="theme-detail">
              <div className="theme-detail-head">
                <div>
                  <span className="theme-detail-kicker">Current document theme</span>
                  <h3 className="theme-detail-title">{currentTheme.name}</h3>
                </div>
                <div className="theme-detail-badges">
                  <span className="theme-badge">rev {currentTheme.revision}</span>
                  <span className={`theme-badge ${isUserTheme ? "custom" : ""}`}>
                    {isUserTheme ? "custom" : "bundled"}
                  </span>
                </div>
              </div>
              <p className="theme-detail-description">
                {detailDescription}
              </p>

              <DiagramPreview theme={currentTheme} />

              <div className="theme-detail-actions">
                <button type="button" className="button secondary" onClick={saveCurrentTheme}>
                  <Save size={15} /> Save current
                </button>
                <button type="button" className="button secondary" onClick={() => void exportCurrentTheme()}>
                  <Download size={15} /> Export current
                </button>
                {isUserTheme && (
                  <button
                    type="button"
                    className="button danger"
                    onClick={() => removeTheme(currentTheme.id)}
                  >
                    <Trash2 size={15} /> Remove
                  </button>
                )}
              </div>

              <div className="theme-editor">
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

                    {COLOR_GROUPS.map((group) => (
                      <EditorGroup
                        key={group.label}
                        label={group.label}
                        defaultOpen={group.label === "Entity" || group.label === "Canvas"}
                      >
                        <div className="theme-color-grid">
                          {group.keys.map((key) => {
                            const field = DIAGRAM_COLOR_FIELDS.find((item) => item.key === key);
                            if (!field) return null;
                            return (
                              <label key={String(key)} className="color-field">
                                <input
                                  type="color"
                                  value={currentTheme[key] as string}
                                  onChange={(event) =>
                                    updateTheme({ [key]: event.target.value })
                                  }
                                />
                                <span>{field.label}</span>
                                <code>{currentTheme[key] as string}</code>
                              </label>
                            );
                          })}
                        </div>
                      </EditorGroup>
                    ))}

                    <EditorGroup label="Surface texture">
                      <div className="theme-texture-grid">
                        {DIAGRAM_TEXTURE_FIELDS.map((field) => (
                          <label key={field.key} className="texture-field">
                            <span>{field.label}</span>
                            <select
                              value={currentTheme[field.key]}
                              onChange={(event) =>
                                updateTheme({
                                  [field.key]: event.target.value as DiagramTheme[typeof field.key],
                                })
                              }
                            >
                              {DIAGRAM_TEXTURE_OPTIONS.map((option) => (
                                <option key={option.value} value={option.value}>
                                  {option.label}
                                </option>
                              ))}
                            </select>
                          </label>
                        ))}
                      </div>
                    </EditorGroup>

                    <EditorGroup label="Geometry & typography">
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
                    </EditorGroup>

                    <p className="muted compact-note">
                      Diagram themes are embedded in the YAML when you save. Importing or applying
                      a theme never changes node positions. The separate theme file is a reusable
                      template; this document keeps its own snapshot.
                    </p>
                  </div>
            </section>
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
