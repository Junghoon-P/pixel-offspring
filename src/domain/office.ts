import { z } from "zod";
import officeCopy from "./officeCopy.json";
import { evolutionBook, evolutionPreview } from "./evolution";

export const officeChoice = z.enum(["commute", "booth", "lookout", "deskpool", "switchboard", "mutecrew", "treadmill", "clockwatch", "lunchbreak", "ratrace"]);
export const officeFeature = z.enum(["root", ...officeChoice.options]);
export const officeBook = evolutionBook.extend({
  featured: officeFeature,
  branches: z.array(evolutionBook.shape.branches.element.extend({ choice: officeChoice })),
});
export const officePreview = evolutionPreview.extend({ choice: officeChoice.nullable() });
export type OfficeChoice = z.infer<typeof officeChoice>;
export type OfficeFeature = z.infer<typeof officeFeature>;
export interface OfficeBook extends z.infer<typeof officeBook> {}
export interface OfficePreview extends z.infer<typeof officePreview> {}

const ART = "/creatures/evolution/office";
export const OFFICE_CARD = ART + "/office-invite.png";
export const OFFICE_SURVEY_CARD = ART + "/office-survey.png";
export const OFFICE_STORY = ART + "/office-story.mp4";
export const OFFICE_QUESTION = "혹시 지금 자리세요?";
export const OFFICE_INVITE = "우리 팀에서 둘을 합치면?";
export const OFFICE_ANIMALS = {
  snail: { ...officeCopy.snail, image: ART + "/snail.webp", card: OFFICE_CARD },
  meerkat: { ...officeCopy.meerkat, image: ART + "/meerkat.webp" },
  turtle: { ...officeCopy.turtle, image: ART + "/turtle.webp" },
  octopus: { ...officeCopy.octopus, image: ART + "/octopus.webp" },
  hamster: { ...officeCopy.hamster, image: ART + "/hamster.webp" },
};
export type OfficeAnimal = keyof typeof OFFICE_ANIMALS;
export const badgeImage = (animal: OfficeAnimal): string => ART + "/" + animal + "-badge.png";
export const OFFICE_ROSTER: readonly OfficeAnimal[] = ["snail", "meerkat", "turtle", "octopus", "hamster"];
interface OfficeRecipe {
  parents: readonly [OfficeAnimal, OfficeAnimal];
  name: string;
  line: string;
  image: string;
  hint: string;
  description: string;
  card: string;
  preview: string;
}
const recipe = (key: OfficeChoice, parents: OfficeRecipe["parents"], hint: string): OfficeRecipe => ({
  ...officeCopy[key], parents, hint, image: ART + "/" + key + ".webp", card: ART + "/" + key + "-card.png",
  preview: ART + "/" + key + "-preview.png",
});
export const OFFICE_RECIPES: Record<OfficeChoice, OfficeRecipe> = {
  commute: recipe("commute", ["snail", "meerkat"], "몸은 나갔는데 고개가 자꾸 돌아가요."),
  booth: recipe("booth", ["snail", "turtle"], "회의실이 복도를 기어가요."),
  lookout: recipe("lookout", ["meerkat", "turtle"], "몸은 숨었는데 옆 팀 퇴근 소식은 제일 빨라요."),
  deskpool: recipe("deskpool", ["snail", "octopus"], "문구함이 먼저 자리를 뜨기도 해요."),
  switchboard: recipe("switchboard", ["meerkat", "octopus"], "참석 인원보다 찬성표가 많아요."),
  mutecrew: recipe("mutecrew", ["turtle", "octopus"], "발표가 시작되자 모두 조용해졌어요."),
  treadmill: recipe("treadmill", ["snail", "hamster"], "숨이 찰수록 배터리가 차요."),
  clockwatch: recipe("clockwatch", ["meerkat", "hamster"], "퇴근이 늦어지면 시계를 직접 돌려요."),
  lunchbreak: recipe("lunchbreak", ["turtle", "hamster"], "메뉴를 정할 때쯤 식판이 도착해요."),
  ratrace: recipe("ratrace", ["octopus", "hamster"], "결재가 한 바퀴 돌아 제자리로 와요."),
};
export const parseOfficeCard = (value: unknown): OfficeChoice | undefined => officeChoice.safeParse(value).data;
