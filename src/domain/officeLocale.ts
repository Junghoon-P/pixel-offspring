import copy from "./officeCopy.en.json";
import { OFFICE_ANIMALS, OFFICE_RECIPES, OFFICE_ROSTER, officeChoice, type OfficeAnimal, type OfficeChoice, type OfficeRecipe } from "./office";
import type { Locale } from "../shared/locale";

export const officeAssetFor = (file: string, locale: Locale): string =>
  "/creatures/evolution/office/" + (locale === "en" ? "en/" : "") + file;

export const officeBadgeFor = (animal: OfficeAnimal, locale: Locale): string => officeAssetFor(animal + "-badge.png", locale);

export interface OfficePortrait { name: string; line: string; description: string; image: string; card?: string }
const mapRecord = <K extends string, V,>(keys: readonly K[], value: (key: K) => V): Record<K, V> =>
  Object.fromEntries(keys.map((key) => [key, value(key)])) as Record<K, V>;

const englishAnimals = mapRecord(OFFICE_ROSTER, (key): OfficePortrait => ({
  ...copy[key], image: OFFICE_ANIMALS[key].image,
  ...(key === "snail" ? { card: officeAssetFor("office-invite.png", "en") } : {}),
}));
const englishRecipes = mapRecord(officeChoice.options, (key): OfficeRecipe => ({
  ...OFFICE_RECIPES[key], ...copy[key],
  card: officeAssetFor(key + "-card.png", "en"), preview: officeAssetFor(key + "-preview.png", "en"),
}));
export const officeAnimalsFor = (locale: Locale): Record<OfficeAnimal, OfficePortrait> =>
  locale === "en" ? englishAnimals : OFFICE_ANIMALS;
export const officeRecipesFor = (locale: Locale): Record<OfficeChoice, OfficeRecipe> =>
  locale === "en" ? englishRecipes : OFFICE_RECIPES;
