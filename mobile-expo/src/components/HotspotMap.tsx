import React from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HotspotItem } from '@/lib/api';
import { COLORS, SHADOW } from '@/theme';

export function HotspotMap({ hotspots }: { hotspots: HotspotItem[] }) {
  const openInMaps = (item: HotspotItem) => {
    const url =
      Platform.OS === 'ios'
        ? `maps:0,0?q=${encodeURIComponent(item.name)}@${item.lat},${item.lng}`
        : `https://www.openstreetmap.org/?mlat=${item.lat}&mlon=${item.lng}#map=16/${item.lat}/${item.lng}`;
    Linking.openURL(url).catch(() => {});
  };

  return (
    <View style={styles.wrap}>
      <Text style={styles.heading}>Bản đồ điểm nóng an ninh trật tự</Text>
      {hotspots.map((h) => {
        const riskColor =
          h.riskLevel === 'CAO'
            ? COLORS.accent
            : h.riskLevel === 'TRUNG_BINH'
              ? COLORS.gold
              : COLORS.success;
        const riskBg =
          h.riskLevel === 'CAO'
            ? COLORS.accentSoft
            : h.riskLevel === 'TRUNG_BINH'
              ? COLORS.goldSoft
              : COLORS.successSoft;
        const riskLabel =
          h.riskLevel === 'CAO'
            ? 'Mức cao'
            : h.riskLevel === 'TRUNG_BINH'
              ? 'Cần theo dõi'
              : 'Ổn định';

        return (
          <View key={h.areaId} style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.areaName}>{h.name}</Text>
              <View style={[styles.badge, { backgroundColor: riskBg }]}>
                <Text style={[styles.badgeText, { color: riskColor }]}>{riskLabel}</Text>
              </View>
            </View>
            <View style={styles.statsRow}>
              <Text style={styles.stat}>Tổng tin: {h.totalReports}</Text>
              <Text style={[styles.stat, { color: COLORS.accent, fontWeight: '700' }]}>
                Khẩn cấp: {h.urgentReports}
              </Text>
              <Text style={styles.stat}>Chưa xong: {h.openReports}</Text>
            </View>
            <Pressable
              style={({ pressed }) => [styles.mapBtn, pressed && { opacity: 0.8 }]}
              onPress={() => openInMaps(h)}
            >
              <Ionicons name="navigate-outline" size={15} color={COLORS.primary} />
              <Text style={styles.mapBtnText}>Xem vị trí trên bản đồ</Text>
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  heading: { fontSize: 15.5, fontWeight: '800', color: COLORS.primary, marginBottom: 2 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 13,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  areaName: { fontSize: 14.5, fontWeight: '700', color: COLORS.text, flex: 1 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  badgeText: { fontSize: 12, fontWeight: '700' },
  statsRow: { flexDirection: 'row', gap: 16, marginTop: 8, marginBottom: 10 },
  stat: { fontSize: 13, color: COLORS.textMuted },
  mapBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primarySoft,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 9,
    alignSelf: 'flex-start',
  },
  mapBtnText: { fontSize: 12.5, fontWeight: '700', color: COLORS.primary },
});
