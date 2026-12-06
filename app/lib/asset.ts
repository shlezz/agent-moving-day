/**
 * Address of a file in /public. When the site is hosted under a sub-path
 * (GitHub Pages project sites), plain <img> tags need that prefix themselves.
 */
export function asset(path: string): string {
  return `${process.env.NEXT_PUBLIC_BASE_PATH || ""}${path}`;
}
