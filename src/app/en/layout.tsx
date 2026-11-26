import type { ReactElement, ReactNode } from "react";
import { SiteDocument, shellMetadata } from "../../components/SiteDocument";
export const metadata = shellMetadata("en");
const Layout = ({ children }: { children: ReactNode }): ReactElement =>
  <SiteDocument locale="en">{children}</SiteDocument>;
export default Layout;
