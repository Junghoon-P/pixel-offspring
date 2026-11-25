"use client";
import Link from "next/link";
import { useRef, useState, type ReactElement } from "react";
import { OFFICE_ANIMALS, OFFICE_RECIPES, type OfficeChoice } from "../../domain/office";
import { officeApi } from "../../shared/evolutionApi";
import { Portrait, useEvolutionAction } from "./EvolutionParts";
import { OFFICE } from "./collections";
import { EvolutionShare } from "./EvolutionShare";
import { OfficePairPicker } from "./OfficePairPicker";
import { useEvolutionVisit } from "./useEvolutionVisibility";

export const OfficeStart = (): ReactElement => {
  useEvolutionVisit("home", undefined, "office");
  const [result, setResult] = useState<{ choice: OfficeChoice; inviteId: string; expiresAt: number }>();
  useEvolutionVisit("book", result?.inviteId, "office");
  const action = useEvolutionAction();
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
          <h1 tabIndex={-1} ref={resultHeading}>우리 팀 조합 결과</h1>
          <Portrait art={OFFICE_RECIPES[result.choice]} caption={OFFICE_RECIPES[result.choice].parents.map((key) => OFFICE_ANIMALS[key].name).join(" × ")} />
          {result.expiresAt > Date.now() ? (
            <EvolutionShare collection={OFFICE} inviteId={result.inviteId} cardChoice={result.choice} compact />
          ) : <Link className="button evolution-main" href={"/office?card=" + result.choice + "#invite"}>초대 링크 새로 만들기</Link>}
          <button className="office-again" onClick={() => setResult(undefined)}>다른 두 사원 조합하기</button>
        </>
      ) : (
        <>
          <p className="section-kicker">동물회사 · 조합실</p>
          <h1>우리 팀은 무슨 조합?</h1>
          <p>두 사원의 일하는 버릇을 섞어 동료에게 보낼 짤을 만들어요.</p>
          <OfficePairPicker busy={action.busy} choose={choose} />
        </>
      )}
      {action.error && <p role="alert">{action.error}</p>}
      <Link className="evolution-text-link" href="/office">내 회사원 도감 열기</Link>
    </section>
  );
};
