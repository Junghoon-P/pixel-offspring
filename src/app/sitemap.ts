import type { MetadataRoute } from "next";
import { OFFICE_CATALOG_KEYS } from "../domain/office";
import { officeCatalogPath } from "../shared/officeJourney";
import { languageUrls, siteUrl } from "../shared/officeSeo";
import { localePath } from "../shared/locale";

const sitemap = (): MetadataRoute.Sitemap => {
  const paths = ["/", "/office/mix", officeCatalogPath(), ...OFFICE_CATALOG_KEYS.map(officeCatalogPath)];
  return paths.flatMap(path => (["ko", "en"] as const).map(locale => ({
    url: siteUrl(localePath(path, locale)), alternates: { languages: languageUrls(path) },
  })));
};
export default sitemap;
