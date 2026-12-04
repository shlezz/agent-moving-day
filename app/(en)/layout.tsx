import type { ReactNode } from "react";
import { buildMetadata, RootShell } from "../root-shell";

export { viewport } from "../root-shell";
export const metadata = buildMetadata("en");

export default function EnglishLayout({ children }: { children: ReactNode }) {
  return <RootShell lang="en">{children}</RootShell>;
}
