"use client";
import { officeText } from "../features/office/officeText";
import type { Locale } from "../shared/locale";
import { useState, type ReactElement } from "react";
import { officeAnimalsFor } from "../domain/officeLocale";
import { OFFICE_ROSTER, type OfficeAnimal } from "../domain/office";
import { OfficeBadge } from "./OfficeBadge";

export const OfficeRoster = ({ locale = "ko" }: { locale?: Locale } = {}): ReactElement => {
  const [animal, setAnimal] = useState<OfficeAnimal>("snail");
  return (
    <div className="roster">
      <div className="roster-badge" aria-live="polite"><OfficeBadge animal={animal} locale={locale} /></div>
      <div className="roster-tabs" role="group" aria-label={officeText(locale, "사원증 미리보기")}>
        {OFFICE_ROSTER.map((key) => (
          <button key={key} aria-pressed={animal === key} onClick={() => setAnimal(key)}>
            {locale === "en" ? officeAnimalsFor(locale)[key].name : officeAnimalsFor(locale)[key].name.split(" ")[0]}
          </button>
        ))}
      </div>
    </div>
  );
};
