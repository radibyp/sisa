export interface ShareResult {
  ok: boolean;
  message?: string;
}

/** Test/fallback build: no file system. */
export async function shareTextFile(_name: string, _content: string, _mimeType: string): Promise<ShareResult> {
  return { ok: false, message: 'Tidak didukung di sini.' };
}

export async function pickTextFile(): Promise<{ name: string; content: string } | null> {
  return null;
}
