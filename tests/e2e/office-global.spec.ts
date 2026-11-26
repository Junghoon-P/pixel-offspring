import { expect, test, type Page } from "@playwright/test";
const animals = ["snail", "meerkat", "turtle", "octopus", "hamster", "gecko", "squirrel", "owl"];
const pairings = [
  "commute", "booth", "lookout", "deskpool", "switchboard", "mutecrew", "treadmill", "clockwatch", "lunchbreak", "ratrace",
  "glassdesk", "mailcart", "nightdesk", "windowwatch", "ccscout", "dawnwatch", "glassbooth", "shellarchive", "nightbooth",
  "suctiondesk", "ccreply", "nightshift", "wallwheel", "mailwheel", "clockwheel", "stickynote", "nightglass", "scheduledmail",
];

const snapshot = async (page: Page, name: string): Promise<void> => {
  await page.evaluate(async () => { await document.fonts.ready; });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: "test-results/office-eight-" + name + ".png", fullPage: true, animations: "disabled" });
};
const pick = (page: Page, name: string) => page.getByRole("checkbox", { name: new RegExp(name) });
const pair = (page: Page) => page.getByRole("button", { name: "Pair these animals", exact: true });
const badge = async (page: Page): Promise<void> => {
  await page.getByRole("link", { name: "Get my badge", exact: true }).click();
  // These answers describe the gecko reserving a room, finding a table and connecting the screen.
  const responses = [4, 4, 0, 3, 2];
  for (const [i, value] of responses.entries()) {
    const radios = page.getByRole("radio");
    await expect(radios).toHaveCount(5);
    await radios.nth(value).check();
    await page.getByRole("button", { name: i === 4 ? "Create my badge" : "Next question", exact: true }).click();
  }
  await expect(page.getByText("Meeting Gecko", { exact: true })).toBeVisible();
};
const metaPath = async (page: Page, selector: string, expected: string): Promise<void> => {
  await expect(page.locator(selector)).toHaveCount(1);
  const href = await page.locator(selector).getAttribute("href");
  expect(new URL(href!).pathname).toBe(expected);
};
const publicMetadata = async (page: Page, base: string, language: "ko" | "en"): Promise<void> => {
  const en = "/en" + (base === "/" ? "" : base);
  await expect(page.locator("html")).toHaveAttribute("lang", language);
  await metaPath(page, 'link[rel="canonical"]', language === "en" ? en : base);
  for (const [lang, path] of [["ko", base], ["en", en], ["x-default", base]]) {
    await metaPath(page, `link[rel="alternate"][hreflang="${lang}"]`, path);
  }
};

