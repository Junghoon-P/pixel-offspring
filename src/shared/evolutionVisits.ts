import { z } from "zod";
import { evolutionExposure, type EvolutionExposure } from "../domain/evolution";
import { api } from "./api";

export type EvolutionSeries = "evolution" | "office";
const storageKey = (series: EvolutionSeries): string => "pixel-offspring.pending-first-" + series;
const inMemory: Partial<Record<EvolutionSeries, EvolutionExposure>> = {};
const pendingExposure = (series: EvolutionSeries): EvolutionExposure | undefined => {
  try {
    const serialized = localStorage.getItem(storageKey(series));
    if (serialized) {
      const parsed = evolutionExposure.safeParse(JSON.parse(serialized));
      if (parsed.success) return parsed.data;
    }
  } catch {
    /* Storage can be unavailable in a private webview. */
  }
  return inMemory[series];
};
const storeExposure = (series: EvolutionSeries, exposure?: EvolutionExposure): void => {
  inMemory[series] = exposure;
  try {
    if (exposure) localStorage.setItem(storageKey(series), JSON.stringify(exposure));
    else localStorage.removeItem(storageKey(series));
  } catch {
    /* The current tab can still retry from memory. */
  }
};
type Surface = "home" | "book" | "invite";
export const trackEvolutionVisit = async (surface: Surface, bookId?: string, series: EvolutionSeries = "evolution"): Promise<boolean> => {
  let firstView = pendingExposure(series);
  if (bookId && firstView?.inviteId !== bookId) {
    firstView = { inviteId: bookId, at: Date.now() };
    storeExposure(series, firstView);
  }
  if (surface === "invite" && !firstView) return true;
  try {
    await api("/api/" + series + "/visit", z.object({ accepted: z.literal(true) }), "POST", { surface, firstView }, true);
    const previous = pendingExposure(series);
    if (firstView && previous?.inviteId === firstView.inviteId && previous.at === firstView.at) storeExposure(series);
    return true;
  } catch {
    return !firstView;
  }
};
