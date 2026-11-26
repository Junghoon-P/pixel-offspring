import type { Metadata } from "next";
import { EVOLUTION_SHARE_CARD } from "../../../domain/evolution";
import { EvolutionCodex } from "../../../features/evolution/EvolutionCodex";
export const metadata: Metadata = {
  title: "내 진화 도감 · 우리 무슨 조합?",
  openGraph: {
    title: "조합 진화 도감",
    description: "고양이와 감자를 합치고, 친구와 다음 진화를 발견해 보세요.",
    images: [EVOLUTION_SHARE_CARD],
  },
};
export default EvolutionCodex;
