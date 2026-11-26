import Link from "next/link";
import type { ReactElement } from "react";
const NotFound = (): ReactElement => <section><h1>Page not found</h1><Link href="/en">Back to home</Link></section>;
export default NotFound;
