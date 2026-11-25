"use client";
import { useState, type ReactElement } from "react";
import { OFFICE_ANIMALS, OFFICE_ROSTER, OFFICE_RECIPES, officeChoice, type OfficeAnimal, type OfficeChoice } from "../../domain/office";
import { EvolutionPicture } from "./EvolutionParts";

import { fetchOfficeProfile } from "../../shared/officeProfileApi";
import { useResource } from "../../shared/useResource";
interface Props {
  busy: boolean;
  choose: (choice: OfficeChoice) => void;
}
export const OfficePairPicker = ({ busy, choose }: Props): ReactElement => {
  const profile = useResource(fetchOfficeProfile, "picker-profile");
  const [selection, setPicked] = useState<OfficeAnimal[]>();
  const picked = selection ?? [profile.data?.animal ?? "snail"];
  const choice = officeChoice.options.find((key) => OFFICE_RECIPES[key].parents.every((animal) => picked.includes(animal)));
  const toggle = (animal: OfficeAnimal): void => setPicked(picked.includes(animal) ? picked.filter((item) => item !== animal) : [...picked, animal]);
  return (
    <fieldset className="office-picker" aria-busy={profile.loading || busy} disabled={profile.loading || busy}>
      <legend>우리 팀을 닮은 사원 둘을 골라 주세요</legend>
      {profile.loading && <p role="status">내 사원증을 확인하고 있어요…</p>}
      {profile.error && <p role="status">사원증을 불러오지 못했어요. 조합할 사원을 직접 골라 주세요.</p>}
      <div className="office-lineup">
        {OFFICE_ROSTER.map((key) => {
          const animal = OFFICE_ANIMALS[key];
          const checked = picked.includes(key);
          return (
            <label key={key}>
              <input type="checkbox" checked={checked} disabled={!checked && picked.length === 2} onChange={() => toggle(key)} />
              <EvolutionPicture src={animal.image} name="" size={104} />
              <strong>{animal.name}</strong>
              {profile.data?.animal === key && <small className="my-animal">내 사원</small>}
              <span>{animal.line}</span>
            </label>
          );
        })}
      </div>
      <button className="evolution-main" disabled={!choice || busy} onClick={() => choice && choose(choice)}>
        {busy ? "조합을 담는 중…" : choice ? "두 사원 조합하기" : `두 사원 조합하기 (${picked.length}/2)`}
      </button>
    </fieldset>
  );
};
