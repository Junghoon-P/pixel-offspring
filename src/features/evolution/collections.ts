import { type Locale, localePath } from "../../shared/locale";
import { OFFICE_INVITE, officeAnimalsFor, officeRecipesFor, officeAssetFor } from "../../domain/officeLocale";
import { EVOLUTION_BRANCHES, EVOLUTION_SHARE_CARD, EVOLUTION_SHARE_STORY, FIRST_EVOLUTION, evolutionChoice,
  type EvolutionArm, type EvolutionChoice } from "../../domain/evolution";
import { officeChoice, type OfficeChoice } from "../../domain/office";
import { classicApi, officeApi, type CollectionApi } from "../../shared/evolutionApi";
import type { EvolutionSeries } from "../../shared/evolutionVisits";

export interface PortraitArt {
  description?: string;
  card?: string;
  name: string;
  line: string;
  image: string;
}
export interface Book<C extends string> {
  inviteId: string;
  inviteExpiresAt: number;
  featured: C | "root";
  branches: { choice: C; own: number; together: number }[];
}
export interface Preview<C extends string> {
  arm: EvolutionArm;
  owner: boolean;
  choice: C | null;
}
export interface Collection<C extends string> {
  series: EvolutionSeries;
  locale: Locale;
  path: string;
  startPath: string;
  title: string;
  choices: readonly C[];
  root: PortraitArt;
  recipes: Record<C, PortraitArt>;
  hint: (choice: C) => string;
  share: { title: string; message: string; question: string; instruction: string; card: string; story: string };
  api: CollectionApi<C, Book<C>, Preview<C>>;
}
export const CLASSIC: Collection<EvolutionChoice> = {
  series: "evolution", locale: "ko", path: "/e", startPath: "/e/start", title: "내 진화 도감",
  choices: evolutionChoice.options, root: FIRST_EVOLUTION, recipes: EVOLUTION_BRANCHES,
  hint: (choice) => choice === "frog" ? "커피 냄새가 나는 갈래예요." : "일정표만 남긴 갈래예요.",
  share: {
    title: FIRST_EVOLUTION.name, message: "계획표까지 짜고 딴길로 새는 거, 딱 우리잖아. 너라면 어디로 튈래?",
    question: "친구라면 어디로 튈까?", instruction: "친구가 이 링크에서 고양이와 감자의 다음 모습을 고를 수 있어요.",
    card: EVOLUTION_SHARE_CARD, story: EVOLUTION_SHARE_STORY,
  },
  api: classicApi,
};
const OFFICE_COPY = {
  ko: {
    title: "회사원 도감",
    share: {
      title: OFFICE_INVITE, message: "혹시 지금 자리세요? 넵. 자리째 이동 중입니다. 우리 팀을 닮은 동물 둘을 골라줘.",
      question: "우리 팀은 무슨 조합일까?", instruction: "친구에게 보내면 그 친구도 사원 둘을 골라 조합할 수 있어요.",
    },
  },
  en: {
    title: "My collection",
    share: {
      title: "What's our office pairing?", message: "Which two office animals remind you of our team?",
      question: "What would your coworker pick?", instruction: "Send this invite so they can choose two animals.",
    },
  },
};
const buildOfficeCollection = (locale: Locale): Collection<OfficeChoice> => {
  const recipes = officeRecipesFor(locale);
  const copy = OFFICE_COPY[locale];
  return {
    series: "office", locale, title: copy.title, api: officeApi,
    path: localePath("/office", locale), startPath: localePath("/office/mix", locale),
    choices: officeChoice.options, root: officeAnimalsFor(locale).snail, recipes,
    hint: (choice) => recipes[choice].hint,
    share: { ...copy.share, card: officeAssetFor("office-invite.png", locale), story: officeAssetFor("office-story.mp4", locale) },
  };
};
const OFFICE_COLLECTIONS = { ko: buildOfficeCollection("ko"), en: buildOfficeCollection("en") };
export const officeCollection = (locale: Locale): Collection<OfficeChoice> => OFFICE_COLLECTIONS[locale];
