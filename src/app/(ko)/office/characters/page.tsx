import type { ReactElement } from "react";
import { OfficeCatalog, catalogMetadata } from "../../../../features/office/OfficeCatalog";
export const metadata = catalogMetadata("ko");
const Page = (): ReactElement => <OfficeCatalog locale="ko" />;
export default Page;
