import React, { useEffect, useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HotspotItem } from '@/lib/api';
import { COLORS, SHADOW } from '@/theme';

export function HotspotMap({ hotspots }: { hotspots: HotspotItem[] }) {
  const [selected, setSelected] = useState<HotspotItem | null>(null);

  useEffect(() => {
    if (hotspots.length > 0 && !selected) {
      const top = hotspots.find((h) => h.riskLevel === 'CAO') || hotspots[0];
      setSelected(top);
    }
  }, [hotspots]);

  const openNavigation = (item: HotspotItem) => {
    const url =
      Platform.OS === 'ios'
        ? `maps:0,0?q=${encodeURIComponent(item.name)}@${item.lat},${item.lng}`
        : `https://www.openstreetmap.org/?mlat=${item.lat}&mlon=${item.lng}#map=16/${item.lat}/${item.lng}`;
    Linking.openURL(url).catch(() => {});
  };

  const buildOsmEmbedUrl = (item: HotspotItem) => {
    const d = 0.008;
    const bbox = `${item.lng - d},${item.lat - d},${item.lng + d},${item.lat + d}`;
    return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${item.lat},${item.lng}`;
  };

  return (
    <View style={styles.wrap}>
      <Text style={styles.heading}>Bản đồ số điểm nóng an ninh trật tự</Text>

      {/* Nhung ban do truc tiep sieu nhe tren trinh duyet / iPhone PWA (0 KB thu vien them) */}
      {Platform.OS === 'web' && selected ? (
        <View style={styles.mapFrameWrap}>
          <iframe
            title="Bản đồ điểm nóng ANTT"
            src={buildOsmEmbedUrl(selected)}
            style={{ width: '100%', height: 220, border: 0 }}
            loading="lazy"
          />
          <View style={styles.mapCaption}>
            <Ionicons name="pin" size={15} color={COLORS.accent} />
            <Text style={styles.mapCaptionText} numberOfLines={1}>
              Đang xem: {selected.name}
            </Text>
            <Pressable onPress={() => openNavigation(selected)}>
              <Text style={styles.dirLink}>Chỉ đường</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {hotspots.map((h) => {
        const isSelected = selected?.areaId === h.areaId;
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
          <Pressable
            key={h.areaId}
            style={[styles.card, isSelected && styles.cardSelected]}
            onPress={() => setSelected(h)}
          >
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
              onPress={() => openNavigation(h)}
            >
              <Ionicons name="navigate-outline" size={15} color={COLORS.primary} />
              <Text style={styles.mapBtnText}>Chỉ đường tuần tra</Text>
            </Pressable>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  heading: { fontSize: 15.5, fontWeight: '800', color: COLORS.primary, marginBottom: 2 },
  mapFrameWrap: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW,
  },
  mapCaption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  mapCaptionText: { flex: 1, fontSize: 12.5, fontWeight: '700', color: COLORS.text },
  dirLink: { fontSize: 12.5, fontWeight: '800', color: COLORS.primary },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 13,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW,
  },
  cardSelected: { borderColor: COLORS.primary, borderWidth: 1.5 },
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
