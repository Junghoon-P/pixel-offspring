import type { Metadata } from "next";
import { metadataOrigin } from "../../worker/config";
import { localePath, type Locale } from "./locale";
import { officeAssetFor } from "../domain/officeLocale";

export const siteUrl = (path: string): string => new URL(path, metadataOrigin(process.env)).href;
export const languageUrls = (path: string): Record<string, string> => ({
  ko: siteUrl(path), en: siteUrl(localePath(path, "en")), "x-default": siteUrl(path),
});
export const indexableDeployment = (env: NodeJS.ProcessEnv = process.env): boolean =>
  env.VERCEL === "1" ? env.VERCEL_ENV === "production" : env.NODE_ENV === "production" && env.PIXEL_LOCAL_DB !== "true" && Boolean(env.APP_ORIGIN?.startsWith("https://"));

interface PageInfo { title: string; description: string; path: string; locale: Locale; image?: string; alt?: string; imageSize?: readonly [number, number]; publicPage?: boolean }
export const officeMetadata = ({ title, description, path, locale, image, alt, imageSize = [1200, 630], publicPage = false }: PageInfo): Metadata => {
  const indexed = publicPage && indexableDeployment();
  const brand = locale === "en" ? "Office Animals" : "우리 무슨 조합?";
  const url = siteUrl(localePath(path, locale));
  const images = [{ url: image ?? officeAssetFor("office-survey.png", locale), width: imageSize[0], height: imageSize[1], alt: alt ?? title }];
  return {
    title: title + " · " + brand, description,
    robots: { index: indexed, follow: publicPage },
    alternates: publicPage ? { canonical: url, languages: languageUrls(path) } : undefined,
    openGraph: { title, description, ...(publicPage ? { url } : {}), type: "website", siteName: brand,
      locale: locale === "en" ? "en_US" : "ko_KR", images },
    twitter: { card: "summary_large_image", title, description, images },
  };
};
