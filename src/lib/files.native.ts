import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import type { ShareResult } from '@/lib/files';

/** Writes a temp file and opens the share sheet. */
export async function shareTextFile(name: string, content: string, mimeType: string): Promise<ShareResult> {
  try {
    const file = new File(Paths.cache, name);
    if (file.exists) file.delete();
    file.create();
    await file.write(content);

    if (!(await Sharing.isAvailableAsync())) {
      return { ok: false, message: 'Menu bagikan tidak tersedia di perangkat ini.' };
    }
    await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: name, UTI: mimeType });
    return { ok: true };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : 'Gagal membuat file.' };
  }
}

export async function pickTextFile(): Promise<{ name: string; content: string } | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['application/json', 'text/plain', 'application/octet-stream'],
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (result.canceled || !result.assets?.[0]) return null;
  const asset = result.assets[0];
  const file = new File(asset.uri);
  const content = await file.text();
  return { name: asset.name ?? 'backup.json', content };
}
