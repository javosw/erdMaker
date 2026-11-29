import { useDiagramStore } from "./useDiagramStore";
import type { DiagramTheme } from "../domain/types";

export function useDiagramTheme(): DiagramTheme {
  return useDiagramStore((state) => state.document.meta.theme);
}
