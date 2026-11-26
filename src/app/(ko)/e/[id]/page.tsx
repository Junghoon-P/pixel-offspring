import type { Metadata } from "next";
import type { ReactElement } from "react";
import { notFound } from "next/navigation";
import { idSchema } from "../../../../shared/contracts";
import { EvolutionInvite } from "../../../../features/evolution/EvolutionInvite";
import { EVOLUTION_SHARE_CARD } from "../../../../domain/evolution";

const title = "계획적 탈주범 · 너라면 어디로 튈래?";
const description = "커피 사러 가기, 흔적 없이 사라지기. 어디로 갈지 고르면 다음 모습이 열려요.";
export const metadata: Metadata = {
  title,
  description,
  openGraph: {
    title,
    description,
    images: [{ url: EVOLUTION_SHARE_CARD, width: 1200, height: 630, alt: title }],
  },
  twitter: { card: "summary_large_image", title, description, images: [EVOLUTION_SHARE_CARD] },
};
const Page = async ({ params }: { params: Promise<{ id: string }> }): Promise<ReactElement> => {
  const result = idSchema.safeParse((await params).id);
  if (!result.success) notFound();
  return <EvolutionInvite key={result.data} id={result.data} />;
};
export default Page;
