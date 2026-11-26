import { RequestError } from "../../shared/api";
import type { Locale } from "../../shared/locale";

const englishErrors: Record<string, string> = {
  NETWORK: "Check your connection and try again.", GONE: "This invitation has expired.",
  PAUSED: "New entries are paused. You can still open saved results.", SESSION: "Your session expired. Open the page again.",
  RATE_LIMIT: "Too many requests. Try again in a minute.", CHOSEN: "You’ve already replied to this invitation.",
  INVITE: "This invitation couldn’t be found. Check the link.", BOOK: "Make your first pair to start a collection.",
  UNDISCOVERED: "Choose a card you’ve already discovered.",
  SELF: "This is your invitation. Send it to a coworker.", INPUT: "Check your answers and try again.",
};

export const officeErrorMessage = (error: unknown, locale: Locale): string => {
  if (locale === "ko") return error instanceof Error ? error.message : "다시 시도해 주세요.";
  return error instanceof RequestError && englishErrors[error.code]
    ? englishErrors[error.code] : "Something went wrong. Please try again.";
};

export const localizedResource = async <T>(load: () => Promise<T>, locale: Locale): Promise<T> => {
  try {
    return await load();
  } catch (error) {
    if (locale === "ko") throw error;
    throw new RequestError(error instanceof RequestError ? error.status : 0,
      error instanceof RequestError ? error.code : "UNKNOWN", officeErrorMessage(error, locale));
  }
};
