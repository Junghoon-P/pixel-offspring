import type { ReactElement } from "react";
import Link from "next/link";
import { DemoDisclosure } from "./DemoDisclosure";
import { OfficeRoster } from "./OfficeRoster";
import { journeyPath, type Journey } from "../shared/officeJourney";
import { OfficeHomeVisit } from "../features/evolution/useEvolutionVisibility";

export const Home = ({ journey = {} }: { journey?: Journey }): ReactElement => (
  <div className="home-page">
    <OfficeHomeVisit />
    <section className="home-hero">
      <div className="hero-copy">
        <p className="section-kicker">동물회사 사원증 발급실</p>
        <h1>회사에서 나는<br />어떤 동물일까?</h1>
        <p>퇴근 1분 전, 팀 채팅방에 메시지가 떴다.<br />내가 고른 행동 다섯 개가 사원증이 돼요.</p>
        <Link className="button primary-cta" href={journeyPath("/create", journey)}>내 사원증 발급받기 <span aria-hidden="true">↗</span></Link>
        <Link className="hero-shortcut" href={journeyPath("/office/mix", journey)}>설문 없이 바로 조합하기</Link>
      </div>
      <OfficeRoster />
    </section>
    <section className="home-routes">
      <Link href="/me"><strong>내 사원증</strong><span>내 동물과 내가 고른 답 보기</span></Link>
      <Link href="/office"><strong>회사원 도감</strong><span>동료와 발견한 조합 다시 보기</span></Link>
    </section>
    <DemoDisclosure />
  </div>
);
