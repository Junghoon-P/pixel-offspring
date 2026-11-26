import { z } from "zod";
import { evolutionBook, evolutionPreview } from "./evolution";

export const OFFICE_ROSTER = ["snail", "meerkat", "turtle", "octopus", "hamster", "gecko", "squirrel", "owl"] as const;
export const officeAnimal = z.enum(OFFICE_ROSTER);
export type OfficeAnimal = z.infer<typeof officeAnimal>;

export const OFFICE_PARENTS = {
  commute: ["snail", "meerkat"],
  booth: ["snail", "turtle"],
  lookout: ["meerkat", "turtle"],
  deskpool: ["snail", "octopus"],
  switchboard: ["meerkat", "octopus"],
  mutecrew: ["turtle", "octopus"],
  treadmill: ["snail", "hamster"],
  clockwatch: ["meerkat", "hamster"],
  lunchbreak: ["turtle", "hamster"],
  ratrace: ["octopus", "hamster"],
  glassdesk: ["snail", "gecko"],
  mailcart: ["snail", "squirrel"],
  nightdesk: ["snail", "owl"],
  windowwatch: ["meerkat", "gecko"],
  ccscout: ["meerkat", "squirrel"],
  dawnwatch: ["meerkat", "owl"],
  glassbooth: ["turtle", "gecko"],
  shellarchive: ["turtle", "squirrel"],
  nightbooth: ["turtle", "owl"],
  suctiondesk: ["octopus", "gecko"],
  ccreply: ["octopus", "squirrel"],
  nightshift: ["octopus", "owl"],
  wallwheel: ["hamster", "gecko"],
  mailwheel: ["hamster", "squirrel"],
  clockwheel: ["hamster", "owl"],
  stickynote: ["gecko", "squirrel"],
  nightglass: ["gecko", "owl"],
  scheduledmail: ["squirrel", "owl"],
} as const satisfies Record<string, readonly [OfficeAnimal, OfficeAnimal]>;
export type OfficeChoice = keyof typeof OFFICE_PARENTS;
export const officeChoice = z.enum(Object.keys(OFFICE_PARENTS) as OfficeChoice[]);
export const OFFICE_CATALOG_KEYS = [...OFFICE_ROSTER, ...officeChoice.options] as const;
export const officeFeature = z.enum(["root", ...officeChoice.options]);
export const officeBook = evolutionBook.extend({
  featured: officeFeature,
  branches: z.array(evolutionBook.shape.branches.element.extend({ choice: officeChoice })),
});
export const officePreview = evolutionPreview.extend({ choice: officeChoice.nullable() });
export type OfficeFeature = z.infer<typeof officeFeature>;
export interface OfficeBook extends z.infer<typeof officeBook> {}
export interface OfficePreview extends z.infer<typeof officePreview> {}

export const parseOfficeCard = (value: unknown): OfficeChoice | undefined => officeChoice.safeParse(value).data;
