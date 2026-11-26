"use client";
import { LanguageSwitch } from "./LanguageSwitch";
import { officeText } from "../features/office/officeText";
import { type Locale, localePath } from "../shared/locale";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactElement } from "react";

export const SiteHeader = ({ locale = "ko" }: { locale?: Locale } = {}): ReactElement => {
  const path = usePathname();
  const active = path === localePath("/create", locale) ? localePath("/me", locale) : path;
  return (
    <header className="site-header">
      <div className="site-bar">
        <Link className="site-brand" href={localePath("/", locale)}><i aria-hidden="true" />{officeText(locale, "우리 무슨 조합?")}</Link>
        <nav aria-label={officeText(locale, "주 메뉴")}>
          {[["/me", officeText(locale, "사원증")], ["/office/mix", officeText(locale, "조합실")], ["/office", officeText(locale, "도감")]].map(([href, label]) =>
            <Link key={href} href={localePath(href, locale)} aria-current={active === localePath(href, locale) ? "page" : undefined}>{label}</Link>)}
          <LanguageSwitch locale={locale} />
        </nav>
      </div>
    </header>
  );
};
