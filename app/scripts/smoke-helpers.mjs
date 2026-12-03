/**
 * Seeds a workspace before the app boots. This is used by focused smoke tests
 * that need a known fixture without relying on a removed example menu item.
 */
export async function seedWorkspace(page, document, viewport = { x: 0, y: 0, zoom: 1 }) {
  await page.addInitScript(
    ({ document, viewport }) => {
      localStorage.setItem(
        "erdmaker.offline.workspace.v1",
        JSON.stringify({
          document,
          viewport,
          fileName: "smoke-fixture.erd.yaml",
        }),
      );
    },
    { document, viewport },
  );
}

/**
 * Adds a node through the canvas add menu. The previous toolbar add buttons
 * are intentionally gone, so every smoke test creates nodes the same way a
 * user does: double-click empty canvas.
 */
export async function waitForNewInspector(page, previousId) {
  const popup = page.locator(".inspector-popup");
  await popup.waitFor();
  const oldId = previousId ?? (await popup.getAttribute("data-node-id"));
  await page.waitForFunction(
    (id) => {
      const current = document.querySelector(".inspector-popup");
      return Boolean(current && current.getAttribute("data-node-id") !== id);
    },
    oldId,
  );
  return page.locator(".inspector-popup").getAttribute("data-node-id");
}

export async function assertNameSelected(page, expectedValue) {
  const field = page.locator(".inspector-popup [data-autoselect]").first();
  await field.waitFor();
  const state = await field.evaluate((element) => ({
    value: element.value,
    focused: document.activeElement === element,
    start: element.selectionStart,
    end: element.selectionEnd,
  }));
  if (!state.focused) throw new Error("The name field is not focused.");
  if (state.start !== 0 || state.end !== state.value.length) {
    throw new Error(`The name text is not selected: ${JSON.stringify(state)}`);
  }
  if (expectedValue !== undefined && state.value !== expectedValue) {
    throw new Error(`Expected name ${expectedValue}, got ${state.value}.`);
  }
  return state;
}

export async function addNodeFromCanvas(page, kind, x = 720, y = 450, options = {}) {
  const popup = page.locator(".inspector-popup");
  if (await popup.count()) {
    await popup.locator("button[title='Close']").click();
    await popup.waitFor({ state: "detached" });
  }

  await page.mouse.dblclick(x, y);
  const menu = page.locator(".canvas-context-menu");
  await menu.waitFor({ state: "visible" });
  await menu.getByRole("menuitem", { name: `New ${kind}` }).click();
  await page.waitForSelector(`.eer-${kind.toLowerCase()}`, { timeout: 5000 });

  if (!options.keepInspector && (await popup.count())) {
    await popup.locator("button[title='Close']").click();
    await popup.waitFor({ state: "detached" });
  }
}
