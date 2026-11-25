import { expect, test } from "@playwright/test";
import { sql } from "./database";

test("첫 조합에서 두 갈래를 수집하고 받은 친구도 자신의 링크로 다시 초대한다", async ({ browser }) => {
  const contexts = await Promise.all(
    [390, 360, 390].map((width) =>
      browser.newContext({
        viewport: { width, height: 844 },
        reducedMotion: "reduce",
        extraHTTPHeaders: { "x-vercel-forwarded-for": "evolution-pilot-test" },
      }),
    ),
  );
  try {
    const [host, guest, third] = await Promise.all(contexts.map((context) => context.newPage()));
    await host.goto("/e/start");
    const shareCard = /\/creatures\/evolution\/mouse\/evolution-invite\.png$/;
    await expect(host.locator('meta[property="og:image"]')).toHaveAttribute("content", shareCard);
    await expect(host.getByRole("button", { name: "고양이와 감자 조합하기" })).toBeVisible();
    await expect(host.getByRole("img", { name: "상자 썰매 고양이" })).toHaveAttribute("src", "/creatures/evolution/mouse/cat.webp");
    await expect(host.getByRole("img", { name: "체크리스트 감자" })).toHaveAttribute("src", "/creatures/evolution/mouse/potato.webp");
    await host.screenshot({ path: "test-results/evolution-start-mobile.png" });
    await host.getByRole("button", { name: "고양이와 감자 조합하기" }).click();
    await expect(host).toHaveURL(/\/e$/);
    await expect(host.locator('meta[property="og:image"]')).toHaveAttribute("content", shareCard);
    await expect(host.getByRole("heading", { name: "계획적 탈주범", exact: true })).toBeVisible();
    await expect(host.getByRole("img", { name: "계획적 탈주범" })).toHaveAttribute("src", "/creatures/evolution/mouse/escape.webp");
    const link = await host.getByLabel("진화 초대 링크").inputValue();
    await guest.goto(link);
    await expect(guest.getByRole("button", { name: /개구리와 커피 사러 가기/ })).toBeVisible();
    await expect(guest.locator('button[value="frog"] img')).toHaveAttribute("src", "/creatures/evolution/mouse/frog.webp");
    await expect(guest.locator('button[value="ghost"] img')).toHaveAttribute("src", "/creatures/evolution/mouse/ghost.webp");
    await guest.screenshot({ path: "test-results/evolution-invite-mobile.png" });
    await guest.getByRole("button", { name: /유령과 흔적 없이 사라지기/ }).click();
    await expect(guest.getByRole("heading", { name: "알리바이 유령", exact: true })).toBeVisible();
    await expect(guest.getByRole("img", { name: "알리바이 유령" })).toHaveAttribute("src", "/creatures/evolution/mouse/alibi.webp");
    await guest.reload();
    await expect(guest.getByRole("heading", { name: "알리바이 유령", exact: true })).toBeVisible();
    await guest.getByRole("link", { name: "내 친구한테도 물어보기" }).click();
    const forwarded = await guest.getByLabel("진화 초대 링크").inputValue();
    await expect(guest.getByRole("button", { name: "친구에게 보내기" })).toBeInViewport();
    expect(forwarded).not.toBe(link);
    await third.goto(forwarded);
    await third.getByRole("button", { name: /개구리와 커피 사러 가기/ }).click();
    await expect(third.getByRole("heading", { name: "카페 잠복조", exact: true })).toBeVisible();
    await expect(third.getByRole("img", { name: "카페 잠복조" })).toHaveAttribute("src", "/creatures/evolution/mouse/cafe.webp");
    await third.goto(link);
    await third.getByRole("button", { name: /개구리와 커피 사러 가기/ }).click();
    await host.reload();
    await expect(host.getByRole("heading", { name: "카페 잠복조", exact: true })).toBeVisible();
    await host.getByRole("button", { name: "알리바이 유령을 대표 생물로" }).click();
    await host.reload();
    await expect(host.locator(".evolution-portrait").getByRole("heading", { name: "알리바이 유령" })).toBeVisible();
    await expect
      .poll(() =>
        host
          .locator("main img")
          .evaluateAll((images) =>
            images.every((image) => image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0),
          ),
      )
      .toBe(true);
    expect(await host.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const meta = await (await host.request.get(link)).text();
    expect(meta).toContain("/creatures/evolution/mouse/evolution-invite.png");
    await host.getByText("공유 카드와 스토리 영상 저장", { exact: true }).click();
    for (const [label, extension] of [
      ["카드 PNG 저장", ".png"],
      ["세로 영상 저장", ".mp4"],
    ]) {
      const got = host.waitForEvent("download");
      await host.getByRole("link", { name: label }).click();
      const file = await got;
      expect(file.url()).toContain("/creatures/evolution/mouse/");
      expect(file.suggestedFilename()).toMatch(new RegExp(extension + "$"));
      expect(await file.failure()).toBeNull();
    }
    await host.getByText("공유 카드와 스토리 영상 저장", { exact: true }).click();
    await host.screenshot({ path: "test-results/evolution-book-mobile.png", fullPage: true });
  } finally {
    await Promise.all(contexts.map((context) => context.close()));
  }
});

test("새 브라우저의 두 탭에서 같은 초대를 동시에 열어도 방문과 선택은 하나다", async ({ browser, page }) => {
  await page.setExtraHTTPHeaders({ "x-vercel-forwarded-for": "evolution-tabs-sender-test" });
  await page.goto("/e/start");
  await page.getByRole("button", { name: "고양이와 감자 조합하기" }).click();
  const link = await page.getByLabel("진화 초대 링크").inputValue();
  const opens = async (): Promise<number> =>
    Number((await sql("SELECT COUNT(*)::int AS n FROM evolution_arrivals"))[0].rows[0].n);
  const before = await opens();
  const receiver = await browser.newContext({ extraHTTPHeaders: { "x-vercel-forwarded-for": "evolution-tabs-test" } });
  try {
    await receiver.route("**/api/session", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 120));
      await route.continue();
    });
    const [a, b] = await Promise.all([receiver.newPage(), receiver.newPage()]);
    await Promise.all([a.goto(link), b.goto(link)]);
    const action = { name: /개구리와 커피 사러 가기/ };
    await Promise.all([a, b].map((tab) => expect(tab.getByRole("button", action)).toBeVisible()));
    expect(await opens()).toBe(before + 1);
    await a.getByRole("button", action).click();
    await expect(a.getByRole("heading", { name: "카페 잠복조", exact: true })).toBeVisible();
    await b.reload();
    await expect(b.getByRole("heading", { name: "카페 잠복조", exact: true })).toBeVisible();
  } finally {
    await receiver.close();
  }
});
