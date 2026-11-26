import type { Metadata } from "next";
import type { ReactElement } from "react";
import { Result } from "../../../../features/Result";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "우리 무슨 조합?", openGraph: {
  title: "우리 무슨 조합?", description: "두 사람의 생물 조합을 확인해 보세요.", images: ["/og-combination.png"],
} };
const Page = async ({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<ReactElement> => (
  <Result key={(await params).id} id={(await params).id} />
);
export default Page;
