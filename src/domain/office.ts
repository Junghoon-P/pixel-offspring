import { z } from "zod";
import officeCopy from "./officeCopy.json" with { type: "json" };
import { evolutionBook, evolutionPreview } from "./evolution";

export const officeChoice = z.enum(["commute", "booth", "lookout", "deskpool", "switchboard", "mutecrew", "treadmill", "clockwatch", "lunchbreak", "ratrace",
  "glassdesk", "mailcart", "nightdesk", "windowwatch", "ccscout", "dawnwatch", "glassbooth", "shellarchive", "nightbooth", "suctiondesk", "ccreply", "nightshift", "wallwheel", "mailwheel", "clockwheel", "stickynote", "nightglass", "scheduledmail"]);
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
  gecko: { ...officeCopy.gecko, image: ART + "/gecko.webp" },
  squirrel: { ...officeCopy.squirrel, image: ART + "/squirrel.webp" },
  owl: { ...officeCopy.owl, image: ART + "/owl.webp" },
};
export type OfficeAnimal = keyof typeof OFFICE_ANIMALS;
export const badgeImage = (animal: OfficeAnimal): string => ART + "/" + animal + "-badge.png";
export const OFFICE_ROSTER = ["snail", "meerkat", "turtle", "octopus", "hamster", "gecko", "squirrel", "owl"] as const satisfies readonly OfficeAnimal[];
export const officeAnimal = z.enum(OFFICE_ROSTER);
export interface OfficeRecipe {
  parents: readonly [OfficeAnimal, OfficeAnimal];
  name: string;
  line: string;
  image: string;
  hint: string;
  description: string;
  card: string;
  preview: string;
}
const recipe = (key: OfficeChoice, parents: OfficeRecipe["parents"]): OfficeRecipe => ({
  ...officeCopy[key], parents, image: ART + "/" + key + ".webp", card: ART + "/" + key + "-card.png",
  preview: ART + "/" + key + "-preview.png",
});
export const OFFICE_RECIPES: Record<OfficeChoice, OfficeRecipe> = {
  commute: recipe("commute", ["snail", "meerkat"]),
  booth: recipe("booth", ["snail", "turtle"]),
  lookout: recipe("lookout", ["meerkat", "turtle"]),
  deskpool: recipe("deskpool", ["snail", "octopus"]),
  switchboard: recipe("switchboard", ["meerkat", "octopus"]),
  mutecrew: recipe("mutecrew", ["turtle", "octopus"]),
  treadmill: recipe("treadmill", ["snail", "hamster"]),
  clockwatch: recipe("clockwatch", ["meerkat", "hamster"]),
  lunchbreak: recipe("lunchbreak", ["turtle", "hamster"]),
  ratrace: recipe("ratrace", ["octopus", "hamster"]),
  glassdesk: recipe("glassdesk", ["snail", "gecko"]),
  mailcart: recipe("mailcart", ["snail", "squirrel"]),
  nightdesk: recipe("nightdesk", ["snail", "owl"]),
  windowwatch: recipe("windowwatch", ["meerkat", "gecko"]),
  ccscout: recipe("ccscout", ["meerkat", "squirrel"]),
  dawnwatch: recipe("dawnwatch", ["meerkat", "owl"]),
  glassbooth: recipe("glassbooth", ["turtle", "gecko"]),
  shellarchive: recipe("shellarchive", ["turtle", "squirrel"]),
  nightbooth: recipe("nightbooth", ["turtle", "owl"]),
  suctiondesk: recipe("suctiondesk", ["octopus", "gecko"]),
  ccreply: recipe("ccreply", ["octopus", "squirrel"]),
  nightshift: recipe("nightshift", ["octopus", "owl"]),
  wallwheel: recipe("wallwheel", ["hamster", "gecko"]),
  mailwheel: recipe("mailwheel", ["hamster", "squirrel"]),
  clockwheel: recipe("clockwheel", ["hamster", "owl"]),
  stickynote: recipe("stickynote", ["gecko", "squirrel"]),
  nightglass: recipe("nightglass", ["gecko", "owl"]),
  scheduledmail: recipe("scheduledmail", ["squirrel", "owl"]),
};
export const parseOfficeCard = (value: unknown): OfficeChoice | undefined => officeChoice.safeParse(value).data;
