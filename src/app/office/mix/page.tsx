import type { Metadata } from "next";
import { OFFICE_CARD } from "../../../domain/office";
import { OfficeStart } from "../../../features/evolution/OfficeStart";
export const metadata: Metadata = { title: "회사원 조합실", openGraph: { title: "회사원 조합실", images: [OFFICE_CARD] } };
export default OfficeStart;
