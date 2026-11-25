import type { Metadata } from "next";
import type { ReactElement } from "react";
import { Home } from "../components/Home";
import { OFFICE_SURVEY_CARD } from "../domain/office";
import { parseJourney, type JourneyQuery } from "../shared/officeJourney";

const title = "동물회사 사원증 · 우리 무슨 조합?";
const description = "회사 상황 다섯 가지에 답해 내 동물 사원증을 받고, 동료와 조합한 회사원 짤을 만나 보세요.";
export const metadata: Metadata = {
  title, description,
  openGraph: { title, description, images: [OFFICE_SURVEY_CARD] },
  twitter: { card: "summary_large_image", title, description, images: [OFFICE_SURVEY_CARD] },
};
const Page = async ({ searchParams }: { searchParams: Promise<JourneyQuery> }): Promise<ReactElement> =>
  <Home journey={parseJourney(await searchParams)} />;
export default Page;
