import type { ReactElement, ReactNode } from "react";
import { SiteDocument, shellMetadata } from "../../components/SiteDocument";
export const metadata = shellMetadata("ko");
const Layout = ({ children }: { children: ReactNode }): ReactElement =>
  <SiteDocument locale="ko">{children}</SiteDocument>;
export default Layout;
