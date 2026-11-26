import korean from "./officeCopy.json" with { type: "json" };
import english from "./officeCopy.en.json" with { type: "json" };
import { OFFICE_PARENTS, OFFICE_ROSTER, officeChoice, type OfficeAnimal, type OfficeChoice } from "./office";
import type { Locale } from "../shared/locale";

export const OFFICE_INVITE = "우리 팀에서 둘을 합치면?";
const ART = "/creatures/evolution/office";
const COPY = { ko: korean, en: english };
export const officeAssetFor = (file: string, locale: Locale): string =>
  ART + (locale === "en" ? "/en/" : "/") + file;
export const officeBadgeFor = (animal: OfficeAnimal, locale: Locale): string => officeAssetFor(animal + "-badge.png", locale);

export interface OfficePortrait { name: string; line: string; description: string; image: string; card?: string }
export interface OfficeRecipe extends OfficePortrait {
  parents: readonly [OfficeAnimal, OfficeAnimal];
  hint: string;
  card: string;
  preview: string;
}
interface OfficeCatalog {
  animals: Record<OfficeAnimal, OfficePortrait>;
  recipes: Record<OfficeChoice, OfficeRecipe>;
}
const mapRecord = <K extends string, V,>(keys: readonly K[], value: (key: K) => V): Record<K, V> =>
  Object.fromEntries(keys.map(key => [key, value(key)])) as Record<K, V>;

const buildCatalog = (locale: Locale): OfficeCatalog => {
  const copy = COPY[locale];
  return {
    animals: mapRecord(OFFICE_ROSTER, key => ({
      ...copy[key], image: ART + "/" + key + ".webp",
      ...(key === "snail" ? { card: officeAssetFor("office-invite.png", locale) } : {}),
    })),
    recipes: mapRecord(officeChoice.options, key => ({
      ...copy[key], parents: OFFICE_PARENTS[key], image: ART + "/" + key + ".webp",
      card: officeAssetFor(key + "-card.png", locale), preview: officeAssetFor(key + "-preview.png", locale),
    })),
  };
};
const CATALOGS = { ko: buildCatalog("ko"), en: buildCatalog("en") };
export const officeAnimalsFor = (locale: Locale): OfficeCatalog["animals"] => CATALOGS[locale].animals;
export const officeRecipesFor = (locale: Locale): OfficeCatalog["recipes"] => CATALOGS[locale].recipes;
