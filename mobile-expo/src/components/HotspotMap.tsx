import React, { useEffect, useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HotspotItem } from '@/lib/api';
import { COLORS, SHADOW } from '@/theme';

export function HotspotMap({ hotspots }: { hotspots: HotspotItem[] }) {
  const [selected, setSelected] = useState<HotspotItem | null>(null);
  const [satellite, setSatellite] = useState(false);

  useEffect(() => {
    if (hotspots.length > 0 && !selected) {
      const top = hotspots.find((h) => h.riskLevel === 'CAO') || hotspots[0];
      setSelected(top);
    }
  }, [hotspots]);

  const openGoogleMapsDirections = (item: HotspotItem) => {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${item.lat},${item.lng}&travelmode=driving`;
    Linking.openURL(url).catch(() => {});
  };

  const openGoogleMapsPlace = (item: HotspotItem) => {
    const url = `https://www.google.com/maps/search/?api=1&query=${item.lat},${item.lng}`;
    Linking.openURL(url).catch(() => {});
  };

  const buildGoogleMapEmbedUrl = (item: HotspotItem) => {
    const mapType = satellite ? 'k' : 'm';
    return `https://maps.google.com/maps?q=${item.lat},${item.lng}&hl=vi&z=16&t=${mapType}&output=embed`;
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.headerRow}>
        <Text style={styles.heading}>Bản đồ Google Maps — KCN Bắc Đồng Phú</Text>
        {Platform.OS === 'web' ? (
          <Pressable
            style={[styles.modeBtn, satellite && styles.modeBtnActive]}
            onPress={() => setSatellite((v) => !v)}
          >
            <Ionicons
              name={satellite ? 'earth' : 'map-outline'}
              size={14}
              color={satellite ? COLORS.white : COLORS.primary}
            />
            <Text style={[styles.modeBtnText, satellite && { color: COLORS.white }]}>
              {satellite ? 'Vệ tinh' : 'Đường phố'}
            </Text>
          </Pressable>
        ) : null}
      </View>

      {/* Nhung Google Maps truc tiep (mien phi, khong can API key, co che do Ve tinh KCN) */}
      {Platform.OS === 'web' && selected ? (
        <View style={styles.mapFrameWrap}>
          <iframe
            title="Google Maps KCN Bắc Đồng Phú"
            src={buildGoogleMapEmbedUrl(selected)}
            style={{ width: '100%', height: 250, border: 0 }}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
          <View style={styles.mapCaption}>
            <Ionicons name="location" size={16} color={COLORS.accent} />
            <Text style={styles.mapCaptionText} numberOfLines={1}>
              {selected.name}
            </Text>
            <Pressable onPress={() => openGoogleMapsDirections(selected)}>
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
            <View style={styles.btnRow}>
              <Pressable
                style={({ pressed }) => [styles.mapBtn, pressed && { opacity: 0.8 }]}
                onPress={() => openGoogleMapsDirections(h)}
              >
                <Ionicons name="navigate" size={15} color={COLORS.white} />
                <Text style={styles.mapBtnPrimaryText}>Chỉ đường Google Maps</Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [styles.mapBtnSoft, pressed && { opacity: 0.8 }]}
                onPress={() => openGoogleMapsPlace(h)}
              >
                <Ionicons name="open-outline" size={15} color={COLORS.primary} />
                <Text style={styles.mapBtnText}>Mở bản đồ</Text>
              </Pressable>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  heading: { fontSize: 15, fontWeight: '800', color: COLORS.primary, flex: 1 },
  modeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 18,
  },
  modeBtnActive: { backgroundColor: COLORS.primary },
  modeBtnText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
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
  btnRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  mapBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 9,
  },
  mapBtnPrimaryText: { fontSize: 12.5, fontWeight: '700', color: COLORS.white },
  mapBtnSoft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.primarySoft,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 9,
  },
  mapBtnText: { fontSize: 12.5, fontWeight: '700', color: COLORS.primary },
});
