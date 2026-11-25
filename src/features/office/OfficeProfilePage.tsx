"use client";
import Link from "next/link";
import { useState, type ReactElement } from "react";
import { OfficeBadge } from "../../components/OfficeBadge";
import { OFFICE_QUESTIONS, type OfficeProfile } from "../../domain/officeSurvey";
import { badgeImage, type OfficeAnimal } from "../../domain/office";
import { fetchOfficeProfile, deleteOfficeProfile } from "../../shared/officeProfileApi";
import { journeyPath, pairingPath, type Journey } from "../../shared/officeJourney";
import { useResource } from "../../shared/useResource";
import { useEvolutionAction } from "../evolution/EvolutionParts";

const HABITS: Record<OfficeAnimal, string> = {
  snail: "어디서 일하든 필요한 것부터 챙기는 편. 퇴근할 때도 책상이 따라와요.",
  meerkat: "답장하기 전 옆자리부터 살피는 편. 팀 분위기가 바뀌면 목이 먼저 반응해요.",
  turtle: "생각을 정리할 조용한 자리가 필요한 편. 껍데기 안에서는 할 말이 술술 나와요.",
  octopus: "누가 손을 빌려 달라고 하면 일단 내미는 편. 정신 차려 보면 여덟 손이 전부 바빠요.",
  hamster: "막히면 우선 한 번 더 해 보는 편. 제자리인 것 같아도 발은 계속 움직여요.",
};
const SavedAnswers = ({ profile }: { profile: OfficeProfile }): ReactElement => (
  <details className="profile-answers"><summary>내가 고른 답 5개</summary>
    <ol>{OFFICE_QUESTIONS.map((q, i) => <li key={q.id}><strong>{q.prompt}</strong><p>{q.options[profile.answers[i]]}</p></li>)}</ol>
  </details>
);
const ManageProfile = ({ remove }: { remove: () => void }): ReactElement => {
  const [confirm, setConfirm] = useState(false);
  const action = useEvolutionAction();
  if (!confirm) return <button className="text-control" onClick={() => setConfirm(true)}>사원증 삭제</button>;
  return <div className="profile-delete"><p>사원증과 설문 응답을 지울까요? 조합 도감은 계속 볼 수 있어요.</p>
    <button className="secondary" disabled={action.busy} onClick={() => setConfirm(false)}>취소</button>{" "}
    <button disabled={action.busy} onClick={() => void action.run(async () => { await deleteOfficeProfile(); remove(); })}>사원증과 응답 삭제</button>
    {action.error && <p role="alert">{action.error}</p>}</div>;
};
export const OfficeProfilePage = ({ journey }: { journey: Journey }): ReactElement => {
  const resource = useResource(fetchOfficeProfile, "office-profile");
  const [deleted, setDeleted] = useState(false);
  const profile = deleted ? null : resource.data;
  if (resource.error) return <section><h1>내 사원증</h1><p role="alert">{resource.error}</p><button onClick={resource.reload}>다시 시도</button></section>;
  if (profile === undefined) return <p role="status">사원증을 찾고 있어요…</p>;
  return <section className="profile-page">
    <p className="section-kicker">동물회사 · 인사 기록</p><h1>내 사원증</h1>
    {profile ? <>
      <div className="profile-spread"><OfficeBadge animal={profile.animal} />
        <div className="profile-reading"><h2>나의 업무 습관</h2><p>{HABITS[profile.animal]}</p>
          <Link className="button primary-cta" href={pairingPath(journey)}>{journey.officeInvite ? "내 사원으로 초대에 답하기" : "내 사원으로 조합하기"} <span aria-hidden="true">↗</span></Link>
          <a className="hero-shortcut" href={badgeImage(profile.animal)} download>사원증 이미지 저장</a>
          <Link className="hero-shortcut" href={journeyPath("/create", journey)}>설문 다시 하기</Link>
        </div></div>
      <SavedAnswers profile={profile} />
      <ManageProfile remove={() => setDeleted(true)} />
    </> : <div className="empty-file"><h2>{deleted ? "사원증을 삭제했어요." : "아직 발급한 사원증이 없어요."}</h2>
      <p>다섯 가지 회사 상황에 답하면 내 동물 사원을 만날 수 있어요.</p>
      <Link className="button primary-cta" href={journeyPath("/create", journey)}>내 사원증 발급받기</Link></div>}
    <Link className="evolution-text-link" href="/me/classic">예전에 만든 생물 보기</Link>
  </section>;
};
