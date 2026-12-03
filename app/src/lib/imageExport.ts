import { toCanvas } from "html-to-image";
import { downloadDataUrl, sanitizeFileName } from "./fileSystem";

interface ExportImageOptions {
  selectionOnly: boolean;
  bounds: { x: number; y: number; width: number; height: number };
  fileName: string;
  backgroundColor: string;
  backgroundTexture?: string;
}

const EXPORT_PADDING = 48;
const MAX_EXPORT_ZOOM = 2.5;
const MIN_EXPORT_ZOOM = 0.05;
const MAX_EXPORT_PIXELS = 80_000_000;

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
  selectionOnly,
  bounds,
  fileName,
  backgroundColor,
  backgroundTexture,
}: ExportImageOptions): Promise<void> {
  if (
    !Number.isFinite(bounds.width) ||
    !Number.isFinite(bounds.height) ||
    bounds.width <= 0 ||
    bounds.height <= 0
  ) {
    throw new Error("The diagram has no measurable elements.");
  }

  const width = Math.max(1, Math.ceil(bounds.width + EXPORT_PADDING * 2));
  const height = Math.max(1, Math.ceil(bounds.height + EXPORT_PADDING * 2));
  const availableWidth = Math.max(1, width - EXPORT_PADDING * 2);
  const availableHeight = Math.max(1, height - EXPORT_PADDING * 2);
  const zoom = Math.max(
    MIN_EXPORT_ZOOM,
    Math.min(
      availableWidth / bounds.width,
      availableHeight / bounds.height,
      MAX_EXPORT_ZOOM,
    ),
  );
  const viewport = {
    x: width / 2 - (bounds.x + bounds.width / 2) * zoom,
    y: height / 2 - (bounds.y + bounds.height / 2) * zoom,
    zoom,
  };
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
    let pixelRatio = maxDimension > 6000 ? 1 : 2;
    while (
      pixelRatio > 1 &&
      width * height * pixelRatio * pixelRatio > MAX_EXPORT_PIXELS
    ) {
      pixelRatio -= 1;
    }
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
