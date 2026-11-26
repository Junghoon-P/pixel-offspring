import { expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import sitemap from "../app/sitemap";
import robots from "../app/robots";
import { officeMetadata, indexableDeployment } from "./officeSeo";
import { surfaceMetadata } from "../features/office/OfficeRoutes";
import { OFFICE_CATALOG_KEYS } from "../domain/office";
import { catalogMetadata, OfficeCatalog, OfficeCatalogEntry } from "../features/office/OfficeCatalog";

it("운영에서만 공개 페이지 색인을 허용하고 요청별 사원증과 초대는 제외한다", () => {
  expect(indexableDeployment({ NODE_ENV: "production", VERCEL: "1", VERCEL_ENV: "production" })).toBe(true);
  expect(indexableDeployment({ NODE_ENV: "production", VERCEL: "1", VERCEL_ENV: "preview" })).toBe(false);
  expect(indexableDeployment({ NODE_ENV: "development", APP_ORIGIN: "http://127.0.0.1:5173" })).toBe(false);
  vi.stubEnv("VERCEL", "1"); vi.stubEnv("VERCEL_ENV", "production"); vi.stubEnv("APP_ORIGIN", "https://office.example");
  try {
    for (const surface of ["home", "mix"] as const) {
      for (const locale of ["ko", "en"] as const) {
        expect(surfaceMetadata(surface, locale, { from: "kakao" }).robots).toEqual({ index: true, follow: true });
        const invitePage = surfaceMetadata(surface, locale, { officeInvite: "56982ad3-411b-40a2-acd9-43afacc53499", card: "nightglass" });
        expect(invitePage).toMatchObject({ robots: { index: false, follow: false }, alternates: undefined });
      }
    }
    const meta = catalogMetadata("en", "nightglass");
    expect(meta).toMatchObject({ robots: { index: true, follow: true },
      alternates: { canonical: "https://office.example/en/office/characters/nightglass", languages: {
        ko: "https://office.example/office/characters/nightglass", en: "https://office.example/en/office/characters/nightglass",
        "x-default": "https://office.example/office/characters/nightglass" } } });
    expect(officeMetadata({ title: "Private", description: "A badge", locale: "en", path: "/me" }))
      .toMatchObject({ robots: { index: false, follow: false }, alternates: undefined });
  } finally { vi.unstubAllEnvs(); }
});
it("사이트맵 양 언어 URL 78개와 검색용 캐릭터 링크 및 조합 부모가 일치한다", () => {
  const urls = sitemap();
  expect(urls).toHaveLength(78);
  expect(new Set(urls.map(entry => entry.url)).size).toBe(78);
  const paths = urls.map(entry => new URL(entry.url).pathname);
  expect(paths).not.toContain("/en/me");
  expect(paths).not.toContain("/office");
  expect(robots().sitemap).toMatch(/\/sitemap\.xml$/);
  for (const locale of ["ko", "en"] as const) {
    const prefix = locale === "en" ? "/en" : "";
    const listing = renderToStaticMarkup(<OfficeCatalog locale={locale} />);
    for (const slug of OFFICE_CATALOG_KEYS) {
      const path = prefix + "/office/characters/" + slug;
      expect(paths).toContain(path);
      expect(listing).toContain('href="' + path + '"');
    }
    const result = renderToStaticMarkup(<OfficeCatalogEntry locale={locale} slug="nightglass" />);
    expect(result).toContain(prefix + "/office/mix?pair=nightglass");
    expect(result).toContain(prefix + "/office/characters/owl");
    expect(result).toContain(prefix + "/office/characters/gecko");
  }
});
