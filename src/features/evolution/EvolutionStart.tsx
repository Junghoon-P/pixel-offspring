"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactElement } from "react";
import { EVOLUTION_PARENTS } from "../../domain/evolution";
import { classicApi } from "../../shared/evolutionApi";
import { EvolutionPicture, useEvolutionAction } from "./EvolutionParts";
import { useEvolutionVisit } from "./useEvolutionVisibility";

export const EvolutionStartButton = ({ label }: { label: string }): ReactElement => {
  const router = useRouter();
  const action = useEvolutionAction();
  const start = (): Promise<void> =>
    action.run(async () => {
      await classicApi.start();
      router.push("/e");
    });
  return (
    <>
      <button className="evolution-main" disabled={action.busy} onClick={() => void start()}>
        {action.busy ? "도감에 담는 중…" : label}
      </button>
      {action.error && <p role="alert">{action.error}</p>}
    </>
  );
};
export const EvolutionStart = (): ReactElement => {
  useEvolutionVisit("home");
  return (
    <section className="evolution-start">
      <p className="evolution-caption">조합 진화 도감</p>
      <h1>고양이와 감자가 만나면?</h1>
      <p>둘을 합쳐 첫 생물을 만나 보세요. 다음 모습은 친구와 함께 고를 수 있어요.</p>
      <div className="evolution-stage evolution-pair">
        <figure>
          <EvolutionPicture src={EVOLUTION_PARENTS.cat.image} name={EVOLUTION_PARENTS.cat.name} size={146} />
          <figcaption>{EVOLUTION_PARENTS.cat.name}</figcaption>
        </figure>
        <span aria-hidden="true">+</span>
        <figure>
          <EvolutionPicture src={EVOLUTION_PARENTS.potato.image} name={EVOLUTION_PARENTS.potato.name} size={146} />
          <figcaption>{EVOLUTION_PARENTS.potato.name}</figcaption>
        </figure>
      </div>
      <EvolutionStartButton label="고양이와 감자 조합하기" />
      <Link className="evolution-text-link" href="/e">
        내 진화 도감 열기
      </Link>
    </section>
  );
};
