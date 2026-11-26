"use client";
import { localizedResource } from "../office/officeErrors";
import { officeText } from "../office/officeText";
import type { Locale } from "../../shared/locale";
import Link from "next/link";
import { useEffect, useState, type ReactElement } from "react";
import { EVOLUTION_BRANCHES, FIRST_EVOLUTION, evolutionChoice, type EvolutionChoice } from "../../domain/evolution";
import { OFFICE_INVITE, officeRecipesFor } from "../../domain/officeLocale";
import type { OfficeChoice } from "../../domain/office";
import { journeyPath, type Journey } from "../../shared/officeJourney";
import { RequestError } from "../../shared/api";
import { useResource } from "../../shared/useResource";
import { CLASSIC, officeCollection, type Collection, type PortraitArt, type Preview } from "./collections";
import { EvolutionError, EvolutionPicture, Portrait, useEvolutionAction } from "./EvolutionParts";
import { OfficePairPicker } from "./OfficePairPicker";
import { usePageVisible } from "./useEvolutionVisibility";

interface PickerProps<C extends string> {
  locale: Locale;
  from?: Journey["from"];
  id: string;
  data: Preview<C>;
  card?: C;
  choose: (c: C) => void;
  busy: boolean;
}
const ClassicPicker = ({ data, choose, busy }: PickerProps<EvolutionChoice>): ReactElement => (
  <section className="evolution-page">
    <p className="evolution-caption">{data.arm === "together" ? "친구와 함께 진화" : "나만의 진화"}</p>
    <h1>너라면 어디로 튈래?</h1>
    <p>{data.arm === "together"
      ? "친구의 계획적 탈주범을 만나러 왔어요. 어디로 갈지 고르면 두 사람의 도감에 담겨요."
      : "계획적 탈주범을 만나러 왔어요. 어디로 갈지 고르면 내 도감에 담겨요."}</p>
    <div className="evolution-stage"><EvolutionPicture src={FIRST_EVOLUTION.image} name={FIRST_EVOLUTION.name} size={185} /></div>
    <div className="evolution-options" aria-label="다음 진화 선택">
      {evolutionChoice.options.map((key) => (
        <button key={key} value={key} disabled={busy} onClick={() => choose(key)}>
          <EvolutionPicture src={EVOLUTION_BRANCHES[key].partner} name="" size={52} />
          {EVOLUTION_BRANCHES[key].action}
        </button>
      ))}
    </div>
  </section>
);
const OfficePicker = ({ data, card, id, choose, busy, locale, from }: PickerProps<OfficeChoice>): ReactElement => (
  <section className="evolution-page">
    <p className="evolution-caption">{officeText(locale, "동료의 조합 초대")}</p>
    <h1>{card ? officeText(locale, "동료가 보낸 짤") : locale === "en" ? "Which animals would you pair?" : OFFICE_INVITE}</h1>
    {card && <Portrait locale={locale} art={officeRecipesFor(locale)[card]} caption={officeText(locale, "동료가 고른 조합")} />}
    <p>{data.arm === "together" ? officeText(locale, "고른 조합이 두 사람의 회사원 도감에 담겨요.") : officeText(locale, "고른 조합이 내 회사원 도감에 담겨요.")}</p>
    <OfficePairPicker locale={locale} busy={busy} choose={choose} />
    <Link className="evolution-text-link" href={journeyPath("/create", { officeInvite: id, card, from }, locale)}>{officeText(locale, "사원증 발급받고 이 초대에 답하기")}</Link>
  </section>
);
const SharedCardPreview = ({ art, locale }: { art: PortraitArt; locale: Locale }): ReactElement => (
  <figure className="office-sent-card">
    <EvolutionPicture src={art.image} name={art.description ?? art.name} size={110} />
    <figcaption><small>{officeText(locale, "링크에 담긴 짤")}</small><strong>{art.name}</strong><p>{art.line}</p></figcaption>
  </figure>
);
interface InviteProps<C extends string> {
  from?: Journey["from"];
  id: string;
  card?: C;
  collection: Collection<C>;
  Picker: (props: PickerProps<C>) => ReactElement;
}
const OpenedInvite = <C extends string,>({ id, collection, Picker, card, from }: InviteProps<C>): ReactElement => {
  const locale = collection.locale;
  const resource = useResource(() => localizedResource(() => collection.api.fetchInvite(id), locale), locale + id);
  const action = useEvolutionAction(locale);
  const [saved, setSaved] = useState<Preview<C>>();
  const data = saved ?? resource.data;
  const choose = (choice: C): void => {
    void action.run(async () => {
      try {
        setSaved(await collection.api.select(id, choice));
      } catch (err) {
        if (err instanceof RequestError && err.code === "CHOSEN") return resource.reload();
        throw err;
      }
    });
  };
  if (resource.error) return <EvolutionError locale={locale} message={resource.error} retry={resource.reload} />;
  if (!data) return <p role="status">{officeText(locale, "친구의 초대를 찾고 있어요…")}</p>;
  if (data.owner)
    return (
      <section>
        <h1>{officeText(locale, "내가 만든 초대예요")}</h1>
        {card && <SharedCardPreview locale={locale} art={collection.recipes[card]} />}
        <p>{officeText(locale, "이 링크를 친구에게 보내면 다음 진화를 고를 수 있어요.")}</p>
        <Link className="button evolution-main" href={collection.path}>{officeText(locale, "내 도감에서 발견한 진화 보기")}</Link>
      </section>
    );
  if (data.choice) return (
    <section className="evolution-page">
      <h1>{card && !saved ? officeText(locale, "이 초대에서 내가 고른 조합") : data.arm === "together" ? officeText(locale, "둘이 만든 진화") : officeText(locale, "내가 발견한 진화")}</h1>
      {card && card !== data.choice && <SharedCardPreview locale={locale} art={collection.recipes[card]} />}
      <Portrait locale={locale} art={collection.recipes[data.choice]} caption={data.arm === "together" ? officeText(locale, "두 사람의 도감에 담겼어요") : officeText(locale, "내 도감에 담겼어요")} />
      {card === data.choice && <p>{officeText(locale, "동료와 나, 같은 조합을 골랐어요.")}</p>}
      <Link className="button evolution-main" href={collection.path + (collection.series === "office" ? "?card=" + data.choice : "") + "#invite"}>{officeText(locale, "내 친구한테도 물어보기")}</Link>
      <Link className="evolution-text-link" href={collection.path}>{officeText(locale, "내 진화 도감 열기")}</Link>
    </section>
  );
  return <><Picker from={from} locale={locale} id={id} data={data} card={card} choose={choose} busy={action.busy} />{action.error && <p role="alert">{action.error}</p>}</>;
};
const VisibleInvite = <C extends string,>(props: InviteProps<C>): ReactElement => {
  const visible = usePageVisible();
  const [opened, setOpened] = useState(false);
  useEffect(() => { if (visible) setOpened(true); }, [visible]);
  const locale = props.collection.locale;
  return opened ? <OpenedInvite key={props.id} {...props} /> : <p role="status">{officeText(locale, "초대를 여는 중…")}</p>;
};
export const EvolutionInvite = ({ id }: { id: string }): ReactElement => <VisibleInvite collection={CLASSIC} Picker={ClassicPicker} id={id} />;
export const OfficeInvite = ({ id, card, from, locale = "ko" }: { id: string; card?: OfficeChoice; from?: Journey["from"]; locale?: Locale }): ReactElement =>
  <VisibleInvite from={from} collection={officeCollection(locale)} Picker={OfficePicker} id={id} card={card} />;
