"use client";
import type { ReactElement } from "react";
const ErrorPage = ({ reset }: { reset: () => void }): ReactElement => (
  <section><h1>Something went wrong</h1><p role="alert">Please try again.</p><button onClick={reset}>Try again</button></section>
);
export default ErrorPage;
