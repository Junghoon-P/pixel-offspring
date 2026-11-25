import { expect, it } from "vitest";
import { OFFICE_ANIMALS, OFFICE_RECIPES, officeChoice, parseOfficeCard } from "./office";

it("회사원 다섯 종에서 순서와 관계없이 가능한 열 쌍이 각각 다른 짤과 미리보기로 연결된다", () => {
  const animals = Object.keys(OFFICE_ANIMALS);
  const expected = animals.flatMap((first, index) => animals.slice(index + 1).map((second) => [first, second].sort().join("/")));
  const recipes = officeChoice.options.map((key) => OFFICE_RECIPES[key]);
  expect(animals).toHaveLength(5);
  expect(recipes.map((art) => [...art.parents].sort().join("/")).sort()).toEqual(expected.sort());
  for (const prop of ["name", "card", "image", "preview"] as const) {
    expect(new Set(recipes.map((art) => art[prop])).size).toBe(10);
  }
});
it("링크의 짤 선택에는 실제 조합 한 개만 허용한다", () => {
  expect(parseOfficeCard("ratrace")).toBe("ratrace");
  for (const invalid of [undefined, "", "unknown", "root", ["ratrace", "booth"]]) {
    expect(parseOfficeCard(invalid)).toBeUndefined();
  }
});
