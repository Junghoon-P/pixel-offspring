import type { MetadataRoute } from "next";
import { officeChoice, OFFICE_ROSTER } from "../domain/office";
import { languageUrls, siteUrl } from "../shared/officeSeo";
import { localePath } from "../shared/locale";

const sitemap = (): MetadataRoute.Sitemap => {
  const base = "/office/characters";
  const paths = ["/", "/office/mix", base, ...[...OFFICE_ROSTER, ...officeChoice.options].map(key => base + "/" + key)];
  return paths.flatMap(path => (["ko", "en"] as const).map(locale => ({
    url: siteUrl(localePath(path, locale)), alternates: { languages: languageUrls(path) },
  })));
};
export default sitemap;
