"use client";
import { officeText } from "../office/officeText";
import { type Locale, localePath } from "../../shared/locale";
import Link from "next/link";
import { useRef, useState, type ReactElement } from "react";
import { officeAnimalsFor, officeRecipesFor } from "../../domain/officeLocale";
import type { OfficeAnimal, OfficeChoice } from "../../domain/office";
import { officeApi } from "../../shared/evolutionApi";
import { Portrait, useEvolutionAction } from "./EvolutionParts";
import { officeCollection } from "./collections";
import { EvolutionShare } from "./EvolutionShare";
import { OfficePairPicker } from "./OfficePairPicker";
import { useEvolutionVisit } from "./useEvolutionVisibility";

interface StartProps {
  locale?: Locale;
  initialPair?: OfficeChoice;
  initialAnimal?: OfficeAnimal;
}
const OfficeStartScreen = ({ locale = "ko", initialPair, initialAnimal }: StartProps): ReactElement => {
  useEvolutionVisit("home", undefined, "office");
  const [result, setResult] = useState<{ choice: OfficeChoice; inviteId: string; expiresAt: number }>();
  useEvolutionVisit("book", result?.inviteId, "office");
  const recipes = officeRecipesFor(locale);
  const action = useEvolutionAction(locale);
  const resultHeading = useRef<HTMLHeadingElement>(null);
  const choose = (choice: OfficeChoice): void => {
    void action.run(async () => {
      const book = await officeApi.start(choice);
      setResult({ choice, inviteId: book.inviteId, expiresAt: book.inviteExpiresAt });
      requestAnimationFrame(() => resultHeading.current?.focus());
    });
  };
  return (
    <section className="evolution-start office-start">
      {result ? (
        <>
          <h1 tabIndex={-1} ref={resultHeading}>{officeText(locale, "우리 팀 조합 결과")}</h1>
          <Portrait locale={locale} art={recipes[result.choice]} caption={recipes[result.choice].parents.map((key) => officeAnimalsFor(locale)[key].name).join(" × ")} />
          {result.expiresAt > Date.now() ? (
            <EvolutionShare collection={officeCollection(locale)} inviteId={result.inviteId} cardChoice={result.choice} compact />
          ) : <Link className="button evolution-main" href={localePath("/office", locale) + "?card=" + result.choice + "#invite"}>{officeText(locale, "초대 링크 새로 만들기")}</Link>}
          <button className="office-again" onClick={() => setResult(undefined)}>{officeText(locale, "다른 두 사원 조합하기")}</button>
        </>
      ) : (
        <>
          <p className="section-kicker">{officeText(locale, "동물회사 · 조합실")}</p>
          <h1>{officeText(locale, "우리 팀은 무슨 조합?")}</h1>
          <p>{officeText(locale, "두 사원의 일하는 버릇을 섞어 동료에게 보낼 짤을 만들어요.")}</p>
          <OfficePairPicker locale={locale} initialPair={initialPair} initialAnimal={initialAnimal} busy={action.busy} choose={choose} />
        </>
      )}
      {action.error && <p role="alert">{action.error}</p>}
      <Link className="evolution-text-link" href={localePath("/office", locale)}>{officeText(locale, "내 회사원 도감 열기")}</Link>
    </section>
  );
};


export const OfficeStart = (props: StartProps = {}): ReactElement =>
  <OfficeStartScreen key={props.initialPair ?? props.initialAnimal ?? "default"} {...props} />;
