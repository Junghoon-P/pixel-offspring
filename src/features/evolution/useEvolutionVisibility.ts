"use client";
import { useEffect, useSyncExternalStore } from "react";
import { trackEvolutionVisit, type EvolutionSeries } from "../../shared/evolutionVisits";

const subscribe = (listener: () => void): (() => void) => {
  document.addEventListener("visibilitychange", listener);
  return () => document.removeEventListener("visibilitychange", listener);
};
const isVisible = (): boolean => document.visibilityState === "visible";
const serverVisibility = (): boolean => false;
export const usePageVisible = (): boolean => useSyncExternalStore(subscribe, isVisible, serverVisibility);

export const useEvolutionVisit = (surface: "home" | "book", bookId?: string, series: EvolutionSeries = "evolution"): void => {
  const visible = usePageVisible();
  useEffect(() => {
    if (!visible || (surface === "book" && !bookId)) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const retry = (): void => {
      void trackEvolutionVisit(surface, bookId, series);
    };
    void trackEvolutionVisit(surface, bookId, series).then((sent) => {
      if (active && !sent) timer = setTimeout(retry, 4000);
    });
    window.addEventListener("online", retry);
    return () => {
      active = false;
      clearTimeout(timer);
      window.removeEventListener("online", retry);
    };
  }, [bookId, surface, visible, series]);
};

export const OfficeHomeVisit = (): null => {
  useEvolutionVisit("home", undefined, "office");
  return null;
};
