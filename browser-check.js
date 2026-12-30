import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage();
  const responses = [];
  page.on("response", (r) =>
    responses.push([
      new URL(r.url()).pathname,
      r.status(),
      r.request().headers().origin,
    ]),
  );
  await page.goto("http://127.0.0.1:55743/");
  await page.getByRole("button").click();
  await page.waitForLoadState();
  console.log(responses);
  assert.equal(await page.locator("strong").count(), 1);
  assert.match(await page.locator("strong").textContent(), /^INBOX \d{8}$/);
  const poll = await page.waitForResponse(
    (r) => new URL(r.url()).pathname === "/pair",
    { timeout: 10000 },
  );
  assert.equal(poll.status(), 202);
  console.log("Pairing code displayed and polling successfully");
} finally {
  await browser.close();
}
