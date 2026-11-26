import { officeText } from "../features/office/officeText";
import type { Locale } from "../shared/locale";
import type { ReactElement } from "react";
import { officeAnimalsFor } from "../domain/officeLocale";
import type { OfficeAnimal } from "../domain/office";
import { EvolutionPicture } from "../features/evolution/EvolutionParts";

export const OfficeBadge = ({ animal, locale = "ko" }: { animal: OfficeAnimal; locale?: Locale }): ReactElement => {
  const art = officeAnimalsFor(locale)[animal];
  return (
    <figure className="office-badge">
      <div className="badge-top"><span>{officeText(locale, "동물회사 사원증")}</span><i aria-hidden="true" /></div>
      <div className="badge-photo"><EvolutionPicture src={art.image} name={art.description} size={215} /></div>
      <figcaption><strong>{art.name}</strong><p>{art.line}</p></figcaption>
    </figure>
  );
};
