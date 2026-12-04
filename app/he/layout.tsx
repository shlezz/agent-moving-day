import type { ReactNode } from "react";
import { buildMetadata, RootShell } from "../root-shell";

export { viewport } from "../root-shell";
export const metadata = buildMetadata("he");

export default function HebrewLayout({ children }: { children: ReactNode }) {
  return <RootShell lang="he">{children}</RootShell>;
}
