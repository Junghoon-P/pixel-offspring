import { expect, test, type Page } from "@playwright/test";

const check = (page: Page, animal: string) => page.getByRole("checkbox", { name: new RegExp(animal + " 사원") });
const compose = async (page: Page): Promise<void> => page.getByRole("button", { name: "두 사원 조합하기", exact: true }).click();
const download = async (page: Page, name: string, file: string): Promise<void> => {
  const pending = page.waitForEvent("download");
  await page.getByRole("link", { name, exact: true }).click();
  const saved = await pending;
  expect(saved.suggestedFilename()).toBe(file);
  expect(await saved.failure()).toBeNull();
};
test("회사원 세 쌍을 조합하고 동료와 발견을 모으며 결과 짤과 초대를 저장한다", async ({ browser }) => {
  const [host, guest, next] = await Promise.all([360, 390, 390].map((width) => browser.newContext({
    viewport: { width, height: 844 }, reducedMotion: "reduce",
    extraHTTPHeaders: { "x-vercel-forwarded-for": "office-fusion-e2e" },
  })));
  try {
    const [owner, friend, third] = await Promise.all([host.newPage(), guest.newPage(), next.newPage()]);
    await owner.goto("/");
    await expect(owner.getByRole("heading", { name: /어떤 동물일까/ })).toBeVisible();
    const og = /\/creatures\/evolution\/office\/office-survey\.png$/;
    await expect(owner.locator('meta[property="og:image"]')).toHaveAttribute("content", og);
    await owner.screenshot({ path: "test-results/office-home.png" });
    await owner.getByRole("link", { name: "설문 없이 바로 조합하기" }).click();
    await expect(check(owner, "달팽이")).toBeChecked();
    await expect(owner.getByRole("button", { name: /두 사원 조합하기/ })).toBeDisabled();
    await owner.screenshot({ path: "test-results/office-mix-mobile.png" });
    await check(owner, "미어캣").check();
    await expect(check(owner, "거북이")).toBeDisabled();
    await compose(owner);
    await expect(owner.getByRole("heading", { name: "퇴근 정찰대" })).toBeVisible();
    await download(owner, "퇴근 정찰대 짤 저장", "commute-card.png");
    const link = await owner.getByLabel("진화 초대 링크").inputValue();
    expect(new URL(link).searchParams.get("card")).toBe("commute");
    await owner.getByRole("link", { name: "내 회사원 도감 열기" }).click();
    await expect(owner.getByRole("heading", { name: "달팽이 사원" })).toBeVisible();
    await expect(owner.getByText("혼자 발견 1회")).toBeVisible();
    expect(await owner.getByLabel("진화 초대 링크").inputValue()).toBe(link.split("?")[0]);
    await friend.goto(link);
    await expect(friend.locator('meta[property="og:image"]')).toHaveAttribute("content", /commute-preview\.png$/);
    await expect(friend.getByRole("heading", { name: "퇴근 정찰대" })).toBeVisible();
    await check(friend, "달팽이").uncheck();
    await check(friend, "미어캣").check();
    await check(friend, "거북이").check();
    await compose(friend);
    await expect(friend.getByRole("heading", { name: "눈치 만렙 사원" })).toBeVisible();
    await expect(friend.getByText("두 사람의 도감에 담겼어요")).toBeVisible();
    await friend.screenshot({ path: "test-results/office-lookout.png" });
    await friend.reload();
    await download(friend, "눈치 만렙 사원 짤 저장", "lookout-card.png");
    await friend.getByRole("link", { name: "내 친구한테도 물어보기" }).click();
    const forwarded = await friend.getByLabel("진화 초대 링크").inputValue();
    expect(new URL(forwarded).pathname).not.toBe(new URL(link).pathname);
    expect(new URL(forwarded).searchParams.get("card")).toBe("lookout");
    await third.goto(forwarded);
    await check(third, "거북이").check();
    await compose(third);
    await expect(third.getByRole("heading", { name: "1인 회의실" })).toBeVisible();
    await download(third, "1인 회의실 짤 저장", "booth-card.png");
    await owner.reload();
    await owner.getByRole("button", { name: "눈치 만렙 사원 대표로 선택" }).click();
    await expect(owner.locator(".evolution-portrait h2")).toHaveText("눈치 만렙 사원");
    await owner.getByText("공유 카드와 스토리 영상 저장", { exact: true }).click();
    await download(owner, "카드 PNG 저장", "lookout-card.png");
    await download(owner, "세로 영상 저장", "office-story.mp4");
    expect(await owner.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  } finally {
    await Promise.all([host.close(), guest.close(), next.close()]);
  }
});

test("기존 모집 링크와 회사원 모집 링크를 각 시리즈로 연결한다", async ({ page }) => {
  for (const source of ["kakao", "instagram"]) {
    await page.goto("/?from=" + source);
    await expect(page).toHaveURL(new RegExp("/e/start\\?from=" + source));
    await expect(page.getByRole("heading", { name: "고양이와 감자가 만나면?" })).toBeVisible();
    await page.goto("/?series=office&from=" + source);
    await expect(page.getByRole("heading", { name: /어떤 동물일까/ })).toBeVisible();
  }
});

test("문어와 햄스터의 짤을 받은 동료가 같은 조합으로 답하고 이전 링크와 미지정 카드를 다시 연다", async ({ browser }) => {
  const [host, guest] = await Promise.all([360, 390].map((width) => browser.newContext({
    viewport: { width, height: 844 }, extraHTTPHeaders: { "x-vercel-forwarded-for": "office-cards-e2e" },
  })));
  try {
    const [owner, friend] = await Promise.all([host.newPage(), guest.newPage()]);
    await owner.goto("/office/mix");
    await expect(owner.getByRole("checkbox")).toHaveCount(5);
    await check(owner, "달팽이").uncheck();
    await check(owner, "문어").check();
    await check(owner, "햄스터").check();
    await compose(owner);
    await expect(owner.getByRole("heading", { name: "셀프 결재선" })).toBeVisible();
    const link = await owner.getByLabel("진화 초대 링크").inputValue();
    expect(new URL(link).searchParams.get("card")).toBe("ratrace");
    await owner.evaluate(() => Object.defineProperty(navigator, "share", {
      configurable: true, value: async (data: ShareData) => sessionStorage.setItem("office-share-test", JSON.stringify(data)),
    }));
    await owner.getByRole("button", { name: "이 짤로 동료 초대하기" }).click();
    expect(await owner.evaluate(() => JSON.parse(sessionStorage.getItem("office-share-test") ?? "null")))
      .toMatchObject({ title: "셀프 결재선", url: link });
    await owner.goto(link);
    await expect(owner.getByRole("heading", { name: "내가 만든 초대예요" })).toBeVisible();
    await expect(owner.locator(".office-sent-card")).toContainText("셀프 결재선");
    await friend.goto(link);
    await expect(friend.locator('meta[property="og:image"]')).toHaveAttribute("content", /ratrace-preview\.png$/);
    await expect(friend.locator('meta[name="twitter:image"]')).toHaveAttribute("content", /ratrace-preview\.png$/);
    await expect(friend.getByRole("heading", { name: "셀프 결재선" })).toBeVisible();
    await friend.screenshot({ path: "test-results/office-result-invite.png", fullPage: true });
    await check(friend, "달팽이").uncheck();
    await check(friend, "문어").check();
    await check(friend, "햄스터").check();
    await compose(friend);
    await expect(friend.getByText("동료와 나, 같은 조합을 골랐어요.")).toBeVisible();
    const base = link.split("?")[0];
    await friend.goto(base + "?card=treadmill");
    await expect(friend.getByRole("heading", { name: "이 초대에서 내가 고른 조합" })).toBeVisible();
    await expect(friend.locator(".office-sent-card")).toContainText("자가발전 사원");
    await expect(friend.locator(".evolution-portrait")).toContainText("셀프 결재선");
    for (const suffix of ["", "?card=invalid", "?card=commute&card=booth"]) {
      await friend.goto(base + suffix);
      await expect(friend.locator('meta[property="og:image"]')).toHaveAttribute("content", /office-invite\.png$/);
      await expect(friend.locator(".evolution-portrait")).toContainText("셀프 결재선");
    }
  } finally {
    await Promise.all([host.close(), guest.close()]);
  }
});

test("메신저가 자바스크립트 없이 홈과 초대의 가로 카드를 같은 배포에서 가져온다", async ({ browser, request, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const headers = { Origin: origin, "x-vercel-forwarded-for": "office-og-check" };
  expect((await request.post("/api/session", { headers })).ok()).toBe(true);
  const started = await request.post("/api/office/start", { headers, data: { channel: "direct", choice: "commute" } });
  expect(started.ok()).toBe(true);
  const invite = (await started.json()).data.inviteId;
  for (const userAgent of ["facebookexternalhit/1.1;kakaotalk-scrap/1.0", "facebookexternalhit/1.1"]) {
    const crawler = await browser.newContext({ userAgent, javaScriptEnabled: false });
    try {
      const page = await crawler.newPage();
      for (const [path, title, filename] of [
        ["/?series=office&from=kakao", "동물회사 사원증", "office-survey.png"],
        ["/office/" + invite + "?card=commute", "퇴근 정찰대", "commute-preview.png"],
      ]) {
        expect((await page.goto(origin + path))?.status()).toBe(200);
        await expect(page.locator('head meta[property="og:title"]')).toHaveAttribute("content", new RegExp(title));
        const url = origin + "/creatures/evolution/office/" + filename;
        await expect(page.locator('head meta[property="og:image"]')).toHaveAttribute("content", url);
        const image = await crawler.request.get(url);
        expect(image.status()).toBe(200);
        expect(image.headers()["content-type"]).toContain("image/png");
        const png = await image.body();
        expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
      }
      expect(await crawler.cookies()).toEqual([]);
    } finally { await crawler.close(); }
  }
});
