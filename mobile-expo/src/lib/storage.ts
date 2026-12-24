import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

/**
 * Luu tru an toan da nen tang:
 * - Android APK / iOS Native: expo-secure-store (Android Keystore / iOS Keychain)
 * - Web / iPhone Safari PWA: sessionStorage (tu xoa khi dong phien, tranh luu token lau dai tren may cong cong)
 */
export async function saveSecureItem(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem(key, value);
    }
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

export async function getSecureItem(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      return window.sessionStorage.getItem(key);
    }
    return null;
  }
  return SecureStore.getItemAsync(key);
}

export async function deleteSecureItem(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.removeItem(key);
    }
    return;
  }
  await SecureStore.deleteItemAsync(key);
}
