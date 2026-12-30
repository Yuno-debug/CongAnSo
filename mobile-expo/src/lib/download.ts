import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';

/**
 * Tai & mo file Bien ban Word (.docx) tren ca Android APK lan iPhone Safari PWA.
 */
export async function downloadAndOpenDocx(
  endpointUrl: string,
  token: string,
  payload: Record<string, unknown>,
  fileName = 'bien-ban-cong-an-xa.docx'
): Promise<void> {
  if (Platform.OS === 'web') {
    const res = await fetch(endpointUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      throw new Error('Không thể tạo file biên bản Word.');
    }
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => window.URL.revokeObjectURL(url), 5000);
    return;
  }

  // Android / iOS Native: tai ve cache rieng cua app -> mo hop thoai Chia se / In / Word
  const res = await fetch(endpointUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error('Không thể tạo file biên bản Word.');
  }
  const buffer = await res.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  // Base64 encode cho FileSystem
  const base64 = globalThis.btoa(binary);
  const localUri = `${FileSystem.cacheDirectory}${fileName}`;
  await FileSystem.writeAsStringAsync(localUri, base64, {
    encoding: FileSystem.EncodingType.Base64,
  });

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(localUri, {
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      dialogTitle: 'Mở hoặc gửi Biên bản Đồn CA KCN (.docx)',
    });
  }
}
