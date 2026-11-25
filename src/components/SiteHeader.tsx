"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactElement } from "react";

export const SiteHeader = (): ReactElement => {
  const path = usePathname();
  const active = path === "/create" ? "/me" : path;
  return (
    <header className="site-header">
      <div className="site-bar">
        <Link className="site-brand" href="/"><i aria-hidden="true" />우리 무슨 조합?</Link>
        <nav aria-label="주 메뉴">
          {[["/me", "사원증"], ["/office/mix", "조합실"], ["/office", "도감"]].map(([href, label]) =>
            <Link key={href} href={href} aria-current={active === href ? "page" : undefined}>{label}</Link>)}
        </nav>
      </div>
    </header>
  );
};
