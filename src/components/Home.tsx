import { officeText } from "../features/office/officeText";
import { type Locale, localePath } from "../shared/locale";
import type { ReactElement } from "react";
import Link from "next/link";
import { DemoDisclosure } from "./DemoDisclosure";
import { OfficeRoster } from "./OfficeRoster";
import { journeyPath, officeCatalogPath, type Journey } from "../shared/officeJourney";
import { OfficeHomeVisit } from "../features/evolution/useEvolutionVisibility";

export const Home = ({ journey = {}, locale = "ko" }: { journey?: Journey; locale?: Locale }): ReactElement => (
  <div className="home-page">
    <OfficeHomeVisit />
    <section className="home-hero">
      <div className="hero-copy">
        <p className="section-kicker">{officeText(locale, "동물회사 사원증 발급실")}</p>
        <h1>{officeText(locale, "회사에서 나는")}<br />{officeText(locale, "어떤 동물일까?")}</h1>
        <p>{officeText(locale, "퇴근 1분 전, 팀 채팅방에 메시지가 떴다.")}<br />{officeText(locale, "내가 고른 행동 다섯 개가 사원증이 돼요.")}</p>
        <Link className="button primary-cta" href={journeyPath("/create", journey, locale)}>{officeText(locale, "내 사원증 발급받기")} <span aria-hidden="true">↗</span></Link>
        <Link className="hero-shortcut" href={journeyPath("/office/mix", journey, locale)}>{officeText(locale, "설문 없이 바로 조합하기")}</Link>
      </div>
      <OfficeRoster locale={locale} />
    </section>
    <section className="home-routes">
      <Link href={journeyPath("/me", journey, locale)}><strong>{officeText(locale, "내 사원증")}</strong><span>{officeText(locale, "내 동물과 내가 고른 답 보기")}</span></Link>
      <Link href={journeyPath("/office", journey, locale)}><strong>{officeText(locale, "회사원 도감")}</strong><span>{officeText(locale, "동료와 발견한 조합 다시 보기")}</span></Link>
      <Link href={localePath(officeCatalogPath(), locale)}><strong>{officeText(locale, "동물 사원 소개")}</strong><span>{officeText(locale, "모든 동물 사원 만나기")}</span></Link>
    </section>
    {locale === "ko" && <DemoDisclosure />}
  </div>
);
