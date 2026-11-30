export function staggeredSpawn(
  x: number,
  y: number,
  index: number,
): { x: number; y: number } {
  const columns = 3;
  const gapX = 190;
  const gapY = 120;
  const col = index % columns;
  const row = Math.floor(index / columns) % 5;
  return {
    x: x + (col - (columns - 1) / 2) * gapX,
    y: y + (row - 1.5) * gapY,
  };
}

/**
 * Places semantic children (attributes and extensions) around a parent in a
 * consistent clockwise sequence. The index is the number of existing children,
 * so each new child lands on the next free spot.
 */
export function radialChildSpawn(
  x: number,
  y: number,
  index: number,
  radiusX = 150,
  radiusY = 110,
): { x: number; y: number } {
  const angle = -Math.PI / 2 + index * (Math.PI / 4);
  return {
    x: x + Math.cos(angle) * radiusX,
    y: y + Math.sin(angle) * radiusY,
  };
}
