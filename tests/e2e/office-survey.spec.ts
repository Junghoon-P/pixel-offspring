import { expect, test, type Page } from "@playwright/test";
import { OFFICE_QUESTIONS, type OfficeAnswers } from "../../src/domain/officeSurvey";

const MEERKAT: OfficeAnswers = [1, 2, 1, 0, 0];
const TURTLE: OfficeAnswers = [2, 1, 0, 1, 2];
const apply = (page: Page) => page.getByRole("button", { name: "사원증 발급하기", exact: true });
const next = (page: Page) => page.getByRole("button", { name: "다음 상황", exact: true });
const option = (page: Page, step: number, answers: OfficeAnswers) =>
  page.getByRole("radio", { name: OFFICE_QUESTIONS[step].options[answers[step]], exact: true });
const animal = (page: Page, name: string) => page.getByRole("checkbox", { name: new RegExp(name + " 사원") });
const fill = async (page: Page, answers: OfficeAnswers, start = 0): Promise<void> => {
  for (let i = start; i < OFFICE_QUESTIONS.length; i++) {
    await expect(page.getByRole("group", { name: OFFICE_QUESTIONS[i].prompt, exact: true })).toBeVisible();
    await option(page, i, answers).check();
    if (i < OFFICE_QUESTIONS.length - 1) await next(page).click();
  }
};
const screenshot = async (page: Page, name: string): Promise<void> => {
  await page.evaluate(async () => { await document.fonts.ready; });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: "test-results/office-redesign-" + name + ".png", fullPage: true, animations: "disabled" });
};

test("모바일에서 설문 초안을 복구하고 실패한 발급을 다시 시도해 내 사원과 카카오 조합을 만든다", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.setExtraHTTPHeaders({ "x-vercel-forwarded-for": "office-survey-mobile" });
  await page.goto("/?series=office&from=kakao");
  await expect(page.getByRole("heading", { name: /회사에서 나는.*어떤 동물일까/ })).toBeVisible();
  await screenshot(page, "home-mobile");
  await expect(page.getByRole("figure").getByText("달팽이 사원", { exact: true })).toBeVisible();
  const preview = page.getByRole("group", { name: "사원증 미리보기" }).getByRole("button", { name: "문어", exact: true });
  await preview.focus();
  await page.keyboard.press("Enter");
  await expect(preview).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("figure").getByText("문어 사원", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "내 사원증 발급받기" }).click();
  await expect(page).toHaveURL(/\/create\?from=kakao$/);
  await expect(next(page)).toBeDisabled();
  await option(page, 0, MEERKAT).check();
  await next(page).click();
  await option(page, 1, MEERKAT).check();
  await page.reload();
  await expect(option(page, 1, MEERKAT)).toBeChecked();
  await page.getByRole("button", { name: "이전", exact: true }).click();
  await expect(option(page, 0, MEERKAT)).toBeChecked();
  await next(page).click();
  await expect(option(page, 1, MEERKAT)).toBeChecked();
  await screenshot(page, "survey-mobile");
  await fill(page, MEERKAT, 1);
  await page.route("**/api/office/profile", (route) => route.fulfill({
    status: 503, json: { error: { code: "UNAVAILABLE", message: "잠시 연결이 어려워요. 다시 시도해 주세요." } },
  }), { times: 1 });
  await apply(page).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("다시 시도");
  await expect(option(page, 4, MEERKAT)).toBeChecked();
  await apply(page).click();
  await expect(page).toHaveURL(/\/me\?from=kakao$/);
  await expect(page.getByText("미어캣 사원", { exact: true })).toBeVisible();
  await screenshot(page, "badge-mobile");
  const downloading = page.waitForEvent("download");
  await page.getByRole("link", { name: "사원증 이미지 저장", exact: true }).click();
  const badge = await downloading;
  expect(badge.suggestedFilename()).toBe("meerkat-badge.png");
  expect(await badge.failure()).toBeNull();
  await page.getByText("내가 고른 답 5개", { exact: true }).click();
  for (const [i, answer] of MEERKAT.entries()) {
    await expect(page.getByText(OFFICE_QUESTIONS[i].options[answer], { exact: true })).toBeVisible();
  }
  await page.getByRole("link", { name: "내 사원으로 조합하기" }).click();
  await expect(page).toHaveURL(/\/office\/mix\?from=kakao$/);
  await expect(animal(page, "미어캣")).toBeChecked();
  await expect(animal(page, "달팽이")).not.toBeChecked();
  await animal(page, "달팽이").check();
  const saved = page.waitForResponse((response) => new URL(response.url()).pathname === "/api/office/start" && response.request().method() === "POST");
  await page.getByRole("button", { name: "두 사원 조합하기", exact: true }).click();
  const response = await saved;
  expect(response.ok()).toBe(true);
  expect(response.request().postDataJSON()).toEqual({ channel: "kakao", choice: "commute" });
  await expect(page.getByRole("heading", { name: "퇴근 정찰대" })).toBeVisible();
});

