import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

function triggerWebBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/**
 * Exports a text file (.json or .csv) via native Capacitor Share sheet on Android
 * or via Blob download on Web.
 */
export async function exportTextFile(
  content: string,
  filename: string,
  mimeType: string,
  shareTitle: string
): Promise<'native' | 'web'> {
  if (Capacitor.isNativePlatform()) {
    const writeRes = await Filesystem.writeFile({
      path: filename,
      data: content,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });
    await Share.share({
      title: shareTitle,
      url: writeRes.uri,
      dialogTitle: shareTitle,
    });
    return 'native';
  }

  const blob = new Blob([content], { type: mimeType });
  triggerWebBlobDownload(blob, filename);
  return 'web';
}

/**
 * Exports a rendered PNG or JPG DataURL via native Capacitor Share sheet on Android
 * or via Blob download on Web.
 */
export async function exportImageDataUrl(
  dataUrl: string,
  filename: string,
  shareTitle = 'Compartilhar Mosaico'
): Promise<'native' | 'web'> {
  if (Capacitor.isNativePlatform()) {
    const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
    const writeRes = await Filesystem.writeFile({
      path: filename,
      data: base64,
      directory: Directory.Cache,
    });
    await Share.share({
      title: shareTitle,
      url: writeRes.uri,
      dialogTitle: shareTitle,
    });
    return 'native';
  }

  const res = await fetch(dataUrl);
  const blob = await res.blob();
  triggerWebBlobDownload(blob, filename);
  return 'web';
}
