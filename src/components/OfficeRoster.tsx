"use client";
import { useState, type ReactElement } from "react";
import { OFFICE_ANIMALS, OFFICE_ROSTER, type OfficeAnimal } from "../domain/office";
import { OfficeBadge } from "./OfficeBadge";

export const OfficeRoster = (): ReactElement => {
  const [animal, setAnimal] = useState<OfficeAnimal>("snail");
  return (
    <div className="roster">
      <div className="roster-badge" aria-live="polite"><OfficeBadge animal={animal} /></div>
      <div className="roster-tabs" role="group" aria-label="사원증 미리보기">
        {OFFICE_ROSTER.map((key) => (
          <button key={key} aria-pressed={animal === key} onClick={() => setAnimal(key)}>
            {OFFICE_ANIMALS[key].name.split(" ")[0]}
          </button>
        ))}
      </div>
    </div>
  );
};
