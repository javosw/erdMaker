import type { DiagramTheme } from "../domain/types";
import { resolveDiagramThemeAlias } from "./registry";

export type ThemeUpdateKind =
  | "current"
  | "update-available"
  | "modified"
  | "embedded";

export interface ThemeUpdateStatus {
  kind: ThemeUpdateKind;
  documentTheme: DiagramTheme;
  libraryTheme?: DiagramTheme;
}

function comparableTokens(theme: DiagramTheme): Record<string, unknown> {
  const { id: _id, name: _name, revision: _revision, ...tokens } = theme;
  return tokens;
}

export function diagramThemeTokensEqual(a: DiagramTheme, b: DiagramTheme): boolean {
  const aTokens = comparableTokens(a);
  const bTokens = comparableTokens(b);
  const keys = new Set([...Object.keys(aTokens), ...Object.keys(bTokens)]);
  return [...keys].every((key) => aTokens[key] === bTokens[key]);
}

export function getThemeUpdateStatus(
  documentTheme: DiagramTheme,
  libraryThemes: DiagramTheme[],
): ThemeUpdateStatus {
  const resolvedId = resolveDiagramThemeAlias(documentTheme.id);
  const libraryTheme =
    libraryThemes.find((theme) => theme.id === documentTheme.id) ??
    libraryThemes.find((theme) => theme.id === resolvedId);
  if (!libraryTheme) {
    return { kind: "embedded", documentTheme };
  }
  if (libraryTheme.revision > documentTheme.revision) {
    return { kind: "update-available", documentTheme, libraryTheme };
  }
  if (!diagramThemeTokensEqual(documentTheme, libraryTheme)) {
    return { kind: "modified", documentTheme, libraryTheme };
  }
  return { kind: "current", documentTheme, libraryTheme };
}

export function themeUpdateKey(status: ThemeUpdateStatus): string {
  return [
    status.documentTheme.id,
    status.documentTheme.revision,
    status.libraryTheme?.id ?? "embedded",
    status.libraryTheme?.revision ?? "0",
    status.kind,
  ].join(":");
}
