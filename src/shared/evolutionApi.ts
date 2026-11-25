import { type z } from "zod";
import { api, ensureSession } from "./api";
import { trackEvolutionVisit, type EvolutionSeries } from "./evolutionVisits";
import { evolutionBook, evolutionChannel, evolutionPreview, type EvolutionChoice } from "../domain/evolution";
import { officeBook, officePreview, type OfficeChoice } from "../domain/office";

export interface CollectionApi<C extends string, B, P> {
  fetchBook: () => Promise<B | null>;
  fetchInvite: (id: string) => Promise<P>;
  select: (id: string, choice: C) => Promise<P>;
  feature: (featured: "root" | C) => Promise<B>;
  renew: () => Promise<B>;
}
const collectionApi = <C extends string, B, P, A extends [] | [C]>(
  series: EvolutionSeries, book: z.ZodType<B>, preview: z.ZodType<P>,
): CollectionApi<C, B, P> & { start: (...args: A) => Promise<B> } => {
  const base = "/api/" + series;
  const invitePath = (id: string): string => base + "/invites/" + encodeURIComponent(id);
  return {
    fetchBook: () => api(base + "/book", book.nullable()),
    start: async (...args) => {
      const source = evolutionChannel.safeParse(new URLSearchParams(window.location.search).get("from"));
      await ensureSession();
      return api(base + "/start", book, "POST", { channel: source.success ? source.data : "direct", choice: args[0] });
    },
    fetchInvite: async (id) => {
      await api(invitePath(id), preview);
      await ensureSession();
      const result = await api(invitePath(id) + "/open", preview, "POST", {});
      void trackEvolutionVisit("invite", undefined, series);
      return result;
    },
    select: (id, choice) => api(invitePath(id) + "/choose", preview, "POST", { choice }),
    feature: (featured) => api(base + "/feature", book, "POST", { featured }),
    renew: () => api(base + "/renew", book, "POST", {}),
  };
};
export const classicApi = collectionApi<EvolutionChoice, z.infer<typeof evolutionBook>, z.infer<typeof evolutionPreview>, []>(
  "evolution", evolutionBook, evolutionPreview,
);
export const officeApi = collectionApi<OfficeChoice, z.infer<typeof officeBook>, z.infer<typeof officePreview>, [OfficeChoice]>(
  "office", officeBook, officePreview,
);
