import { test, expect } from "@playwright/test";

test("vendors can open the public workspace through an external link", async ({
  page,
  baseURL,
}, testInfo) => {
  test.skip(testInfo.project.name !== "public", "Public entry-page behavior");
  if (!baseURL) throw new Error("Set a base URL for the public workspace.");
  const target = new URL(baseURL);
  if (
    !["http:", "https:"].includes(target.protocol) ||
    target.username ||
    target.password
  ) {
    throw new Error("Use an HTTP or HTTPS test URL without credentials.");
  }
  const homepage = new URL("/", target).href;
  await page.route(/https:\/\/(?:use|p)\.typekit\.net\//, (r) => r.abort());
  await page.route("https://vendor-link.example/", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<!doctype html><title>Vendor links</title><body></body>",
    }),
  );
  await page.goto("https://vendor-link.example/");
  await page.evaluate((url) => {
    const link = document.createElement("a");
    link.href = url;
    link.textContent = "Open Acronym";
    document.body.append(link);
  }, homepage);
  const navigation = page.waitForResponse(
    (r) => r.request().isNavigationRequest() && r.url() === homepage,
  );
  await page.getByRole("link", { name: "Open Acronym" }).click();
  expect((await navigation).status()).toBe(200);
  await expect(page.getByLabel("Your name", { exact: true })).toBeVisible();
  await page
    .getByLabel("Your name", { exact: true })
    .fill("Synthetic link visitor");
  await page
    .getByRole("button", { name: "Create assessment", exact: true })
    .click();
  await page
    .getByLabel("Vendor name", { exact: true })
    .fill("Synthetic linked vendor");
  await page
    .getByRole("button", { name: "Save and next", exact: true })
    .click();
  await expect(page.getByLabel("Product name", { exact: true })).toBeVisible();
});
