import type { Metadata } from "next";
import type { ReactElement, ReactNode } from "react";
import Link from "next/link";
import { metadataOrigin } from "../../worker/config";
import { SiteHeader } from "./SiteHeader";
import { officeCatalogPath } from "../shared/officeJourney";
import { localePath, type Locale } from "../shared/locale";
import "../style.css";
import "../evolution.css";
import "../office.css";
import "../catalog.css";

export const shellMetadata = (locale: Locale): Metadata => ({
  metadataBase: new URL(metadataOrigin(process.env)),
  title: locale === "en" ? "Office Animals" : "우리 무슨 조합?",
  description: locale === "en" ? "Get an office animal badge and make a workplace meme with a coworker." : "내 동물 사원증을 발급하고 동료와 회사원 짤을 만드는 게임.",
  robots: { index: false, follow: false },
  icons: { icon: [{ url: "/favicon.png", type: "image/png", sizes: "64x64" }] },
});
export const SiteDocument = ({ children, locale }: { children: ReactNode; locale: Locale }): ReactElement => {
  const en = locale === "en";
  return <html lang={locale}><body>
    <a className="skip-link" href="#content">{en ? "Skip to content" : "본문으로 건너뛰기"}</a>
    <SiteHeader locale={locale} />
    <main id="content">{children}</main>
    <footer className="site-footer">
      <div><strong>{en ? "Office Animals" : "우리 무슨 조합?"}</strong><p>{en ? "Your badge and collection live in this browser." : "이 브라우저에서 사원증과 도감을 관리해요."}</p></div>
      <div className="archive-links">
        <Link href={localePath(officeCatalogPath(), locale)}>{en ? "Meet the animals" : "동물 사원 소개"}</Link>
        <Link href="/me/classic">{en ? "Korean creature archive" : "기존 생물 보관함"}</Link>
        {!en && <><Link href="/create/classic">기존 10문항 설문</Link><Link href="/e/start">고양이·감자 도감</Link></>}
      </div>
    </footer></body></html>;
};
