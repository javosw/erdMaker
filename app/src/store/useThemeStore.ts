import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { DiagramTheme } from "../domain/types";
import { DEFAULT_APP_THEME_ID, resolveAppThemeId } from "../domain/theme";

interface ThemeStore {
  appThemeId: string;
  userDiagramThemes: DiagramTheme[];
  setAppThemeId: (id: string) => void;
  addUserDiagramTheme: (theme: DiagramTheme) => void;
  removeUserDiagramTheme: (id: string) => void;
}

export const useThemeStore = create<ThemeStore>()(
  persist(
    (set) => ({
      appThemeId: DEFAULT_APP_THEME_ID,
      userDiagramThemes: [],
      setAppThemeId: (appThemeId) => set({ appThemeId }),
      addUserDiagramTheme: (theme) =>
        set((state) => ({
          userDiagramThemes: [
            ...state.userDiagramThemes.filter((item) => item.id !== theme.id),
            theme,
          ],
        })),
      removeUserDiagramTheme: (id) =>
        set((state) => ({
          userDiagramThemes: state.userDiagramThemes.filter((theme) => theme.id !== id),
        })),
    }),
    {
      name: "erdmaker.themes.v1",
      version: 4,
      migrate: (persistedState, version) => {
        const persisted = (persistedState ?? {}) as {
          appThemeId?: string;
          userDiagramThemes?: DiagramTheme[];
        };
        const userDiagramThemes = (persisted.userDiagramThemes ?? []).map((theme) => ({
          ...theme,
          labelStroke: theme.labelStroke ?? theme.edge,
          labelResizeFill: theme.labelResizeFill ?? theme.selection,
          labelResizeSize: theme.labelResizeSize ?? 16,
          canvasTexture: theme.canvasTexture ?? "none",
          nodeTexture: theme.nodeTexture ?? "none",
          textureStrength: theme.textureStrength ?? 0.14,
        }));
        if (version < 1) {
          return { appThemeId: DEFAULT_APP_THEME_ID, userDiagramThemes };
        }
        return {
          appThemeId: resolveAppThemeId(
            persisted.appThemeId ?? DEFAULT_APP_THEME_ID,
          ),
          userDiagramThemes,
        };
      },
      partialize: (state) => ({
        appThemeId: state.appThemeId,
        userDiagramThemes: state.userDiagramThemes,
      }),
    },
  ),
);
