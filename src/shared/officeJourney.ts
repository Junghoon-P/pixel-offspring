import { idSchema } from "./contracts";
import { evolutionChannel } from "../domain/evolution";
import { parseOfficeCard, type OfficeChoice } from "../domain/office";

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
export const journeyPath = (path: string, journey: Journey): string => {
  const query = new URLSearchParams();
  if (journey.from) query.set("from", journey.from);
  if (journey.officeInvite) query.set("officeInvite", journey.officeInvite);
  if (journey.card) query.set("card", journey.card);
  return query.size ? path + "?" + query.toString() : path;
};
export const pairingPath = (journey: Journey): string =>
  journey.officeInvite
    ? "/office/" + journey.officeInvite + (journey.card ? "?card=" + journey.card : "")
    : journeyPath("/office/mix", { from: journey.from });
