import { localePath, type Locale } from "./locale";
import { idSchema } from "./contracts";
import { evolutionChannel } from "../domain/evolution";
import { parseOfficeCard, type OfficeAnimal, type OfficeChoice } from "../domain/office";

export const officeCatalogPath = (slug?: OfficeAnimal | OfficeChoice): string =>
  "/office/characters" + (slug ? "/" + slug : "");

export interface Journey {
  from?: "kakao" | "instagram";
  officeInvite?: string;
  card?: OfficeChoice;
}
export interface JourneyQuery { [key: string]: string | string[] | undefined }
export const parseJourney = (query: JourneyQuery): Journey => {
  const channel = evolutionChannel.safeParse(query.from).data;
  const id = idSchema.safeParse(query.officeInvite).data;
  return {
    from: channel === "kakao" || channel === "instagram" ? channel : undefined,
    officeInvite: id, card: id ? parseOfficeCard(query.card) : undefined,
  };
};
export const journeyPath = (path: string, journey: Journey, locale: Locale = "ko"): string => {
  const query = new URLSearchParams();
  if (journey.from) query.set("from", journey.from);
  if (path === "/" && locale === "ko" && journey.from) query.set("series", "office");
  if (journey.officeInvite) query.set("officeInvite", journey.officeInvite);
  if (journey.card) query.set("card", journey.card);
  const pathname = localePath(path, locale);
  return query.size ? pathname + "?" + query.toString() : pathname;
};
export const pairingPath = (journey: Journey, locale: Locale = "ko"): string =>
  journey.officeInvite
    ? journeyPath("/office/" + journey.officeInvite, { from: journey.from, card: journey.card }, locale)
    : journeyPath("/office/mix", { from: journey.from }, locale);
