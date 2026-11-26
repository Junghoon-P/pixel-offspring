// @vitest-environment jsdom
import { expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { Home } from "../../components/Home";
import { OfficeQuiz } from "./OfficeQuiz";
import { OfficeInvite } from "../evolution/EvolutionInvite";
import { OfficeCodex } from "../evolution/EvolutionCodex";
import { officeRecipesFor } from "../../domain/officeLocale";
import { questionsFor } from "./officeQuestions";
import { pairingPath } from "../../shared/officeJourney";
import { render, setupDom, text } from "../../../tests/unit/dom";
import { ok } from "../../../tests/unit/fixtures";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
setupDom();
const id = "56982ad3-411b-40a2-acd9-43afacc53499";
const preview = { arm: "together", owner: false, choice: null, expiresAt: 4102444800000 };

it("영어 홈과 첫 문항을 HTML로 제공하고 영어 경로에서 모집 채널을 이어간다", () => {
  const home = renderToStaticMarkup(<Home locale="en" journey={{ from: "kakao" }} />);
  expect(home).toContain('href="/en/create?from=kakao"');
  expect(home).toContain('href="/en/office/characters"');
  expect(home).not.toMatch(/[가-힣]/);
  const quiz = renderToStaticMarkup(<OfficeQuiz locale="en" journey={{ from: "kakao" }} />);
  expect(quiz).toContain("Your manager says");
  expect(quiz.match(/type="radio"/g)).toHaveLength(5);
  expect(questionsFor("en").map((q) => [q.id, q.options.length])).toEqual(questionsFor("ko").map((q) => [q.id, q.options.length]));
  expect(pairingPath({ officeInvite: id, card: "glassdesk" }, "en")).toBe("/en/office/" + id + "?card=glassdesk");
  expect(pairingPath({ officeInvite: id, card: "glassdesk", from: "kakao" }, "en")).toBe("/en/office/" + id + "?from=kakao&card=glassdesk");
  expect(pairingPath({ from: "kakao" }, "en")).toBe("/en/office/mix?from=kakao");
});

it("회사원 초대와 도감은 영문 카드·초대·공유 미디어를 사용한다", async () => {
  vi.stubGlobal("fetch", async (path: string) => {
    if (path.endsWith("/profile")) return ok(null);
    if (path.endsWith("/book")) return ok({
      inviteId: id, inviteExpiresAt: preview.expiresAt, featured: "glassdesk", branches: [
        { choice: "scheduledmail", own: 0, together: 2 }, { choice: "glassdesk", own: 1, together: 0 },
      ],
    });
    if (path.endsWith("/session")) return ok({ active: true });
    if (path.endsWith("/visit")) return ok({ accepted: true });
    return ok(preview);
  });
  await render(<OfficeInvite id={id} card="glassdesk" locale="en" />);
  expect(text()).toContain(officeRecipesFor("en").glassdesk.name);
  expect(document.querySelector('a[href^="/en/create"]')?.getAttribute("href")).toBe("/en/create?officeInvite=" + id + "&card=glassdesk");
  expect(document.querySelectorAll('input[type="checkbox"]')).toHaveLength(8);
  expect(text()).not.toMatch(/[가-힣]/);
  await render(<OfficeCodex locale="en" card="glassdesk" />);
  const titles = [...document.querySelectorAll(".evolution-shelf > ul h3")].map(heading => heading.textContent);
  expect(titles).toEqual(["Window Seat", "Scheduled Send"]);
  expect(document.querySelectorAll(".codex-hints li")).toHaveLength(26);
  expect(text()).toContain("Together: 2");
  expect(document.querySelector<HTMLInputElement>("#evolution-link")?.value).toContain("/en/office/" + id + "?card=glassdesk");
  expect(document.querySelector('a[href$="/en/glassdesk-card.png"]')).not.toBeNull();
  expect(document.querySelector('a[href$="/en/office-story.mp4"]')).not.toBeNull();
  expect(text()).not.toMatch(/[가-힣]/);
});

it("만료된 영어 초대는 만료 이유와 다시 시도할 수 있는 영어 화면을 보여준다", async () => {
  vi.stubGlobal("fetch", async () => Response.json({ error: { code: "GONE", message: "이 초대는 만료됐어요." } }, { status: 410 }));
  await render(<OfficeInvite locale="en" id={id} />);
  expect(document.querySelector('[role="alert"]')?.textContent).toBe("This invitation has expired.");
  expect(document.querySelector('a[href="/en"]')?.textContent).toBe("Back to home");
  expect(text()).not.toMatch(/[가-힣]/);
});

it("도감 상세에서 고른 사원·조합은 수정할 수 있고 확인 버튼을 누르기 전에는 저장하지 않는다", async () => {
  const { OfficeStart } = await import("../evolution/OfficeStart");
  const { click, button } = await import("../../../tests/unit/dom");
  const requests: string[] = [];
  vi.stubGlobal("fetch", async (path: string) => {
    requests.push(path);
    if (path.endsWith("/profile")) return ok({ animal: "hamster", answers: [0, 0, 0, 0, 0] });
    if (path.endsWith("/start")) return ok({ inviteId: id, inviteExpiresAt: preview.expiresAt, featured: "root", branches: [] });
    if (path.endsWith("/session")) return ok({ active: true });
    return ok({ accepted: true });
  });
  const checked = (): string[] => [...document.querySelectorAll('input[type="checkbox"]:checked')]
    .map((input) => input.closest("label")?.querySelector("strong")?.textContent ?? "");
  await render(<OfficeStart locale="en" initialAnimal="owl" />);
  expect(checked()).toEqual(["Night Owl"]);
  await render(<OfficeStart locale="en" initialPair="glassdesk" />);
  expect(checked()).toEqual(["Desk Snail", "Meeting Gecko"]);
  expect(requests.some((p) => p.endsWith("/start"))).toBe(false);
  const boxes = document.querySelectorAll<HTMLInputElement>('input[type="checkbox"]');
  await click(boxes[0]);
  expect(checked()).toEqual(["Meeting Gecko"]);
  await click(boxes[1]);
  await click(button("Pair these animals"));
  expect(requests.filter((p) => p.endsWith("/start"))).toHaveLength(1);
});
