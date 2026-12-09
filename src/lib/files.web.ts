import type { ShareResult } from '@/lib/files';

interface BrowserDocument {
  createElement(tag: string): {
    href: string;
    download: string;
    click(): void;
    remove(): void;
  };
  body: { appendChild(node: unknown): void };
}

/** Browser build: download the file through a temporary link. */
export async function shareTextFile(name: string, content: string, mimeType: string): Promise<ShareResult> {
  try {
    const doc = (globalThis as { document?: BrowserDocument }).document;
    if (!doc) return { ok: false, message: 'Tidak ada akses file di sini.' };

    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = doc.createElement('a');
    link.href = url;
    link.download = name;
    doc.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    return { ok: true };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : 'Unduhan gagal.' };
  }
}

export async function pickTextFile(): Promise<{ name: string; content: string } | null> {
  return new Promise((resolve) => {
    const doc = (globalThis as unknown as {
      document?: {
        createElement(tag: string): HTMLInputElement;
      };
    }).document;
    if (!doc) {
      resolve(null);
      return;
    }
    const input = doc.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) {
        resolve(null);
        return;
      }
      resolve({ name: file.name, content: await file.text() });
    };
    input.click();
  });
}
