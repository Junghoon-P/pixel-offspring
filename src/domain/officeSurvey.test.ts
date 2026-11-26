import { expect, it } from "vitest";
import { OFFICE_QUESTIONS, officeAnswers, officeProfile, scoreOfficeAnswers } from "./officeSurvey";
import { OFFICE_ANIMALS } from "./office";

it("다섯 가지 서로 다른 상황에 각 다섯 개의 선택지가 있다", () => {
  expect(OFFICE_QUESTIONS).toHaveLength(5);
  expect(new Set(OFFICE_QUESTIONS.map(({ id }) => id)).size).toBe(5);
  for (const { prompt, options } of OFFICE_QUESTIONS) {
    expect(prompt.trim()).not.toBe("");
    expect(new Set(options).size).toBe(5);
  }
});

it("243개 응답을 결정적으로 채점하며 다섯 동물의 결과 수 차이는 최대 하나다", () => {
  const counts = new Map<string, number>();
  for (let code = 0; code < 243; code++) {
    const answers = officeAnswers.parse(Array.from({ length: 5 }, (_, i) => Math.floor(code / 3 ** i) % 3));
    const animal = scoreOfficeAnswers(answers);
    expect(scoreOfficeAnswers(answers)).toBe(animal);
    expect(officeProfile.parse({ animal, answers })).toEqual({ animal, answers });
    counts.set(animal, (counts.get(animal) ?? 0) + 1);
  }
  expect(counts.size).toBe(5);
  expect([...counts.values()].sort()).toEqual([48, 48, 49, 49, 49]);
});

it.each([[0], [0, 1, 2, 0, 1, 2], [0, -1, 0, 0, 0], [5, 0, 0, 0, 0], [0, 0, 1.5, 2, 0], ["0", 1, 2, 0, 1]])(
  "완성하지 않았거나 보기 번호가 잘못된 답은 저장할 수 없다", (...answers) => {
    expect(officeAnswers.safeParse(answers).success).toBe(false);
  },
);

it("행동 수가 같으면 대표 행동 강도를, 강도까지 같으면 먼저 고른 동물을 따른다", () => {
  expect(scoreOfficeAnswers([2, 1, 2, 0, 0])).toBe("hamster");
  expect(scoreOfficeAnswers([1, 1, 0, 0, 0])).toBe("meerkat");
});

it("확장 설문의 3125개 응답 모두 유효한 결과로 이어지고 여덟 동물이 모두 등장한다", () => {
  const animals = new Set<string>();
  for (let n = 0; n < 3125; n++) {
    const answers = officeAnswers.parse(Array.from({ length: 5 }, (_, i) => Math.floor(n / 5 ** i) % 5));
    animals.add(officeProfile.parse({ animal: scoreOfficeAnswers(answers), answers }).animal);
  }
  expect([...animals].sort()).toEqual(Object.keys(OFFICE_ANIMALS).sort());
});
