import type { Metadata } from "next";
import { EVOLUTION_SHARE_CARD } from "../../../../domain/evolution";
import { EvolutionStart } from "../../../../features/evolution/EvolutionStart";

export const metadata: Metadata = {
  title: "고양이와 감자가 만나면?",
  openGraph: { title: "고양이와 감자가 만나면?", images: [EVOLUTION_SHARE_CARD] },
};
export default EvolutionStart;
