import { getViewportForBounds } from "@xyflow/react";
import { toPng } from "html-to-image";
import type { EerFlowNode } from "./flowMapping";
import { downloadDataUrl, sanitizeFileName } from "./fileSystem";

interface ExportImageOptions {
  nodes: EerFlowNode[];
  selectionOnly: boolean;
  bounds: { x: number; y: number; width: number; height: number };
  fileName: string;
  backgroundColor: string;
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });
}

export async function exportDiagramImage({
  nodes,
  selectionOnly,
  bounds,
  fileName,
  backgroundColor,
}: ExportImageOptions): Promise<void> {
  const selectedNodes = selectionOnly ? nodes.filter((node) => node.selected) : nodes;
  if (!selectedNodes.length) {
    throw new Error("Select at least one element before exporting the selection.");
  }

  if (!Number.isFinite(bounds.width) || !Number.isFinite(bounds.height)) {
    throw new Error("The diagram has no measurable elements.");
  }

  const padding = 48;
  const width = Math.max(1, Math.ceil(bounds.width + padding * 2));
  const height = Math.max(1, Math.ceil(bounds.height + padding * 2));
  const viewport = getViewportForBounds(bounds, width, height, 0.05, 2.5, 0.04);
  const viewportElement = document.querySelector<HTMLElement>(".react-flow__viewport");
  const flowElement = document.querySelector<HTMLElement>(".react-flow");
  if (!viewportElement || !flowElement) {
    throw new Error("Canvas is not ready for export.");
  }

  flowElement.classList.add("exporting");
  if (selectionOnly) flowElement.classList.add("exporting-selection");
  await nextFrame();

  try {
    const maxDimension = Math.max(width, height);
    const pixelRatio = maxDimension > 6000 ? 1 : 2;
    const dataUrl = await toPng(viewportElement, {
      backgroundColor,
      width,
      height,
      pixelRatio,
      cacheBust: true,
      style: {
        width: `${width}px`,
        height: `${height}px`,
        transformOrigin: "top left",
        transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`,
      },
    });
    const base = sanitizeFileName(fileName).replace(/\.erd\.yaml$/i, "");
    await downloadDataUrl(dataUrl, `${base}${selectionOnly ? "-selection" : ""}.png`);
  } finally {
    flowElement.classList.remove("exporting");
    flowElement.classList.remove("exporting-selection");
  }
}
