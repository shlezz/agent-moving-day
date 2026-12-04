export const MEMORY_FILE_NAME = "my-memory.md";

function memoryFile(text: string): File {
  return new File([text], MEMORY_FILE_NAME, { type: "text/markdown" });
}

/** Save text as a file, entirely in the browser. */
export function downloadMemoryFile(text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: "text/markdown;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = MEMORY_FILE_NAME;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Safari needs the URL to outlive the click.
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** True when the device can hand a file to another app (phones, mostly). */
export function canShareFiles(): boolean {
  if (typeof navigator === "undefined" || !navigator.canShare || !navigator.share) return false;
  try {
    return navigator.canShare({ files: [memoryFile("")] });
  } catch {
    return false;
  }
}

/** Open the system share sheet with the memory file. */
export async function shareMemoryFile(text: string): Promise<void> {
  try {
    await navigator.share({ files: [memoryFile(text)] });
  } catch {
    // The user closed the sheet. Nothing to do.
  }
}

/** Read dropped or chosen files as text, joined in order. */
export async function readFilesAsText(files: FileList | File[]): Promise<string> {
  const texts = await Promise.all([...files].map((f) => f.text()));
  return texts.join("\n\n");
}

export function todayISO(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
