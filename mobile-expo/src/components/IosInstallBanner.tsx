import React, { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '@/theme';

/**
 * Huong dan nguoi dung iPhone them ung dung vao man hinh chinh (PWA).
 */
export function IosInstallBanner() {
  const [mode, setMode] = useState<'none' | 'safari' | 'inapp'>('none');

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const ua = window.navigator.userAgent || '';
    const isIos = /iPhone|iPad|iPod/i.test(ua);
    const isStandalone =
      (window.navigator as unknown as { standalone?: boolean }).standalone === true ||
      window.matchMedia('(display-mode: standalone)').matches;

    if (!isIos || isStandalone) return;

    const isInApp = /Zalo|FBAN|FBAV|Messenger|Instagram/i.test(ua);
    setMode(isInApp ? 'inapp' : 'safari');
  }, []);

  if (mode === 'none') return null;

  return (
    <View style={styles.banner}>
      <Ionicons name="phone-portrait-outline" size={20} color={COLORS.primary} />
      <View style={styles.textWrap}>
        <Text style={styles.title}>
          {mode === 'inapp'
            ? 'Mở bằng Safari để cài lên màn hình chính'
            : 'Thêm Đồn CA KCN Bắc Đồng Phú vào MH chính'}
        </Text>
        <Text style={styles.desc}>
          {mode === 'inapp'
            ? 'Chạm dấu ba chấm góc trên, chọn Mở bằng Safari rồi chọn Thêm vào MH chính.'
            : 'Chạm nút Chia sẻ ở thanh dưới Safari rồi chọn Thêm vào MH chính để mở toàn màn hình.'}
        </Text>
      </View>
      <Pressable onPress={() => setMode('none')} hitSlop={8}>
        <Ionicons name="close" size={18} color={COLORS.textMuted} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: COLORS.primarySoft,
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  textWrap: { flex: 1 },
  title: { fontSize: 13, fontWeight: '700', color: COLORS.primary, marginBottom: 2 },
  desc: { fontSize: 12, color: COLORS.textMuted, lineHeight: 17 },
});
