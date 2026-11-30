import { getViewportForBounds } from "@xyflow/react";
import { toCanvas } from "html-to-image";
import type { EerFlowNode } from "./flowMapping";
import { downloadDataUrl, sanitizeFileName } from "./fileSystem";

interface ExportImageOptions {
  nodes: EerFlowNode[];
  selectionOnly: boolean;
  bounds: { x: number; y: number; width: number; height: number };
  fileName: string;
  backgroundColor: string;
  backgroundTexture?: string;
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });
}

function loadImage(source: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("The texture image could not be loaded."));
    image.src = source;
  });
}

export async function exportDiagramImage({
  nodes,
  selectionOnly,
  bounds,
  fileName,
  backgroundColor,
  backgroundTexture,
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
    // Capture with a transparent background. The final canvas is composed
    // below so the texture is painted behind the viewport, not on top of it.
    const captured = await toCanvas(viewportElement, {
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

    const canvas = document.createElement("canvas");
    canvas.width = captured.width;
    canvas.height = captured.height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Could not prepare the image canvas.");

    context.fillStyle = backgroundColor;
    context.fillRect(0, 0, canvas.width, canvas.height);

    if (backgroundTexture) {
      try {
        const texture = await loadImage(backgroundTexture);
        const pattern = context.createPattern(texture, "repeat");
        if (pattern) {
          const scale = canvas.width / width;
          context.save();
          context.scale(scale, scale);
          context.fillStyle = pattern;
          context.fillRect(0, 0, width, height);
          context.restore();
        }
      } catch {
        // Keep the solid theme canvas if a texture cannot be decoded.
      }
    }

    context.drawImage(captured, 0, 0);
    const base = sanitizeFileName(fileName).replace(/\.erd\.yaml$/i, "");
    await downloadDataUrl(
      canvas.toDataURL("image/png"),
      `${base}${selectionOnly ? "-selection" : ""}.png`,
    );
  } finally {
    flowElement.classList.remove("exporting");
    flowElement.classList.remove("exporting-selection");
  }
}
