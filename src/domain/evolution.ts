import { z } from "zod";

export const evolutionChoice = z.enum(["frog", "ghost"]);
export const evolutionFeature = z.enum(["root", "frog", "ghost"]);
export const evolutionChannel = z.enum(["direct", "kakao", "instagram"]);
export const evolutionArm = z.enum(["solo", "together"]);
export const evolutionExposure = z.strictObject({ inviteId: z.uuid(), at: z.number().int().nonnegative() });
export interface EvolutionExposure extends z.infer<typeof evolutionExposure> {}
export type EvolutionChoice = z.infer<typeof evolutionChoice>;
export type EvolutionFeature = z.infer<typeof evolutionFeature>;
export type EvolutionChannel = z.infer<typeof evolutionChannel>;
export type EvolutionArm = z.infer<typeof evolutionArm>;

export const evolutionBook = z.strictObject({
  inviteId: z.uuid(),
  inviteExpiresAt: z.number(),
  featured: evolutionFeature,
  branches: z.array(
    z.strictObject({
      choice: evolutionChoice,
      own: z.number().int().nonnegative(),
      together: z.number().int().nonnegative(),
    }),
  ),
});
export const evolutionPreview = z.strictObject({
  arm: evolutionArm,
  owner: z.boolean(),
  choice: evolutionChoice.nullable(),
  expiresAt: z.number(),
});
export interface EvolutionBook extends z.infer<typeof evolutionBook> {}
export interface EvolutionPreview extends z.infer<typeof evolutionPreview> {}

interface EvolutionArt {
  name: string;
  line: string;
  image: string;
}
interface EvolutionBranch extends EvolutionArt {
  action: string;
  partner: string;
}
const ART_DIR = "/creatures/evolution/mouse";
export const EVOLUTION_PARENTS = {
  cat: { name: "상자 썰매 고양이", image: ART_DIR + "/cat.webp" },
  potato: { name: "체크리스트 감자", image: ART_DIR + "/potato.webp" },
};
export const EVOLUTION_SHARE_CARD = ART_DIR + "/evolution-invite.png";
export const EVOLUTION_SHARE_STORY = ART_DIR + "/evolution-story.mp4";
export const FIRST_EVOLUTION: EvolutionArt = {
  name: "계획적 탈주범",
  line: "계획대로 안 할 계획까지 세웠다.",
  image: ART_DIR + "/escape.webp",
};
export const EVOLUTION_BRANCHES: Record<EvolutionChoice, EvolutionBranch> = {
  frog: {
    name: "카페 잠복조",
    action: "개구리와 커피 사러 가기",
    partner: ART_DIR + "/frog.webp",
    line: "안 들키려고 커피 뒤에 숨었다. 꼬리는 아직 줄 서 있다.",
    image: ART_DIR + "/cafe.webp",
  },
  ghost: {
    name: "알리바이 유령",
    action: "유령과 흔적 없이 사라지기",
    partner: ART_DIR + "/ghost.webp",
    line: "일정표만 자리에 남겼다. 누가 물어보면 아직 회의 중이다.",
    image: ART_DIR + "/alibi.webp",
  },
};
export const evolutionArt = (key: EvolutionFeature): EvolutionArt =>
  key === "root" ? FIRST_EVOLUTION : EVOLUTION_BRANCHES[key];
export const isFirstEvolution = (first: string, second?: string): boolean =>
  (first === "cat" && second === "potato") || (first === "potato" && second === "cat");
