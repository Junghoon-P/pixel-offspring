import type { ReactElement } from "react";
import type { Metadata } from "next";
import { OFFICE_CARD, OFFICE_INVITE, parseOfficeCard } from "../../domain/office";
import { OfficeCodex } from "../../features/evolution/EvolutionCodex";

export const metadata: Metadata = {
  title: "회사원 도감 · 우리 무슨 조합?",
  openGraph: { title: OFFICE_INVITE, images: [OFFICE_CARD] },
};
const Page = async ({ searchParams }: { searchParams: Promise<{ card?: string | string[] }> }): Promise<ReactElement> =>
  <OfficeCodex card={parseOfficeCard((await searchParams).card)} />;
export default Page;
