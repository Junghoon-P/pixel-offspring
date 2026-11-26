export type Locale = "ko" | "en";
export const localePath = (path: string, locale: Locale): string =>
  locale === "en" ? "/en" + (path === "/" ? "" : path) : path;
