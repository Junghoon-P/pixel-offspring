import type { Metadata } from "next";
import type { ReactElement } from "react";
import { OfficeRoute, surfaceMetadata, type RouteProps } from "../../../features/office/OfficeRoutes";

export const generateMetadata = async ({ searchParams }: RouteProps): Promise<Metadata> =>
  surfaceMetadata("create", "en", await searchParams);
const Page = async ({ searchParams }: RouteProps): Promise<ReactElement> =>
  <OfficeRoute surface="create" locale="en" query={await searchParams} />;
export default Page;
