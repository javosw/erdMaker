import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { DiagramTheme } from "../domain/types";
import { DEFAULT_APP_THEME_ID } from "../domain/theme";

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
      partialize: (state) => ({
        appThemeId: state.appThemeId,
        userDiagramThemes: state.userDiagramThemes,
      }),
    },
  ),
);
