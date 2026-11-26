import type { Metadata } from "next";
import type { ReactElement } from "react";
import { OfficeRoute, surfaceMetadata, type RouteProps } from "../../../../features/office/OfficeRoutes";

export const generateMetadata = async ({ searchParams }: RouteProps): Promise<Metadata> =>
  surfaceMetadata("mix", "ko", await searchParams);
const Page = async ({ searchParams }: RouteProps): Promise<ReactElement> =>
  <OfficeRoute surface="mix" locale="ko" query={await searchParams} />;
export default Page;
