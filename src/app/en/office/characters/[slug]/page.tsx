import type { Metadata } from "next";
import type { ReactElement } from "react";
import { OfficeCatalogEntry, catalogMetadata, getCatalogKeys } from "../../../../../features/office/OfficeCatalog";
interface Props { params: Promise<{ slug: string }> }
export const generateStaticParams = (): { slug: string }[] => getCatalogKeys().map(slug => ({ slug }));
export const generateMetadata = async ({ params }: Props): Promise<Metadata> => catalogMetadata("en", (await params).slug);
const Page = async ({ params }: Props): Promise<ReactElement> => <OfficeCatalogEntry locale="en" slug={(await params).slug} />;
export default Page;
