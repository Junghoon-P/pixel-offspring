"use client";
import { officeText } from "../office/officeText";
import type { Locale } from "../../shared/locale";
import { useEffect, useState, type ReactElement } from "react";
import { recordEvent } from "../../shared/api";
import type { Collection, PortraitArt } from "./collections";

const ShareDownloads = ({ card, story, locale }: { card: string; story: string; locale: Locale }): ReactElement => (
  <details>
    <summary>{officeText(locale, "공유 카드와 스토리 영상 저장")}</summary>
    <p className="muted">{officeText(locale, "스토리에는 위 초대 링크를 스티커로 붙여 주세요.")}</p>
    <div className="evolution-media">
      <a href={card} download>{officeText(locale, "카드 PNG 저장")}</a>
      <a href={story} download>{officeText(locale, "세로 영상 저장")}</a>
    </div>
  </details>
);
interface ShareProps<C extends string> {
  inviteId: string;
  collection: Collection<C>;
  cardChoice?: C;
  compact?: boolean;
}
interface ShareControls {
  notice: string;
  copy: () => Promise<void>;
  share: () => Promise<void>;
}
const useShareControls = (data: ShareData, series: string, locale: Locale): ShareControls => {
  const [notice, setNotice] = useState("");
  useEffect(() => { setNotice(""); }, [data.url]);
  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(data.url ?? "");
      recordEvent(series + "_link_copied");
      setNotice(officeText(locale, "초대 링크를 복사했어요."));
    } catch {
      setNotice(officeText(locale, "아래 링크를 길게 눌러 직접 복사해 주세요."));
    }
  };
  const share = async (): Promise<void> => {
    setNotice("");
    if (!navigator.share) return copy();
    try {
      recordEvent(series + "_share_opened");
      await navigator.share(data);
    } catch (err) {
      if (!(err instanceof Error && err.name === "AbortError")) setNotice(officeText(locale, "아래 링크를 복사해서 보내 주세요."));
    }
  };
  return { notice, copy, share };
};
export const EvolutionShare = <C extends string,>({ inviteId, collection, cardChoice, compact }: ShareProps<C>): ReactElement => {
  const locale = collection.locale;
  const url = new URL(collection.path + "/" + encodeURIComponent(inviteId), window.location.origin);
  const art: PortraitArt | undefined = cardChoice && collection.series === "office" ? collection.recipes[cardChoice] : undefined;
  if (art && cardChoice) url.searchParams.set("card", cardChoice);
  const controls = useShareControls({
    title: art?.name ?? collection.share.title,
    text: art ? art.line + (locale === "en" ? " Which pair would you pick?" : " 너라면 어떤 조합이야?") : collection.share.message,
    url: url.href,
  }, collection.series, locale);
  useEffect(() => {
    if (window.location.hash === "#invite") document.getElementById("invite")?.scrollIntoView();
  }, []);
  return (
    <section className="evolution-share" id="invite" aria-label={officeText(locale, "동료에게 초대 보내기")}>
      {!compact && <><h2>{collection.share.question}</h2><p>{art ? (locale === "en" ? "Share " + art.name + " so your coworker can pick a pair." : art.name + " 짤을 보내면 동료도 자기 조합을 고를 수 있어요.") : collection.share.instruction}</p></>}
      <div className="actions">
        <button className="evolution-main" onClick={() => void controls.share()}>{art ? officeText(locale, "이 짤로 동료 초대하기") : officeText(locale, "친구에게 보내기")}</button>
        <button className="secondary" onClick={() => void controls.copy()}>{officeText(locale, "초대 링크 복사")}</button>
      </div>
      <label className="muted" htmlFor="evolution-link">{officeText(locale, "진화 초대 링크")}</label>
      <input id="evolution-link" readOnly value={url.href} onFocus={(event) => event.currentTarget.select()} />
      {controls.notice && <p role="status">{controls.notice}</p>}
      {!compact && <ShareDownloads locale={locale} card={art?.card ?? collection.share.card} story={collection.share.story} />}
    </section>
  );
};
