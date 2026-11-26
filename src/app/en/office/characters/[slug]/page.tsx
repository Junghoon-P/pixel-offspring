import type { Metadata } from "next";
import type { ReactElement } from "react";
import { OFFICE_CATALOG_KEYS } from "../../../../../domain/office";
import { OfficeCatalogEntry, catalogMetadata } from "../../../../../features/office/OfficeCatalog";
interface Props { params: Promise<{ slug: string }> }
export const generateStaticParams = (): { slug: string }[] => OFFICE_CATALOG_KEYS.map(slug => ({ slug }));
export const generateMetadata = async ({ params }: Props): Promise<Metadata> => catalogMetadata("en", (await params).slug);
const Page = async ({ params }: Props): Promise<ReactElement> => <OfficeCatalogEntry locale="en" slug={(await params).slug} />;
export default Page;
