/**
 * Top edge of the status bar in viewport coordinates. Floating diagram popups
 * use it as their lower bound so they never cover the bottom bar.
 */
export function statusBarTop(): number {
  if (typeof document === "undefined") return window.innerHeight;
  const bar = document.querySelector(".status-bar");
  return bar ? bar.getBoundingClientRect().top : window.innerHeight;
}
