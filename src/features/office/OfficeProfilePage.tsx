"use client";
import { localizedResource } from "./officeErrors";
import { officeText } from "./officeText";
import type { Locale } from "../../shared/locale";
import Link from "next/link";
import { useState, type ReactElement } from "react";
import { OfficeBadge } from "../../components/OfficeBadge";
import { questionsFor } from "./officeQuestions";
import type { OfficeProfile } from "../../domain/officeSurvey";
import { officeBadgeFor } from "../../domain/officeLocale";
import type { OfficeAnimal } from "../../domain/office";
import { fetchOfficeProfile, deleteOfficeProfile } from "../../shared/officeProfileApi";
import { journeyPath, pairingPath, type Journey } from "../../shared/officeJourney";
import { useResource } from "../../shared/useResource";
import { useEvolutionAction } from "../evolution/EvolutionParts";

const HABITS: Record<OfficeAnimal, string> = {
  snail: "어디서 일하든 필요한 것부터 챙기는 편. 퇴근할 때도 책상이 따라와요.",
  meerkat: "답장하기 전 옆자리부터 살피는 편. 팀 분위기가 바뀌면 목이 먼저 반응해요.",
  turtle: "생각을 정리할 조용한 자리가 필요한 편. 껍데기 안에서는 할 말이 술술 나와요.",
  octopus: "누가 손을 빌려 달라고 하면 일단 내미는 편. 정신 차려 보면 여덟 손이 전부 바빠요.",
  gecko: "어딜 가도 빈자리를 잘 찾아요. 회의실 문이 열릴 때쯤 이미 화면까지 연결해 뒀어요.",
  squirrel: "예전 대화와 파일을 잘 챙겨 둬요. 누가 지난번 자료를 찾으면 바로 꺼내 줘요.",
  owl: "내일 필요한 일을 미리 준비해 둬요. 아침에 도착한 메일도 사실 어젯밤에 예약했어요.",
  hamster: "막히면 우선 한 번 더 해 보는 편. 제자리인 것 같아도 발은 계속 움직여요.",
};
const englishHabits: Record<OfficeAnimal, string> = {
  snail: "You bring what you need wherever you work. Even your desk seems to follow you home.",
  meerkat: "You check the desks around you before you reply. Your neck picks up a change of mood before your inbox does.",
  turtle: "You need a quiet spot to think. Once you’re inside your shell, the words come easily.",
  octopus: "A coworker asks for a hand and you lend one. Somehow all eight are busy by lunchtime.",
  hamster: "When something stalls, you give it another go. Your feet keep moving even when the project doesn’t.",
  gecko: "You spot a free room the moment the door opens. By the time everyone arrives, you’ve connected the screen.",
  squirrel: "You hang on to useful threads and files. Ask for last month’s notes and you’ll have them in seconds.",
  owl: "You set things up for tomorrow. That perfectly timed morning email? You scheduled it last night.",
};
const SavedAnswers = ({ profile, locale }: { profile: OfficeProfile; locale: Locale }): ReactElement => (
  <details className="profile-answers"><summary>{officeText(locale, "내가 고른 답 5개")}</summary>
    <ol>{questionsFor(locale).map((q, i) => <li key={q.id}><strong>{q.prompt}</strong><p>{q.options[profile.answers[i]]}</p></li>)}</ol>
  </details>
);
const ManageProfile = ({ remove, locale }: { remove: () => void; locale: Locale }): ReactElement => {
  const [confirm, setConfirm] = useState(false);
  const action = useEvolutionAction(locale);
  if (!confirm) return <button className="text-control" onClick={() => setConfirm(true)}>{officeText(locale, "사원증 삭제")}</button>;
  return <div className="profile-delete"><p>{officeText(locale, "사원증과 설문 응답을 지울까요? 조합 도감은 계속 볼 수 있어요.")}</p>
    <button className="secondary" disabled={action.busy} onClick={() => setConfirm(false)}>{officeText(locale, "취소")}</button>{" "}
    <button disabled={action.busy} onClick={() => void action.run(async () => { await deleteOfficeProfile(); remove(); })}>{officeText(locale, "사원증과 응답 삭제")}</button>
    {action.error && <p role="alert">{action.error}</p>}</div>;
};
export const OfficeProfilePage = ({ journey, locale = "ko" }: { journey: Journey; locale?: Locale }): ReactElement => {
  const resource = useResource(() => localizedResource(fetchOfficeProfile, locale), locale + "-office-profile");
  const [deleted, setDeleted] = useState(false);
  const profile = deleted ? null : resource.data;
  if (resource.error) return <section><h1>{officeText(locale, "내 사원증")}</h1><p role="alert">{resource.error}</p><button onClick={resource.reload}>{officeText(locale, "다시 시도")}</button></section>;
  if (profile === undefined) return <p role="status">{officeText(locale, "사원증을 찾고 있어요…")}</p>;
  return <section className="profile-page">
    <p className="section-kicker">{officeText(locale, "동물회사 · 인사 기록")}</p><h1>{officeText(locale, "내 사원증")}</h1>
    {profile ? <>
      <div className="profile-spread"><OfficeBadge locale={locale} animal={profile.animal} />
        <div className="profile-reading"><h2>{officeText(locale, "나의 업무 습관")}</h2><p>{(locale === "en" ? englishHabits : HABITS)[profile.animal]}</p>
          <Link className="button primary-cta" href={pairingPath(journey, locale)}>{journey.officeInvite ? officeText(locale, "내 사원으로 초대에 답하기") : officeText(locale, "내 사원으로 조합하기")} <span aria-hidden="true">↗</span></Link>
          <a className="hero-shortcut" href={officeBadgeFor(profile.animal, locale)} download>{officeText(locale, "사원증 이미지 저장")}</a>
          <Link className="hero-shortcut" href={journeyPath("/create", journey, locale)}>{officeText(locale, "설문 다시 하기")}</Link>
        </div></div>
      <SavedAnswers locale={locale} profile={profile} />
      <ManageProfile locale={locale} remove={() => setDeleted(true)} />
    </> : <div className="empty-file"><h2>{deleted ? officeText(locale, "사원증을 삭제했어요.") : officeText(locale, "아직 발급한 사원증이 없어요.")}</h2>
      <p>{officeText(locale, "다섯 가지 회사 상황에 답하면 내 동물 사원을 만날 수 있어요.")}</p>
      <Link className="button primary-cta" href={journeyPath("/create", journey, locale)}>{officeText(locale, "내 사원증 발급받기")}</Link></div>}
    <Link className="evolution-text-link" href="/me/classic">{officeText(locale, "예전에 만든 생물 보기")}</Link>
  </section>;
};
