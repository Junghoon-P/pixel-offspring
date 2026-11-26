import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import type { ReactElement } from "react";
import { OFFICE_ROSTER, officeAnimal, officeChoice, type OfficeAnimal, type OfficeChoice, type OfficeRecipe } from "../../domain/office";
import { officeAnimalsFor, officeBadgeFor, officeRecipesFor, type OfficePortrait } from "../../domain/officeLocale";
import { localePath, type Locale } from "../../shared/locale";
import { officeMetadata } from "../../shared/officeSeo";

export const CATALOG_PATH = "/office/characters";
export const getCatalogKeys = (): string[] => [...OFFICE_ROSTER, ...officeChoice.options];
const pathFor = (key: string, locale: Locale): string => localePath(CATALOG_PATH + "/" + key, locale);
const catalogName = (locale: Locale): string => locale === "en" ? "Office animal field guide" : "동물회사 캐릭터 도감";
const intro = (locale: Locale): string => locale === "en"
  ? "Meet eight coworkers and see what happens when their office habits collide in 28 different pairs."
  : "동물 사원 8명의 일하는 버릇과, 둘이 만나 생긴 직장인 밈 28종을 만나 보세요.";
type CatalogEntry = { kind: "animal"; key: OfficeAnimal; art: OfficePortrait } | { kind: "pair"; key: OfficeChoice; art: OfficeRecipe };
const getEntry = (slug: string, locale: Locale): CatalogEntry => {
  const animal = officeAnimal.safeParse(slug).data;
  if (animal) return { kind: "animal", key: animal, art: officeAnimalsFor(locale)[animal] };
  const recipe = officeChoice.safeParse(slug).data;
  if (recipe) return { kind: "pair", key: recipe, art: officeRecipesFor(locale)[recipe] };
  return notFound();
};
export const catalogMetadata = (locale: Locale, slug?: string): Metadata => {
  if (!slug) return officeMetadata({ title: catalogName(locale), description: intro(locale), locale, path: CATALOG_PATH, publicPage: true });
  const entry = getEntry(slug, locale);
  const animal = entry.kind === "animal";
  const category = locale === "en" ? (animal ? "Office animal" : "Workplace meme") : (animal ? "동물 사원" : "직장인 조합 짤");
  return officeMetadata({ title: entry.art.name + " · " + category, description: entry.art.description.replace(/[.!?]$/, "") + ". “" + entry.art.line + "”",
    path: CATALOG_PATH + "/" + slug, locale, publicPage: true, image: animal ? officeBadgeFor(entry.key, locale) : entry.art.preview, alt: entry.art.description,
    ...(animal ? { imageSize: [900, 1100] as const } : {}) });
};
const CatalogList = ({ locale, kind, keys }: { locale: Locale; kind: "animals" | "pairs"; keys: readonly (OfficeAnimal | OfficeChoice)[] }): ReactElement => {
  const animals = officeAnimalsFor(locale);
  const recipes = officeRecipesFor(locale);
  return <ul className={"catalog-list " + kind} itemScope itemType="https://schema.org/ItemList">
    {keys.map((key, index) => {
      const parsed = officeAnimal.safeParse(key);
      const art = parsed.success ? animals[parsed.data] : recipes[officeChoice.parse(key)];
      return <li key={key} itemProp="itemListElement" itemScope itemType="https://schema.org/ListItem">
        <meta itemProp="position" content={String(index + 1)} />
        <Link itemProp="url" href={pathFor(key, locale)}>
          <Image src={art.image} alt="" width={88} height={88} unoptimized />
          <span><strong itemProp="name">{art.name}</strong><small>{art.line}</small></span>
        </Link></li>;
    })}
  </ul>;
};
export const OfficeCatalog = ({ locale }: { locale: Locale }): ReactElement => (
  <article className="catalog">
    <h1>{catalogName(locale)}</h1><p>{intro(locale)}</p>
    <h2>{locale === "en" ? "Meet the eight animals" : "동물 사원 8명"}</h2>
    <CatalogList locale={locale} kind="animals" keys={OFFICE_ROSTER} />
    <h2>{locale === "en" ? "All 28 pairings" : "회사원 조합 28종"}</h2>
    <CatalogList locale={locale} kind="pairs" keys={officeChoice.options} />
  </article>
);
const Portrait = ({ art }: { art: OfficePortrait }): ReactElement => (
  <figure className="catalog-portrait"><Image src={art.image} alt={art.description} width={340} height={340} unoptimized />
    <figcaption>“{art.line}”</figcaption></figure>
);
export const OfficeCatalogEntry = ({ locale, slug }: { locale: Locale; slug: string }): ReactElement => {
  const entry = getEntry(slug, locale);
  const en = locale === "en";
  const recipes = officeRecipesFor(locale);
  const base = entry.kind === "animal";
  const keys = base ? officeChoice.options.filter(key => recipes[key].parents.some(parent => parent === entry.key)) : entry.art.parents;
  return <article className="catalog">
    <Link href={localePath(CATALOG_PATH, locale)}>{en ? "All office animals and pairings" : "전체 캐릭터 도감"}</Link>
    <h1>{entry.art.name}</h1><p>{entry.art.description}</p><Portrait art={entry.art} />
    <Link className="button primary-cta" href={localePath("/office/mix", locale) + "?" + (base ? "animal=" : "pair=") + entry.key}>
      {base ? (en ? "Pair this animal" : "이 사원으로 조합하기") : (en ? "Try this pairing" : "이 조합 해보기")}</Link>
    <h2>{base ? (en ? "Pairings with this coworker" : "이 사원이 만나는 동료들") : (en ? "Meet the two coworkers" : "이 조합의 두 사원")}</h2>
    <CatalogList locale={locale} kind={base ? "pairs" : "animals"} keys={keys} />
  </article>;
};
