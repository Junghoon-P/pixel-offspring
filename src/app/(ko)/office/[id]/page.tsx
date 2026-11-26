import type { Metadata } from "next";
import type { ReactElement } from "react";
import { inviteMetadata, officeInvitePage, type InviteProps } from "../../../../features/office/OfficeRoutes";
export const generateMetadata = async ({ searchParams }: InviteProps): Promise<Metadata> =>
  inviteMetadata("ko", await searchParams);
const Page = (props: InviteProps): Promise<ReactElement> => officeInvitePage("ko", props);
export default Page;
