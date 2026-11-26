import { expect, it } from "vitest";
import { OFFICE_ROSTER, officeChoice, parseOfficeCard } from "./office";
import { officeAnimalsFor, officeRecipesFor, officeBadgeFor } from "./officeLocale";

it("회사원 여덟 종에서 순서와 관계없이 가능한 28쌍이 각각 다른 짤과 미리보기로 연결된다", () => {
  const animals = OFFICE_ROSTER;
  const expected = animals.flatMap((first, index) => animals.slice(index + 1).map((second) => [first, second].sort().join("/")));
  const recipes = Object.values(officeRecipesFor("ko"));
  expect(animals).toHaveLength(8);
  expect(recipes.map((art) => [...art.parents].sort().join("/")).sort()).toEqual(expected.sort());
  for (const prop of ["name", "card", "image", "preview"] as const) {
    expect(new Set(recipes.map((art) => art[prop])).size).toBe(28);
  }
});
it("링크의 짤 선택에는 실제 조합 한 개만 허용한다", () => {
  expect(parseOfficeCard("ratrace")).toBe("ratrace");
  for (const invalid of [undefined, "", "unknown", "root", ["ratrace", "booth"]]) {
    expect(parseOfficeCard(invalid)).toBeUndefined();
  }
});

it("한·영 카탈로그는 원화를 공유하고 언어별 사원증과 조합 카드를 제공한다", () => {
  const root = "/creatures/evolution/office/";
  for (const locale of ["ko", "en"] as const) {
    const animals = officeAnimalsFor(locale);
    const recipes = officeRecipesFor(locale);
    const media = locale === "en" ? root + "en/" : root;
    expect(Object.keys(animals)).toEqual(OFFICE_ROSTER);
    expect(Object.keys(recipes)).toEqual(officeChoice.options);
    for (const key of OFFICE_ROSTER) {
      expect(animals[key].image).toBe(root + key + ".webp");
      expect(animals[key].card).toBe(key === "snail" ? media + "office-invite.png" : undefined);
      expect(officeBadgeFor(key, locale)).toBe(media + key + "-badge.png");
    }
    for (const key of officeChoice.options) {
      expect(recipes[key]).toMatchObject({
        image: root + key + ".webp", card: media + key + "-card.png", preview: media + key + "-preview.png",
      });
    }
  }
});
