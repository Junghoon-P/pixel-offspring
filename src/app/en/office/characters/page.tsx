import type { ReactElement } from "react";
import { OfficeCatalog, catalogMetadata } from "../../../../features/office/OfficeCatalog";
export const metadata = catalogMetadata("en");
const Page = (): ReactElement => <OfficeCatalog locale="en" />;
export default Page;
