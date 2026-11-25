import type { ReactElement } from "react";
import type { Metadata } from "next";
import { OFFICE_SURVEY_CARD } from "../../domain/office";
import { OfficeProfilePage } from "../../features/office/OfficeProfilePage";
import { parseJourney, type JourneyQuery } from "../../shared/officeJourney";
export const metadata: Metadata = {
  title: "내 사원증 · 우리 무슨 조합?", openGraph: { title: "동물회사 사원증", images: [OFFICE_SURVEY_CARD] },
};
const Page = async ({ searchParams }: { searchParams: Promise<JourneyQuery> }): Promise<ReactElement> =>
  <OfficeProfilePage journey={parseJourney(await searchParams)} />;
export default Page;
