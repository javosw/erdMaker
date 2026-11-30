import type { DiagramTexture } from "../domain/types";

const PAPER_TILE = 160;
const GRAIN_TILE = 72;

function paperTile(color: string, opacity: number): string {
  const fiber = Number(opacity.toFixed(3));
  const speck = Number((opacity * 0.8).toFixed(3));
  // Deterministic short fibres plus tiny specks. Long continuous waves read as
  // wood grain; short strokes with varied angles read as paper pulp.
  let seed = 20261130;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  const fibers: string[] = [];
  for (let index = 0; index < 34; index += 1) {
    const x = Number((random() * PAPER_TILE).toFixed(1));
    const y = Number((random() * PAPER_TILE).toFixed(1));
    const length = Number((3 + random() * 11).toFixed(1));
    const bend = Number(((random() - 0.5) * 2.4).toFixed(1));
    const angle = Number(((random() - 0.5) * 150).toFixed(1));
    fibers.push(
      `<path d="M${x} ${y} q ${(length / 2).toFixed(1)} ${bend} ${length} 0" transform="rotate(${angle} ${x} ${y})"/>`,
    );
  }
  const specks: string[] = [];
  for (let index = 0; index < 46; index += 1) {
    const x = Number((random() * PAPER_TILE).toFixed(1));
    const y = Number((random() * PAPER_TILE).toFixed(1));
    const radius = Number((0.18 + random() * 0.4).toFixed(2));
    specks.push(`<circle cx="${x}" cy="${y}" r="${radius}"/>`);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${PAPER_TILE}" height="${PAPER_TILE}" viewBox="0 0 ${PAPER_TILE} ${PAPER_TILE}">
<g fill="none" stroke="${color}" stroke-opacity="${fiber}" stroke-width="0.55" stroke-linecap="round">${fibers.join("")}</g>
<g fill="${color}" fill-opacity="${speck}">${specks.join("")}</g>
</svg>`;
}

function grainTile(color: string, opacity: number): string {
  const dot = Number(opacity.toFixed(3));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${GRAIN_TILE}" height="${GRAIN_TILE}" viewBox="0 0 ${GRAIN_TILE} ${GRAIN_TILE}">
<g fill="${color}" fill-opacity="${dot}">
<circle cx="4" cy="6" r="0.55"/>
<circle cx="13" cy="3" r="0.35"/>
<circle cx="22" cy="9" r="0.45"/>
<circle cx="31" cy="4" r="0.3"/>
<circle cx="40" cy="11" r="0.5"/>
<circle cx="49" cy="5" r="0.4"/>
<circle cx="58" cy="10" r="0.3"/>
<circle cx="67" cy="4" r="0.45"/>
<circle cx="8" cy="17" r="0.3"/>
<circle cx="17" cy="22" r="0.5"/>
<circle cx="27" cy="16" r="0.35"/>
<circle cx="36" cy="24" r="0.45"/>
<circle cx="45" cy="18" r="0.3"/>
<circle cx="54" cy="25" r="0.5"/>
<circle cx="63" cy="19" r="0.35"/>
<circle cx="3" cy="30" r="0.45"/>
<circle cx="12" cy="35" r="0.3"/>
<circle cx="23" cy="31" r="0.5"/>
<circle cx="32" cy="38" r="0.35"/>
<circle cx="42" cy="32" r="0.45"/>
<circle cx="51" cy="39" r="0.3"/>
<circle cx="60" cy="33" r="0.5"/>
<circle cx="68" cy="38" r="0.35"/>
<circle cx="7" cy="45" r="0.5"/>
<circle cx="16" cy="50" r="0.35"/>
<circle cx="26" cy="44" r="0.3"/>
<circle cx="35" cy="52" r="0.45"/>
<circle cx="44" cy="47" r="0.35"/>
<circle cx="55" cy="53" r="0.4"/>
<circle cx="65" cy="46" r="0.3"/>
<circle cx="4" cy="58" r="0.4"/>
<circle cx="14" cy="64" r="0.5"/>
<circle cx="24" cy="58" r="0.35"/>
<circle cx="34" cy="66" r="0.3"/>
<circle cx="46" cy="61" r="0.45"/>
<circle cx="57" cy="67" r="0.35"/>
<circle cx="68" cy="62" r="0.5"/>
<circle cx="9" cy="69" r="0.3"/>
<circle cx="29" cy="70" r="0.4"/>
<circle cx="50" cy="70" r="0.3"/>
</g>
</svg>`;
}

/**
 * Data URL used for CSS surfaces (the canvas overlay, labels and the theme
 * preview). SVG patterns cannot be used in CSS, so the texture is a small
 * encoded SVG tile.
 */
export function textureDataUrlSource(
  kind: DiagramTexture,
  color: string,
  opacity: number,
): string | undefined {
  if (kind === "none" || opacity <= 0) return undefined;
  const svg = kind === "paper" ? paperTile(color, opacity) : grainTile(color, opacity);
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** CSS `background-image` value. */
export function textureDataUrl(
  kind: DiagramTexture,
  color: string,
  opacity: number,
): string | undefined {
  const source = textureDataUrlSource(kind, color, opacity);
  return source ? `url("${source}")` : undefined;
}

/** Raw data URL used by the PNG compositor. */
export function canvasTextureSource(theme: {
  canvasTexture: DiagramTexture;
  edge: string;
  textureStrength: number;
}): string | undefined {
  return textureDataUrlSource(
    theme.canvasTexture,
    theme.edge,
    theme.textureStrength * 0.5,
  );
}

/** CSS `background-image` value for on-screen surfaces. */
export function canvasTextureUrl(theme: {
  canvasTexture: DiagramTexture;
  edge: string;
  textureStrength: number;
}): string | undefined {
  return textureDataUrl(
    theme.canvasTexture,
    theme.edge,
    theme.textureStrength * 0.5,
  );
}
