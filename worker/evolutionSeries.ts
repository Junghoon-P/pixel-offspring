import { evolutionBook, evolutionChoice, evolutionFeature } from "../src/domain/evolution";
import { officeBook, officeChoice, officeFeature } from "../src/domain/office";
import type { Env } from "./types";

export const SERIES = {
  evolution: { schema: "public", book: evolutionBook, choice: evolutionChoice, feature: evolutionFeature },
  office: { schema: "office", book: officeBook, choice: officeChoice, feature: officeFeature },
} as const;
export type Series = keyof typeof SERIES;
export interface SeriesEnv extends Env {
  series: (typeof SERIES)[Series];
  game: Series;
}
