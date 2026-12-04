import { App } from "../App";
import { loadContent } from "../lib/content";

export default function Page() {
  return <App lang="en" content={loadContent()} />;
}
