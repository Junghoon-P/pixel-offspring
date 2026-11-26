"use client";
import { questionsFor } from "./officeQuestions";
import { officeText } from "./officeText";
import type { Locale } from "../../shared/locale";
import { useEffect, useRef, useState, type ReactElement } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { z } from "zod";
import { OFFICE_QUESTIONS } from "../../domain/officeSurvey";
import { readSessionValue, removeSessionValue, writeSessionValue } from "../../shared/sessionStorage";
import { journeyPath, pairingPath, type Journey } from "../../shared/officeJourney";
import { OFFICE_DRAFT_KEY, saveOfficeProfile } from "../../shared/officeProfileApi";
import { useEvolutionAction } from "../evolution/EvolutionParts";

const draftSchema = z.strictObject({
  step: z.number().int().min(0).max(OFFICE_QUESTIONS.length - 1),
  answers: z.array(z.number().int().min(0).max(4)).max(OFFICE_QUESTIONS.length),
});
interface Draft extends z.infer<typeof draftSchema> {}
const emptyDraft = (): Draft => ({ step: 0, answers: [] });
const loadDraft = (): Draft => {
  try {
    const saved = draftSchema.safeParse(JSON.parse(readSessionValue(OFFICE_DRAFT_KEY) ?? "null"));
    if (saved.success) return { ...saved.data, step: Math.min(saved.data.step, saved.data.answers.length) };
  } catch { /* 손상된 초안은 새 응답으로 대체한다. */ }
  return emptyDraft();
};
const SurveyQuestion = ({ draft, busy, select, locale }: {
  locale: Locale;
  draft: Draft; busy: boolean; select: (value: number) => void;
}): ReactElement => {
  const question = questionsFor(locale)[draft.step];
  const heading = useRef<HTMLLegendElement>(null);
  const previous = useRef(draft.step);
  useEffect(() => {
    if (previous.current !== draft.step) heading.current?.focus();
    previous.current = draft.step;
  }, [draft.step]);
  return (
    <fieldset className="survey-question" disabled={busy}>
      <legend ref={heading} tabIndex={-1}>{question.prompt}</legend>
      {question.options.map((answer, index) => (
        <label className="choice" key={question.id + index}>
          <input type="radio" name={question.id} checked={draft.answers[draft.step] === index} onChange={() => select(index)} />
          <span>{answer}</span>
        </label>
      ))}
    </fieldset>
  );
};
export const OfficeQuiz = ({ journey, locale = "ko" }: { journey: Journey; locale?: Locale }): ReactElement => {
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const router = useRouter();
  const action = useEvolutionAction(locale);
  useEffect(() => { setDraft(loadDraft()); }, []);
  const update = (value: Draft): void => { writeSessionValue(OFFICE_DRAFT_KEY, JSON.stringify(value)); setDraft(value); };
  const last = draft.step === OFFICE_QUESTIONS.length - 1;
  const select = (value: number): void => {
    const answers = [...draft.answers.slice(0, draft.step), value, ...draft.answers.slice(draft.step + 1)];
    update({ ...draft, answers });
  };
  const advance = (): void => {
    if (!last) return update({ ...draft, step: draft.step + 1 });
    void action.run(async () => {
      await saveOfficeProfile(draft.answers);
      removeSessionValue(OFFICE_DRAFT_KEY);
      router.push(journeyPath("/me", journey, locale));
    });
  };
  return (
    <section className="survey-page">
      <p className="section-kicker">{officeText(locale, "동물회사 · 사원증 발급")}</p>
      <h1>{officeText(locale, "나의 회사 생활")}</h1>
      <p>{officeText(locale, "회사에서 내가 할 법한 행동을 하나씩 골라 주세요.")}</p>
      <div className="survey-sheet">
        <div className="survey-progress"><span>{officeText(locale, "상황")} {String(draft.step + 1).padStart(2, "0")} / {String(OFFICE_QUESTIONS.length).padStart(2, "0")}</span>
          <progress aria-label={officeText(locale, "설문 진행률")} value={draft.step + 1} max={OFFICE_QUESTIONS.length} /></div>
        <SurveyQuestion locale={locale} draft={draft} select={select} busy={action.busy} />
        {action.error && <p role="alert" className="error">{action.error}</p>}
        <div className="survey-actions">
          {draft.step ? <button className="secondary" disabled={action.busy} onClick={() => update({ ...draft, step: draft.step - 1 })}>{officeText(locale, "이전")}</button>
            : <Link href={journey.officeInvite ? pairingPath(journey, locale) : journeyPath("/", journey, locale)}>{officeText(locale, "돌아가기")}</Link>}
          <button className="primary-cta" onClick={advance} disabled={action.busy || draft.answers[draft.step] === undefined}>
            {action.busy ? officeText(locale, "발급 중…") : last ? officeText(locale, "사원증 발급하기") : officeText(locale, "다음 상황")}</button>
        </div>
      </div>
      <p className="muted">{officeText(locale, "응답은 내 사원증에만 저장돼요. 조합 초대에는 보낸 짤이 표시돼요.")}</p>
    </section>
  );
};
