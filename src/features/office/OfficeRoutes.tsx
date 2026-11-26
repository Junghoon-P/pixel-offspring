import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactElement } from "react";
import { Home } from "../../components/Home";
import { OfficeCodex } from "../evolution/EvolutionCodex";
import { OfficeInvite } from "../evolution/EvolutionInvite";
import { OfficeStart } from "../evolution/OfficeStart";
import { OfficeProfilePage } from "./OfficeProfilePage";
import { OfficeQuiz } from "./OfficeQuiz";
import { QuizPage } from "../QuizPage";
import { officeAnimal, parseOfficeCard } from "../../domain/office";
import { OFFICE_INVITE, officeAssetFor, officeRecipesFor } from "../../domain/officeLocale";
import { idSchema } from "../../shared/contracts";
import { parseJourney, type JourneyQuery } from "../../shared/officeJourney";
import { officeMetadata } from "../../shared/officeSeo";
import type { Locale } from "../../shared/locale";

export type Surface = "home" | "create" | "me" | "mix" | "book";
const paths = { home: "/", create: "/create", me: "/me", mix: "/office/mix", book: "/office" };
const labels = {
  home: ["동물회사 사원증 · 직장인 동물 유형 테스트", "Which office animal are you? Workplace personality quiz"],
  create: ["사원증 발급", "Get your badge"],
  me: ["내 사원증", "My badge"],
  mix: ["회사원 조합실", "Mix two office animals"],
  book: ["회사원 도감", "My collection"],
};
const summaries = {
  home: ["다섯 가지 회사 상황에 답해 8종 중 내 동물 사원을 만나고, 동료와 28가지 회사원 짤을 만들어 보세요.",
    "Answer five workplace questions, meet your office animal and mix a pair to discover 28 coworker memes."],
  create: ["회의·점심·퇴근 상황에서 내가 할 행동을 골라 동물 사원증을 발급하세요.", "Choose how you handle meetings, lunch and last-minute calls to get your animal badge."],
  me: ["내 동물 사원증과 내가 고른 답을 확인하세요.", "See your animal badge and the answers you chose."],
  mix: ["동물 사원 8종 중 둘을 골라 직장인 밈을 만들고 동료에게 답장을 받아 보세요.", "Pair any two of eight office animals to make a workplace meme and invite a coworker to reply."],
  book: ["동료와 발견한 회사원 짤을 모아보세요.", "Revisit the workplace memes you have discovered with coworkers."],
};
export const surfaceMetadata = (surface: Surface, locale: Locale, query: JourneyQuery): Metadata => {
  if (locale === "ko" && surface === "create" && idSchema.safeParse(query.invite).success)
    return { title: "기존 생물 설문 · 우리 무슨 조합?", openGraph: { title: "기존 생물 설문", images: ["/og-combination.png"] } };
  const i = locale === "en" ? 1 : 0;
  return officeMetadata({ title: labels[surface][i], description: summaries[surface][i], locale, path: paths[surface],
    publicPage: (surface === "home" || surface === "mix") && !parseJourney(query).officeInvite,
    image: officeAssetFor(surface === "mix" || surface === "book" ? "office-invite.png" : "office-survey.png", locale) });
};
export const OfficeRoute = ({ surface, locale, query }: { surface: Surface; locale: Locale; query: JourneyQuery }): ReactElement => {
  const journey = parseJourney(query);
  switch (surface) {
    case "home": return <Home journey={journey} locale={locale} />;
    case "create": return locale === "ko" && idSchema.safeParse(query.invite).success ? <QuizPage /> : <OfficeQuiz journey={journey} locale={locale} />;
    case "me": return <OfficeProfilePage journey={journey} locale={locale} />;
    case "mix": return <OfficeStart locale={locale} initialPair={parseOfficeCard(query.pair)} initialAnimal={officeAnimal.safeParse(query.animal).data} />;
    case "book": return <OfficeCodex card={parseOfficeCard(query.card)} locale={locale} />;
  }
};
export interface RouteProps { searchParams: Promise<JourneyQuery> }
export interface InviteProps extends RouteProps { params: Promise<{ id: string }> }
export const inviteMetadata = (locale: Locale, query: JourneyQuery): Metadata => {
  const card = parseOfficeCard(query.card);
  const art = card && officeRecipesFor(locale)[card];
  const question = locale === "en" ? "Which pair is your team?" : OFFICE_INVITE;
  const title = art ? art.name + " · " + question : question;
  const description = art?.line ?? summaries.mix[locale === "en" ? 1 : 0];
  return officeMetadata({ title, description, locale, path: "/office", image: art?.preview ?? officeAssetFor("office-invite.png", locale), alt: art?.description });
};
export const officeInvitePage = async (locale: Locale, { params, searchParams }: InviteProps): Promise<ReactElement> => {
  const [p, query] = await Promise.all([params, searchParams]);
  const id = idSchema.safeParse(p.id);
  if (!id.success) notFound();
  return <OfficeInvite key={id.data} id={id.data} card={parseOfficeCard(query.card)} from={parseJourney(query).from} locale={locale} />;
};
