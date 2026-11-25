import type { ReactElement } from "react";
import type { Metadata } from "next";
import { OFFICE_SURVEY_CARD } from "../../domain/office";
import { OfficeQuiz } from "../../features/office/OfficeQuiz";
import { QuizPage } from "../../features/QuizPage";
import { idSchema } from "../../shared/contracts";
import { parseJourney, type JourneyQuery } from "../../shared/officeJourney";
interface PageProps { searchParams: Promise<JourneyQuery> }
export const generateMetadata = async ({ searchParams }: PageProps): Promise<Metadata> => {
  const classic = idSchema.safeParse((await searchParams).invite).success;
  const title = classic ? "기존 생물 설문 · 우리 무슨 조합?" : "사원증 발급 · 우리 무슨 조합?";
  const images = [classic ? "/og-combination.png" : OFFICE_SURVEY_CARD];
  return { title, openGraph: { title, images }, twitter: { card: "summary_large_image", title, images } };
};
const Page = async ({ searchParams }: PageProps): Promise<ReactElement> => {
  const query = await searchParams;
  if (idSchema.safeParse(query.invite).success) return <QuizPage />;
  return <OfficeQuiz journey={parseJourney(query)} />;
};
export default Page;