test("데스크톱 초대에서 새 사원증을 발급받고 보낸 사람 답을 공개하지 않은 채 원래 짤에 답한다", async ({ page, browser }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.setExtraHTTPHeaders({ "x-vercel-forwarded-for": "office-survey-desktop" });
  const host = await browser.newContext({ extraHTTPHeaders: { "x-vercel-forwarded-for": "office-survey-invite-host" } });
  try {
    const headers = { Origin: new URL(test.info().project.use.baseURL!).origin };
    expect((await host.request.post("/api/session", { headers, data: {} })).ok()).toBe(true);
    expect((await host.request.post("/api/office/profile", { headers, data: { answers: MEERKAT } })).ok()).toBe(true);
    const sender = await host.newPage();
    await sender.goto("/office/mix");
    await expect(animal(sender, "미어캣")).toBeChecked();
    await animal(sender, "달팽이").check();
    await sender.getByRole("button", { name: "두 사원 조합하기", exact: true }).click();
    const link = new URL(await sender.getByLabel("진화 초대 링크").inputValue());
    expect(link.searchParams.get("card")).toBe("commute");
    await page.goto("/");
    await expect(page.getByRole("link", { name: "내 사원증 발급받기" })).toBeVisible();
    await screenshot(page, "home-desktop");
    await page.goto(link.href);
    await expect(page.getByRole("heading", { name: "퇴근 정찰대" })).toBeVisible();
    const privateProfile = await page.request.get("/api/office/profile");
    expect(await privateProfile.json()).toEqual({ data: null });
    const id = link.pathname.split("/").pop()!;
    const preview = await page.request.get("/api/office/invites/" + id);
    expect((await preview.json()).data).toEqual({ arm: "together", owner: false, choice: null, expiresAt: expect.any(Number) });
    await expect(page.getByText(OFFICE_QUESTIONS[0].options[MEERKAT[0]], { exact: true })).toHaveCount(0);
    await page.getByRole("link", { name: "사원증 발급받고 이 초대에 답하기" }).click();
    await expect(page).toHaveURL((url) => url.pathname === "/create" && url.searchParams.get("officeInvite") === id && url.searchParams.get("card") === "commute");
    await fill(page, TURTLE);
    await apply(page).click();
    await expect(page.getByText("거북이 사원", { exact: true })).toBeVisible();
    await screenshot(page, "badge-desktop");
    await page.getByRole("link", { name: "내 사원으로 초대에 답하기" }).click();
    await expect(page).toHaveURL(link.href);
    await expect(page.getByRole("heading", { name: "퇴근 정찰대" })).toBeVisible();
    await expect(animal(page, "거북이")).toBeChecked();
    await animal(page, "달팽이").check();
    await page.getByRole("button", { name: "두 사원 조합하기", exact: true }).click();
    await expect(page.getByRole("heading", { name: "1인 회의실" })).toBeVisible();
  } finally {
    await host.close();
  }
});

test("같은 탭의 재설문 초안은 삭제 취소 시 유지되고 삭제 완료 시 초기화된다", async ({ page }) => {
  await page.setExtraHTTPHeaders({ "x-vercel-forwarded-for": "office-survey-delete" });
  await page.goto("/create");
  await fill(page, MEERKAT);
  await apply(page).click();
  await page.getByRole("link", { name: "설문 다시 하기" }).click();
  await option(page, 0, TURTLE).check();
  await next(page).click();
  await option(page, 1, TURTLE).check();
  await page.goto("/me");
  await page.getByRole("button", { name: "사원증 삭제", exact: true }).click();
  await page.getByRole("button", { name: "취소", exact: true }).click();
  await expect(page.getByText("미어캣 사원", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "설문 다시 하기" }).click();
  await expect(option(page, 1, TURTLE)).toBeChecked();
  await page.goto("/me");
  await page.getByRole("button", { name: "사원증 삭제", exact: true }).click();
  await page.getByRole("button", { name: "사원증과 응답 삭제", exact: true }).click();
  await expect(page.getByRole("heading", { name: "사원증을 삭제했어요." })).toBeVisible();
  expect(await (await page.request.get("/api/office/profile")).json()).toEqual({ data: null });
  await page.getByRole("link", { name: "내 사원증 발급받기" }).click();
  await expect(page.getByRole("group", { name: OFFICE_QUESTIONS[0].prompt, exact: true })).toBeVisible();
  await expect(page.getByRole("radio", { checked: true })).toHaveCount(0);
  await expect(next(page)).toBeDisabled();
});
