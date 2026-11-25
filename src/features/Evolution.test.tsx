// @vitest-environment jsdom
import { expect, it, vi } from "vitest";
import { act } from "react";
import { EvolutionStart } from "./evolution/EvolutionStart";
import { EvolutionInvite } from "./evolution/EvolutionInvite";
import { EvolutionCodex } from "./evolution/EvolutionCodex";
import { button, click, render, setupDom, text } from "../../tests/unit/dom";
import { failure, ok } from "../../tests/unit/fixtures";
const nav = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => nav }));
setupDom();
const id = "56982ad3-411b-40a2-acd9-43afacc53499";
const book = { inviteId: id, inviteExpiresAt: 4102444800000, featured: "root", branches: [] };
const preview = { arm: "together", owner: false, choice: null, expiresAt: 4102444800000 };

it("홈 조합 실패는 다시 시도할 수 있고 모집 출처는 저장 요청에만 붙인다", async () => {
  history.replaceState(null, "", "/?from=kakao");
  let failed = true;
  const requests: string[] = [];
  vi.stubGlobal("fetch", async (path: string, init?: RequestInit) => {
    if (path.endsWith("/start")) {
      requests.push(String(init?.body));
      return failed ? failure("조합을 저장할 수 없어요") : ok(book);
    }
    return ok({ active: true });
  });
  await render(<EvolutionStart />);
  await click(button("고양이와 감자 조합하기"));
  expect(text()).toContain("조합을 저장할 수 없어요");
  failed = false;
  await click(button("고양이와 감자 조합하기"));
  expect(requests).toEqual(['{"channel":"kakao"}', '{"channel":"kakao"}']);
  expect(nav.push).toHaveBeenCalledWith("/e");
});
it("초대 재진입과 선택 오류에서 저장된 진화를 보여준다", async () => {
  let failed = true;
  vi.stubGlobal("fetch", async (path: string) => {
    if (path.endsWith("/session")) return ok({ active: true });
    if (path.endsWith("/choose")) return failed ? failure("다시 골라 주세요") : ok({ ...preview, choice: "ghost" });
    return ok(preview);
  });
  await render(<EvolutionInvite id={id} />);
  const action = (): HTMLButtonElement => document.querySelector<HTMLButtonElement>('button[value="ghost"]')!;
  await click(action());
  expect(text()).toContain("다시 골라 주세요");
  failed = false;
  await click(action());
  expect(text()).toContain("알리바이 유령");
  expect(text()).toContain("내 친구한테도 물어보기");
});
it("숨은 미리보기는 세션이나 열람을 만들지 않고 실제 화면이 열릴 때 기록한다", async () => {
  const visibility = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
  const network = vi.fn(async (path: string) => (path.endsWith("/session") ? ok({ active: true }) : ok(preview)));
  vi.stubGlobal("fetch", network);
  await render(<EvolutionInvite id={id} />);
  expect(network).not.toHaveBeenCalled();
  visibility.mockReturnValue("visible");
  await act(async () => document.dispatchEvent(new Event("visibilitychange")));
  expect(network.mock.calls.some(([path]) => path.endsWith("/open"))).toBe(true);
});
it("빈 도감과 링크 복사·취소·수동 공유를 처리한다", async () => {
  let saved = false;
  vi.stubGlobal("fetch", async (path: string) =>
    path.endsWith("/book") ? ok(saved ? book : null) : ok({ accepted: true }),
  );
  await render(<EvolutionCodex />);
  expect(text()).toContain("아직 발견한 생물이 없어요");
  saved = true;
  await act(async () => window.dispatchEvent(new Event("focus")));
  await click(button("초대 링크 복사"));
  expect(navigator.clipboard.writeText).toHaveBeenCalledWith(expect.stringContaining("/e/" + id));
  vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("denied"));
  await click(button("초대 링크 복사"));
  expect(text()).toContain("직접 복사");
  Object.defineProperty(navigator, "share", {
    configurable: true,
    value: vi.fn().mockRejectedValue(new DOMException("", "AbortError")),
  });
  await click(button("친구에게 보내기"));
  expect(document.querySelector('[role="alert"]')).toBeNull();
});

it("첫 결과 전송이 실패해도 홈에서 원래 열람 시각을 다시 보낸다", async () => {
  const visits: { surface: string; firstView?: { at: number; inviteId: string } }[] = [];
  vi.stubGlobal("fetch", async (path: string, init: RequestInit) => {
    if (path.endsWith("/book")) return ok(book);
    if (path.endsWith("/visit")) {
      visits.push(JSON.parse(String(init.body)));
      return visits.length === 1 ? failure("offline", 503) : ok({ accepted: true });
    }
    return ok({ active: true });
  });
  await render(<EvolutionCodex />);
  expect(visits[0]?.firstView).toEqual({ at: expect.any(Number), inviteId: id });
  await render(<EvolutionStart />);
  expect(visits[1]).toEqual({ surface: "home", firstView: visits[0].firstView });
});
