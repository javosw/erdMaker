/**
 * Adds a node through the canvas context menu. The previous toolbar add
 * buttons are intentionally gone, so every smoke test creates nodes the same
 * way a user does.
 */
export async function addNodeFromCanvas(page, kind, x = 720, y = 450) {
  await page.mouse.click(x, y, { button: "right" });
  const menu = page.locator(".canvas-context-menu");
  await menu.waitFor({ state: "visible" });
  await menu.getByRole("menuitem", { name: `New ${kind}` }).click();
  await page.waitForSelector(`.eer-${kind.toLowerCase()}`, { timeout: 5000 });
}
