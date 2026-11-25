"use client";
import { lazy, Suspense, useState, type ReactElement } from "react";

const Demo = lazy(async () => ({ default: (await import("./Demo")).Demo }));

export const DemoDisclosure = (): ReactElement => {
  const [opened, setOpened] = useState(false);
  return (
    <details
      className="evolution-legacy"
      onToggle={(event) => {
        if (event.currentTarget.open) setOpened(true);
      }}
    >
      <summary>다른 생물 조합해 보기</summary>
      {opened && (
        <Suspense fallback={<p role="status">생물들을 불러오는 중…</p>}>
          <Demo />
        </Suspense>
      )}
    </details>
  );
};
