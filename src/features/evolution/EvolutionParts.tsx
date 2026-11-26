import { officeText } from "../office/officeText";
import { type Locale, localePath } from "../../shared/locale";
import Image from "next/image";
import Link from "next/link";
import { officeErrorMessage } from "../office/officeErrors";
import { useRef, useState, type ReactElement } from "react";
import type { PortraitArt } from "./collections";

export const EvolutionPicture = ({
  src,
  name,
  size = 220,
}: {
  src: string;
  name: string;
  size?: number;
}): ReactElement => (
  <Image
    className="evolution-picture"
    src={src}
    alt={name}
    width={size}
    height={size}
    sizes={`(max-width: 480px) ${Math.min(200, size)}px, ${size}px`}
    unoptimized={src.endsWith(".webp")}
  />
);
export const Portrait = ({
  art,
  caption, locale = "ko",
}: {
  art: PortraitArt;
  caption: string;
  locale?: Locale;
}): ReactElement => {
  return (
    <div className="evolution-portrait">
      <div className="evolution-stage">
        <EvolutionPicture src={art.image} name={art.description ?? art.name} />
      </div>
      <p className="evolution-caption">{caption}</p>
      <h2>{art.name}</h2>
      <p>{art.line}</p>
      {art.card && <a href={art.card} download>{locale === "en" ? "Download " + art.name + " card" : art.name + " 짤 저장"}</a>}
    </div>
  );
};
export const EvolutionError = ({ message, retry, locale = "ko" }: { message: string; retry: () => void; locale?: Locale }): ReactElement => (
  <section>
    <h1>{officeText(locale, "다시 확인해 주세요")}</h1>
    <p role="alert">{message}</p>
    <div className="actions">
      <button onClick={retry}>{officeText(locale, "다시 시도")}</button>
      <Link href={localePath("/", locale)}>{officeText(locale, "처음으로")}</Link>
    </div>
  </section>
);
interface EvolutionAction {
  busy: boolean;
  error: string;
  run: (action: () => Promise<void>) => Promise<void>;
}
export const useEvolutionAction = (locale: Locale = "ko"): EvolutionAction => {
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = async (action: () => Promise<void>): Promise<void> => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (reason) {
      setError(officeErrorMessage(reason, locale));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };
  return { busy, error, run };
};
