"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, type ReactElement } from "react";
import { localePath, type Locale } from "../shared/locale";

const destination = (path: string, query: URLSearchParams, target: Locale): string => {
  const base = path.replace(/^\/en(?=\/|$)/, "") || "/";
  if (!/^\/(?:$|create$|me$|office(?:\/|$))/.test(base) || query.has("invite")) return localePath("/", target);
  const safe = new URLSearchParams();
  for (const key of ["series", "from", "officeInvite", "card", "pair", "animal"]) {
    const value = query.get(key);
    if (value) safe.set(key, value);
  }
  if (target === "ko" && base === "/" && safe.has("from")) safe.set("series", "office");
  return localePath(base, target) + (safe.size ? "?" + safe.toString() : "");
};
const SwitchLink = ({ locale, path, query }: { locale: Locale; path: string; query: URLSearchParams }): ReactElement => {
  const target = locale === "ko" ? "en" : "ko";
  return <Link className="language-switch" href={destination(path, query, target)} hrefLang={target} lang={target}>
    {target === "en" ? "English" : "한국어"}
  </Link>;
};
const WithSearch = ({ locale, path }: { locale: Locale; path: string }): ReactElement => {
  const query = useSearchParams();
  return <SwitchLink locale={locale} path={path} query={new URLSearchParams(query.toString())} />;
};
export const LanguageSwitch = ({ locale }: { locale: Locale }): ReactElement => {
  const path = usePathname();
  return <Suspense fallback={<SwitchLink locale={locale} path={path} query={new URLSearchParams()} />}>
    <WithSearch locale={locale} path={path} />
  </Suspense>;
};
