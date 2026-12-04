import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "../parse";
import type { MemoryExport, ParseOptions } from "../types";

const FIXTURES = join(__dirname, "..", "__fixtures__");
const PROMPTS = join(__dirname, "..", "..", "prompts");

export function fixture(name: string): string {
  return readFileSync(join(FIXTURES, name), "utf8");
}

export function prompt(name: string): string {
  return readFileSync(join(PROMPTS, name), "utf8");
}

export function parseFixture(name: string, options?: ParseOptions): MemoryExport {
  return parse(fixture(name), options);
}

export function texts(memory: MemoryExport, section?: MemoryExport["items"][number]["section"]): string[] {
  return memory.items.filter((i) => section === undefined || i.section === section).map((i) => i.text);
}