test("영어 신규 사원증에서 내 동물 조합을 보내고 다른 브라우저가 언어를 전환해 답장하고 다시 공유한다", async ({ page, browser }) => {
  await page.setViewportSize({ width: 393, height: 852 });
  await page.setExtraHTTPHeaders({ "x-vercel-forwarded-for": "office-eight-global-owner" });
  const receiver = await browser.newContext({ viewport: { width: 360, height: 800 }, reducedMotion: "reduce",
    extraHTTPHeaders: { "x-vercel-forwarded-for": "office-eight-global-receiver" } });
  try {
    await page.goto("/en");
    await expect(page.getByRole("heading", { name: /Which animal.*are you at work/ })).toBeVisible();
    await snapshot(page, "home-en-mobile");
    await badge(page);
    await expect(page).toHaveURL(/\/en\/me$/);
    const downloadPending = page.waitForEvent("download");
    await page.getByRole("link", { name: "Download my badge" }).click();
    const download = await downloadPending;
    expect(download.suggestedFilename()).toBe("gecko-badge.png");
    expect(new URL(download.url()).pathname).toBe("/creatures/evolution/office/en/gecko-badge.png");
    expect(await download.failure()).toBeNull();
    await snapshot(page, "badge-en-mobile");
    await page.getByRole("link", { name: "Pair up with my animal" }).click();
    await expect(pick(page, "Meeting Gecko")).toBeChecked();
    await pick(page, "Night Owl").check();
    await pair(page).click();
    await expect(page.getByRole("heading", { name: "Window Patrol", exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Download Window Patrol card" })).toHaveAttribute("href", /\/en\/nightglass-card\.png$/);
    const invitation = new URL(await page.getByLabel("Invite link", { exact: true }).inputValue());
    expect(invitation.pathname).toMatch(/^\/en\/office\/[0-9a-f-]{36}$/);
    expect(invitation.searchParams.get("card")).toBe("nightglass");
    invitation.searchParams.set("from", "kakao");
    const guest = await receiver.newPage();
    await guest.goto(invitation.href);
    await expect(guest.getByRole("heading", { name: "Window Patrol", exact: true })).toBeVisible();
    await expect(guest.locator('meta[property="og:image"]')).toHaveAttribute("content", /\/en\/nightglass-preview\.png$/);
    const switched = (url: URL, language: "ko" | "en"): boolean =>
      url.pathname === (language === "ko" ? invitation.pathname.slice(3) : invitation.pathname)
      && url.searchParams.get("card") === "nightglass" && url.searchParams.get("from") === "kakao";
    await guest.getByRole("link", { name: "한국어", exact: true }).click();
    await expect(guest).toHaveURL((url) => switched(url, "ko"));
    await expect(guest.locator("html")).toHaveAttribute("lang", "ko");
    await guest.getByRole("link", { name: "English", exact: true }).click();
    await expect(guest).toHaveURL((url) => switched(url, "en"));
    await expect(pick(guest, "Desk Snail")).toBeChecked();
    await pick(guest, "Meeting Gecko").check();
    await pair(guest).click();
    await expect(guest.getByRole("heading", { name: "Window Seat", exact: true })).toBeVisible();
    await expect(guest.getByText("Saved to both collections", { exact: true })).toBeVisible();
    await snapshot(guest, "reply-en-mobile");
    await guest.getByRole("link", { name: "Invite another coworker" }).click();
    const forwarded = new URL(await guest.getByLabel("Invite link", { exact: true }).inputValue());
    expect(forwarded.pathname).toMatch(/^\/en\/office\/[0-9a-f-]{36}$/);
    expect(forwarded.pathname).not.toBe(invitation.pathname);
    expect(forwarded.searchParams.get("card")).toBe("glassdesk");
    await page.goto(forwarded.href);
    await expect(page.getByRole("heading", { name: "Window Seat", exact: true })).toBeVisible();
  } finally {
    await receiver.close();
  }
});

test("스크립트 없이 공개 HTML·언어 대체 링크·robots·78개 sitemap 경로를 제공하고 개인 페이지는 검색에서 제외한다", async ({ browser, request }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  try {
    const page = await context.newPage();
    for (const [path, locale] of [["/en", "en"], ["/", "ko"]] as const) {
      await page.goto(path);
      await publicMetadata(page, "/", locale);
      await expect(page.getByRole("heading", { level: 1 })).toContainText(locale === "en" ? "Which animal" : "회사에서 나는");
    }
    const detail = "/office/characters/nightglass";
    const raw = await request.get("/en" + detail);
    expect(raw.status()).toBe(200);
    expect(await raw.text()).toContain("<h1>Window Patrol</h1>");
    await page.goto("/en" + detail);
    await publicMetadata(page, detail, "en");
    await expect(page.getByRole("heading", { name: "Window Patrol", exact: true })).toBeVisible();
    const image = page.getByRole("img", { name: "An owl-eyed gecko makes its rounds on the office windows at night.", exact: true });
    await expect(image).toHaveAttribute("src", /\/office\/nightglass\.webp$/);
    await expect.poll(() => image.evaluate((element) => element instanceof HTMLImageElement && element.naturalWidth > 0)).toBe(true);
    await expect(page.getByRole("link", { name: "Try this pairing" })).toHaveAttribute("href", "/en/office/mix?pair=nightglass");
    await snapshot(page, "catalog-en-mobile");
    for (const path of ["/en/create", "/en/me", "/en/office", "/en/office/56982ad3-411b-40a2-acd9-43afacc53499?card=nightglass"]) {
      await page.goto(path);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /\bnoindex\b/);
    }
    for (const path of ["/", "/en", "/office/mix", "/en/office/mix"]) {
      await page.goto(path + "?officeInvite=56982ad3-411b-40a2-acd9-43afacc53499&card=nightglass");
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex, nofollow/);
      await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
    }
    expect((await request.get("/en/office/characters/not-an-office-animal")).status()).toBe(404);
    const robots = await request.get("/robots.txt");
    expect(robots.ok()).toBe(true);
    const rules = await robots.text();
    expect(rules).toMatch(/^Allow:\s*\/\s*$/m);
    expect(rules).toMatch(/^Disallow:\s*\/api\/\s*$/m);
    expect(rules).toMatch(/^Sitemap:\s*https?:\/\/[^\s]+\/sitemap\.xml\s*$/m);
    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.ok()).toBe(true);
    const paths = await page.evaluate((xml) => Array.from(
      new DOMParser().parseFromString(xml, "application/xml").getElementsByTagName("loc"),
      (location) => new URL(location.textContent!).pathname,
    ), await sitemap.text());
    const base = ["/", "/office/mix", "/office/characters",
      ...[...animals, ...pairings].map((slug) => "/office/characters/" + slug)];
    expect(paths).toHaveLength(78);
    expect(paths.sort()).toEqual(base.flatMap((path) => [path, path === "/" ? "/en" : "/en" + path]).sort());
  } finally {
    await context.close();
  }
});

test("영어 상세에서 조합실을 열면 Window Patrol의 두 동물만 미리 선택된다", async ({ page }) => {
  await page.setExtraHTTPHeaders({ "x-vercel-forwarded-for": "office-eight-catalog-preset" });
  await page.goto("/en/office/characters/nightglass");
  await page.getByRole("link", { name: "Try this pairing" }).click();
  await expect(page).toHaveURL(/\/en\/office\/mix\?pair=nightglass$/);
  await expect(pick(page, "Meeting Gecko")).toBeChecked();
  await expect(pick(page, "Night Owl")).toBeChecked();
  await expect(page.getByRole("checkbox", { checked: true })).toHaveCount(2);
  const book = await page.request.get("/api/office/book");
  expect(await book.json()).toEqual({ data: null });
  await pair(page).click();
  await expect(page.getByRole("heading", { name: "Window Patrol", exact: true })).toBeVisible();
});
