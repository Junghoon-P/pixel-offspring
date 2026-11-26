import { evolutionBook, evolutionPreview, evolutionChoice, evolutionFeature } from "../src/domain/evolution";
import { officeBook, officePreview, officeChoice, officeFeature } from "../src/domain/office";
import type { Env } from "./types";

export const SERIES = {
  evolution: { schema: "public", book: evolutionBook, preview: evolutionPreview, choice: evolutionChoice, feature: evolutionFeature },
  office: { schema: "office", book: officeBook, preview: officePreview, choice: officeChoice, feature: officeFeature },
} as const;
export type Series = keyof typeof SERIES;
export interface SeriesEnv extends Env {
  series: (typeof SERIES)[Series];
  game: Series;
}
