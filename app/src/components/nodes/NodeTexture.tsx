import type { DiagramTexture } from "../../domain/types";

interface NodeTexturePatternProps {
  id: string;
  kind: DiagramTexture;
  color: string;
  opacity: number;
}

/**
 * SVG patterns are the one texture format that survives the image export:
 * html-to-image deep-clones SVG subtrees, so attribute-based paint servers
 * remain intact even though descendant CSS classes are not inlined.
 */
export function NodeTexturePattern({ id, kind, color, opacity }: NodeTexturePatternProps) {
  if (kind === "none" || opacity <= 0) return null;

  if (kind === "grain") {
    return (
      <pattern id={id} width="10" height="10" patternUnits="userSpaceOnUse">
        <g fill={color} fillOpacity={opacity}>
          <circle cx="2" cy="2" r="0.45" />
          <circle cx="7" cy="5" r="0.32" />
          <circle cx="4" cy="8" r="0.28" />
          <circle cx="9" cy="9" r="0.22" />
          <circle cx="10" cy="2" r="0.18" />
        </g>
      </pattern>
    );
  }

  return (
    <pattern id={id} width="36" height="36" patternUnits="userSpaceOnUse">
      <g
        fill="none"
        stroke={color}
        strokeOpacity={opacity}
        strokeWidth="0.45"
        strokeLinecap="round"
      >
        <path d="M3 8 q 3 -1.2 6 0" transform="rotate(-18 6 8)" />
        <path d="M20 5 q 2.5 1 5 0" transform="rotate(24 23 5)" />
        <path d="M11 18 q 4 -1.5 8 0" transform="rotate(8 15 18)" />
        <path d="M26 20 q 3 1.2 6 -0.4" transform="rotate(-30 29 20)" />
        <path d="M5 29 q 3 1 6 0" transform="rotate(14 8 29)" />
        <path d="M22 31 q 3 -1 6 0" transform="rotate(-8 25 31)" />
      </g>
      <g fill={color} fillOpacity={opacity * 0.8}>
        <circle cx="15" cy="5" r="0.35" />
        <circle cx="31" cy="12" r="0.3" />
        <circle cx="6" cy="22" r="0.3" />
        <circle cx="19" cy="27" r="0.35" />
        <circle cx="33" cy="30" r="0.25" />
      </g>
    </pattern>
  );
}
