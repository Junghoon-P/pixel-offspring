import type { ReactElement } from "react";
import { OFFICE_ANIMALS, type OfficeAnimal } from "../domain/office";
import { EvolutionPicture } from "../features/evolution/EvolutionParts";

export const OfficeBadge = ({ animal }: { animal: OfficeAnimal }): ReactElement => {
  const art = OFFICE_ANIMALS[animal];
  return (
    <figure className="office-badge">
      <div className="badge-top"><span>동물회사 사원증</span><i aria-hidden="true" /></div>
      <div className="badge-photo"><EvolutionPicture src={art.image} name={art.description} size={215} /></div>
      <figcaption><strong>{art.name}</strong><p>{art.line}</p></figcaption>
    </figure>
  );
};
