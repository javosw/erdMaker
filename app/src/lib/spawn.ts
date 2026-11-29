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
