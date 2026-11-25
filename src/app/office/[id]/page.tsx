import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactElement } from "react";
import { OFFICE_CARD, OFFICE_INVITE, OFFICE_RECIPES, parseOfficeCard } from "../../../domain/office";
import { OfficeInvite } from "../../../features/evolution/EvolutionInvite";
import { idSchema } from "../../../shared/contracts";

interface InvitePageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ card?: string | string[] }>;
}
export const generateMetadata = async ({ searchParams }: InvitePageProps): Promise<Metadata> => {
  const card = parseOfficeCard((await searchParams).card);
  const art = card && OFFICE_RECIPES[card];
  const title = art ? art.name + " · 우리 팀에서 둘을 합치면?" : OFFICE_INVITE;
  const description = art?.line ?? "다섯 동물 사원 중 우리 팀을 닮은 둘을 고르면 새로운 회사원이 나타나요.";
  const image = art?.preview ?? OFFICE_CARD;
  return {
    title, description,
    openGraph: { title, description, images: [{ url: image, width: 1200, height: 630, alt: art?.description ?? "책상째 이동하는 달팽이 사원" }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
};
const Page = async ({ params, searchParams }: InvitePageProps): Promise<ReactElement> => {
  const [route, query] = await Promise.all([params, searchParams]);
  const id = idSchema.safeParse(route.id);
  if (!id.success) notFound();
  return <OfficeInvite key={id.data} id={id.data} card={parseOfficeCard(query.card)} />;
};
export default Page;
