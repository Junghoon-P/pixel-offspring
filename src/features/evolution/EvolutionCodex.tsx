"use client";
import { localizedResource } from "../office/officeErrors";
import { officeText } from "../office/officeText";
import type { Locale } from "../../shared/locale";
import Link from "next/link";
import { useEffect, type ReactElement } from "react";
import { CLASSIC, officeCollection, type Book, type Collection } from "./collections";
import type { OfficeChoice } from "../../domain/office";
import { useResource } from "../../shared/useResource";
import { EvolutionError, EvolutionPicture, Portrait, useEvolutionAction } from "./EvolutionParts";
import { EvolutionShare } from "./EvolutionShare";
import { useEvolutionVisit } from "./useEvolutionVisibility";

interface ShelfProps<C extends string> {
  book: Book<C>;
  collection: Collection<C>;
  choose: (key: C | "root") => void;
  busy: boolean;
}
type Branch<C extends string> = Book<C>["branches"][number];

const featureLabel = <C extends string,>(collection: Collection<C>, name: string): string => {
  if (collection.series !== "office") return name + "을 대표 생물로";
  return collection.locale === "en" ? "Feature " + name : name + " 대표로 선택";
};

const BranchRow = <C extends string,>({ book, collection, choose, busy, branch, entry }: ShelfProps<C> & {
  branch: C; entry?: Branch<C>;
}): ReactElement => {
  const locale = collection.locale;
  const art = collection.recipes[branch];
  if (!entry)
    return (
      <li>
        <span className="evolution-unknown" aria-hidden="true">
          ?
        </span>
        <div>
          <h3>{officeText(locale, "아직 모르는 진화")}</h3>
          <p>{collection.hint(branch)}</p>
        </div>
      </li>
    );
  const discoveries = [
    entry.together > 0 && (locale === "en" ? `Together: ${entry.together}` : `함께 발견 ${entry.together}회`),
    entry.own > 0 && (locale === "en" ? `Solo: ${entry.own}` : `혼자 발견 ${entry.own}회`),
  ];
  return (
    <li>
      <EvolutionPicture src={art.image} name="" size={76} />
      <div>
        <h3>{art.name}</h3>
        <p>{discoveries.filter(Boolean).join(" · ")}</p>
        {book.featured !== branch && (
          <button
            className="evolution-small"
            disabled={busy}
            onClick={() => choose(branch)}
            aria-label={featureLabel(collection, art.name)}
          >
            {collection.series === "office" ? officeText(locale, "대표로 선택") : "대표 생물로"}
          </button>
        )}
      </div>
    </li>
  );
};
const CollectionShelf = <C extends string,>({ book, collection, choose, busy }: ShelfProps<C>): ReactElement => {
  const locale = collection.locale;
  const discovered = new Map<C, Branch<C>>();
  for (const entry of book.branches) {
    if (!discovered.has(entry.choice)) discovered.set(entry.choice, entry);
  }
  const visible = collection.series === "office" ? collection.choices.filter(choice => discovered.has(choice)) : collection.choices;
  const remaining = collection.series === "office" ? collection.choices.filter(choice => !discovered.has(choice)) : [];
  return (
    <section className="evolution-shelf">
      <h2>
        {collection.series === "office" ? officeText(locale, "발견한 회사원 짤") : "발견한 갈래"} <small>{book.branches.length} / {collection.choices.length}</small>
      </h2>
      <ul>
        {visible.map((branch) => (
          <BranchRow key={branch} branch={branch} entry={discovered.get(branch)} book={book} collection={collection} busy={busy} choose={choose} />
        ))}
      </ul>
      {collection.series === "office" && book.branches.length < collection.choices.length && (
        <details className="codex-hints"><summary>{locale === "en" ? `Hints for remaining pairs (${collection.choices.length - book.branches.length})` : `남은 조합 힌트 ${collection.choices.length - book.branches.length}개`}</summary>
          <ul>{remaining.map((choice) => <li key={choice}>{collection.hint(choice)}</li>)}</ul>
        </details>
      )}
      {collection.series === "office" && <Link className="button secondary" href={collection.startPath}>{officeText(locale, "조합실에서 다른 짤 만들기")}</Link>}
      {book.featured !== "root" && (
        <div className="evolution-original">
          <EvolutionPicture src={collection.root.image} name={collection.root.name} size={76} />
          <button className="secondary" disabled={busy} onClick={() => choose("root")}>
            {featureLabel(collection, collection.root.name)}
          </button>
        </div>
      )}
    </section>
  );
};
const useRefreshBook = (reload: () => void): void => {
  useEffect(() => {
    const refresh = (): void => {
      if (document.visibilityState === "visible") reload();
    };
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [reload]);
};
const Codex = <C extends string,>({ collection, card }: { collection: Collection<C>; card?: C }): ReactElement => {
  const locale = collection.locale;
  const resource = useResource(() => localizedResource(collection.api.fetchBook, locale), locale + collection.series + "-book");
  const action = useEvolutionAction(locale);
  const book = resource.data;
  useRefreshBook(resource.reload);
  useEvolutionVisit("book", book?.inviteId, collection.series);
  const change = (task: () => Promise<Book<C>>): void => {
    void action.run(async () => {
      await task();
      resource.reload();
    });
  };
  if (resource.error) return <EvolutionError locale={locale} message={resource.error} retry={resource.reload} />;
  if (book === undefined) return <p role="status">{officeText(locale, "도감을 펴는 중…")}</p>;
  if (!book)
    return (
      <section>
        <h1>{collection.title}</h1>
        <p>{collection.series === "office" ? officeText(locale, "사원 둘을 조합하면 첫 번째 짤이 여기에 담겨요.") : "아직 발견한 생물이 없어요."}</p>
        <Link href={collection.startPath} className="button">
          {collection.series === "office" ? officeText(locale, "첫 회사원 조합하기") : "첫 생물 조합하기"}
        </Link>
      </section>
    );
  const shared = card && book.branches.some((item) => item.choice === card) ? card : book.featured;
  return (
    <div className="evolution-page">
      <h1>{collection.title}</h1>
      <Portrait locale={locale} art={book.featured === "root" ? collection.root : collection.recipes[book.featured]} caption={collection.series === "office" ? officeText(locale, "도감 대표 캐릭터") : "내 대표 생물"} />
      {book.inviteExpiresAt > Date.now() ? (
        <EvolutionShare inviteId={book.inviteId} collection={collection} cardChoice={shared === "root" ? undefined : shared} />
      ) : (
        <section id="invite">
          <p>{officeText(locale, "지난 초대가 만료됐어요.")}</p>
          <button disabled={action.busy} onClick={() => change(collection.api.renew)}>
            {officeText(locale, "초대 링크 새로 만들기")}
          </button>
        </section>
      )}
      {action.error && <p role="alert">{action.error}</p>}
      <CollectionShelf collection={collection} book={book} busy={action.busy} choose={(key) => change(() => collection.api.feature(key))} />
      <p className="muted">{officeText(locale, "이 브라우저에서 다시 열면 친구와 발견한 갈래를 볼 수 있어요.")}</p>
    </div>
  );
};
export const EvolutionCodex = (): ReactElement => <Codex collection={CLASSIC} />;
export const OfficeCodex = ({ card, locale = "ko" }: { card?: OfficeChoice; locale?: Locale }): ReactElement => <Codex collection={officeCollection(locale)} card={card} />;
