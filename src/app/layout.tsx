import type { Metadata } from "next";
import type { ReactElement, ReactNode } from "react";
import Link from "next/link";
import { metadataOrigin } from "../../worker/config";
import { SiteHeader } from "../components/SiteHeader";
import "../style.css";
import "../evolution.css";
import "../office.css";
export const metadata: Metadata = {
  metadataBase: new URL(metadataOrigin(process.env)),
  title: "우리 무슨 조합?", description: "내 동물 사원증을 발급하고 동료와 회사원 짤을 만드는 게임.",
  robots: { index: false, follow: false },
  icons: { icon: [{ url: "/favicon.png", type: "image/png", sizes: "64x64" }] },
};
const RootLayout = ({ children }: { children: ReactNode }): ReactElement => (
  <html lang="ko">
    <body>
      <a className="skip-link" href="#content">본문으로 건너뛰기</a>
      <SiteHeader />
      <main id="content">{children}</main>
      <footer className="site-footer">
        <div><strong>우리 무슨 조합?</strong><p>이 브라우저에서 사원증과 도감을 관리해요.</p></div>
        <div className="archive-links" aria-label="이전 시리즈">
          <Link href="/me/classic">기존 생물 보관함</Link>
          <Link href="/create/classic">기존 10문항 설문</Link>
          <Link href="/e/start">고양이·감자 도감</Link>
        </div>
      </footer>
    </body>
  </html>
);
export default RootLayout;
