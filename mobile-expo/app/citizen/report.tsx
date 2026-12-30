import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { api, AreaItem } from '@/lib/api';
import { detectSmartLocation } from '@/lib/geo';
import { formatGeoStatus, formatPriority } from '@/lib/labels';
import { COLORS, SHADOW } from '@/theme';

const CATEGORIES = [
  { key: 'AN_NINH_TRAT_TU', label: 'Gây rối & Đánh nhau' },
  { key: 'CU_TRU', label: 'Lưu trú & Nhà trọ' },
  { key: 'LUA_DAO', label: 'Lừa đảo & Trộm cắp' },
  { key: 'KHAC', label: 'Phản ánh khác' },
];

interface PickedPhoto {
  uri: string;
  name: string;
  mimeType: string;
  file?: File;
}

export default function CitizenReportScreen() {
  const [areas, setAreas] = useState<AreaItem[]>([]);
  const [category, setCategory] = useState('AN_NINH_TRAT_TU');
  const [areaId, setAreaId] = useState<number>(1);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [anonymous, setAnonymous] = useState(true);
  const [reporterName, setReporterName] = useState('');
  const [reporterPhone, setReporterPhone] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locationAddress, setLocationAddress] = useState('');
  const [geoPreview, setGeoPreview] = useState<{ status: string; km: number | null } | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsNotice, setGpsNotice] = useState<string | null>(null);
  const [photo, setPhoto] = useState<PickedPhoto | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<{
    trackingCode: string;
    priority: string;
    message: string;
    aiSummary: string;
    exifStripped?: boolean;
  } | null>(null);

  useEffect(() => {
    api
      .getAreas()
      .then((list) => {
        setAreas(list);
        if (list.length > 0) setAreaId(list[0].id);
      })
      .catch(() => {});
  }, []);

  const handleSmartGps = async () => {
    setError(null);
    setGpsNotice(null);
    setGpsLoading(true);
    try {
      const smart = await detectSmartLocation();
      setCoords({ lat: smart.lat, lng: smart.lng });
      setLocationAddress(smart.address);
      setGeoPreview({ status: smart.geoStatus, km: smart.communeDistanceKm });
      if (smart.nearestArea) {
        setAreaId(smart.nearestArea.id);
      }
    } catch (e: unknown) {
      setGpsNotice(
        e instanceof Error
          ? e.message
          : 'Không lấy được vị trí GPS. Bạn vẫn có thể chọn khu vực và nhập địa chỉ cụ thể.'
      );
    } finally {
      setGpsLoading(false);
    }
  };

  const handlePinSelectedArea = () => {
    const selected = areas.find((a) => a.id === areaId);
    if (!selected) return;
    setCoords({ lat: selected.centerLat, lng: selected.centerLng });
    setLocationAddress(selected.name);
    setGeoPreview({ status: 'TRONG_DIA_BAN', km: 0 });
    setGpsNotice(null);
  };

  const handlePickPhoto = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.75,
    });
    if (!res.canceled && res.assets[0]) {
      const asset = res.assets[0];
      setPhoto({
        uri: asset.uri,
        name: asset.fileName || 'hien-truong.jpg',
        mimeType: asset.mimeType || 'image/jpeg',
        file: (asset as unknown as { file?: File }).file,
      });
    }
  };

  const handleSubmit = async () => {
    if (!title.trim() || !description.trim()) {
      setError('Vui lòng nhập đầy đủ tiêu đề và nội dung sự việc.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = photo
        ? await api.submitReportWithPhoto(
            {
              category,
              areaId,
              title: title.trim(),
              description: description.trim(),
              anonymous,
              reporterName: anonymous ? '' : reporterName.trim(),
              reporterPhone: anonymous ? '' : reporterPhone.trim(),
              latitude: coords?.lat,
              longitude: coords?.lng,
              locationAddress: locationAddress.trim(),
            },
            photo
          )
        : await api.submitReport({
            category,
            areaId,
            title: title.trim(),
            description: description.trim(),
            anonymous,
            reporterName: anonymous ? null : reporterName.trim(),
            reporterPhone: anonymous ? null : reporterPhone.trim(),
            latitude: coords?.lat ?? null,
            longitude: coords?.lng ?? null,
            locationAddress: locationAddress.trim() || null,
          });
      setSubmitted(res);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Gửi tin báo thất bại.');
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    const pInfo = formatPriority(submitted.priority);
    const isUrgent = submitted.priority === 'KHAN_CAP';
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <View style={[styles.successCard, isUrgent && { borderColor: COLORS.accent }]}>
          <View
            style={[
              styles.successIconWrap,
              { backgroundColor: isUrgent ? COLORS.accentSoft : COLORS.successSoft },
            ]}
          >
            <Ionicons
              name={isUrgent ? 'warning' : 'checkmark-circle'}
              size={40}
              color={isUrgent ? COLORS.accent : COLORS.success}
            />
          </View>
          <Text style={styles.successTitle}>Tiếp nhận tin báo thành công</Text>
          <View style={styles.trackingBox}>
            <Text style={styles.trackingLabel}>Mã tra cứu của bạn</Text>
            <Text style={styles.trackingCode}>{submitted.trackingCode}</Text>
          </View>
          <Text style={styles.successMsg}>{submitted.message}</Text>

          <View style={styles.summaryBox}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Mức độ phân loại</Text>
              <View style={[styles.badge, { backgroundColor: pInfo.bg }]}>
                <Text style={[styles.badgeText, { color: pInfo.color }]}>{pInfo.label}</Text>
              </View>
            </View>
            <Text style={styles.summaryText}>{submitted.aiSummary}</Text>
            {submitted.exifStripped ? (
              <View style={styles.exifRow}>
                <Ionicons name="shield-checkmark" size={14} color={COLORS.success} />
                <Text style={styles.exifText}>Ảnh đính kèm đã được làm sạch siêu dữ liệu thiết bị</Text>
              </View>
            ) : null}
          </View>

          <Pressable
            style={styles.submitBtn}
            onPress={() => {
              setSubmitted(null);
              setTitle('');
              setDescription('');
              setPhoto(null);
            }}
          >
            <Text style={styles.submitBtnText}>Gửi tin báo mới</Text>
          </Pressable>
        </View>
      </ScrollView>
    );
  }

  const geoInfo = geoPreview ? formatGeoStatus(geoPreview.status, geoPreview.km) : null;

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.label}>Loại sự việc</Text>
      <View style={styles.chipsWrap}>
        {CATEGORIES.map((c) => (
          <Pressable
            key={c.key}
            style={[styles.chip, category === c.key && styles.chipActive]}
            onPress={() => setCategory(c.key)}
          >
            <Text style={[styles.chipText, category === c.key && styles.chipTextActive]}>
              {c.label}
            </Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.label}>Khu vực xảy ra</Text>
      <View style={styles.chipsWrap}>
        {areas.map((a) => (
          <Pressable
            key={a.id}
            style={[styles.chip, areaId === a.id && styles.chipActive]}
            onPress={() => setAreaId(a.id)}
          >
            <Text style={[styles.chipText, areaId === a.id && styles.chipTextActive]}>
              {a.name}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.toolRow}>
        <Pressable
          style={[styles.toolBtn, coords && styles.toolBtnActive]}
          onPress={handleSmartGps}
          disabled={gpsLoading}
        >
          {gpsLoading ? (
            <ActivityIndicator size="small" color={COLORS.primary} />
          ) : (
            <Ionicons
              name="locate-outline"
              size={18}
              color={coords ? COLORS.success : COLORS.primary}
            />
          )}
          <Text style={[styles.toolBtnText, coords && { color: COLORS.success }]}>
            {coords ? 'Đã định vị GPS' : 'Tự động định vị'}
          </Text>
        </Pressable>

        <Pressable
          style={[styles.toolBtn, photo && styles.toolBtnActive]}
          onPress={handlePickPhoto}
        >
          <Ionicons
            name="camera-outline"
            size={18}
            color={photo ? COLORS.success : COLORS.primary}
          />
          <Text style={[styles.toolBtnText, photo && { color: COLORS.success }]}>
            {photo ? 'Đổi hình ảnh' : 'Đính kèm ảnh'}
          </Text>
        </Pressable>
      </View>

      {gpsNotice ? (
        <View style={styles.gpsWarnBox}>
          <Text style={styles.gpsWarnText}>{gpsNotice}</Text>
          <Pressable style={styles.pinAreaBtn} onPress={handlePinSelectedArea}>
            <Ionicons name="pin-outline" size={15} color={COLORS.primary} />
            <Text style={styles.pinAreaBtnText}>Ghim tạm theo khu vực đang chọn</Text>
          </Pressable>
        </View>
      ) : null}

      {locationAddress || geoInfo ? (
        <View style={styles.geoCard}>
          <View style={styles.geoHeader}>
            <Ionicons name="location" size={16} color={COLORS.primary} />
            <Text style={styles.geoAddress} numberOfLines={2}>
              {locationAddress || 'Đã gắn tọa độ GPS'}
            </Text>
          </View>
          <View style={styles.geoFooterRow}>
            {geoInfo ? (
              <View style={[styles.badge, { backgroundColor: geoInfo.bg }]}>
                <Text style={[styles.badgeText, { color: geoInfo.color }]}>{geoInfo.label}</Text>
              </View>
            ) : null}
            {coords ? (
              <Pressable
                style={styles.mapLinkBtn}
                onPress={() =>
                  Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${coords.lat},${coords.lng}`)
                }
              >
                <Ionicons name="map-outline" size={14} color={COLORS.primary} />
                <Text style={styles.mapLinkText}>Xem Google Maps</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      ) : null}

      <Text style={styles.label}>Địa chỉ / Điểm mốc cụ thể</Text>
      <TextInput
        style={styles.input}
        value={locationAddress}
        onChangeText={setLocationAddress}
        placeholder="VD: Cổng công ty, Lô A3, Đường N4, Khu A..."
        placeholderTextColor={COLORS.textLight}
      />

      <Text style={styles.label}>Tiêu đề sự việc</Text>
      <TextInput
        style={styles.input}
        value={title}
        onChangeText={setTitle}
        placeholder="Mô tả ngắn gọn tình huống đang xảy ra"
        placeholderTextColor={COLORS.textLight}
      />

      <Text style={styles.label}>Nội dung chi tiết</Text>
      <TextInput
        style={[styles.input, { minHeight: 105, textAlignVertical: 'top' }]}
        value={description}
        onChangeText={setDescription}
        placeholder="Thời gian, địa chỉ cụ thể, đặc điểm nhận dạng..."
        placeholderTextColor={COLORS.textLight}
        multiline
      />

      {photo ? (
        <View style={styles.photoPreviewRow}>
          <Image source={{ uri: photo.uri }} style={styles.thumb} />
          <View style={{ flex: 1 }}>
            <Text style={styles.photoName} numberOfLines={1}>
              {photo.name}
            </Text>
            <Text style={styles.photoSub}>Tự động làm sạch siêu dữ liệu thiết bị khi tải lên</Text>
          </View>
          <Pressable onPress={() => setPhoto(null)} hitSlop={8}>
            <Ionicons name="close-circle" size={22} color={COLORS.textLight} />
          </Pressable>
        </View>
      ) : null}

      <View style={styles.anonBox}>
        <View style={{ flex: 1 }}>
          <Text style={styles.anonTitle}>Gửi tin báo ẩn danh</Text>
          <Text style={styles.anonSub}>
            Bảo mật danh tính người tố giác, không lưu họ tên và số điện thoại.
          </Text>
        </View>
        <Switch value={anonymous} onValueChange={setAnonymous} trackColor={{ true: COLORS.success }} />
      </View>

      {!anonymous ? (
        <View style={{ gap: 10, marginBottom: 12 }}>
          <TextInput
            style={styles.input}
            value={reporterName}
            onChangeText={setReporterName}
            placeholder="Họ và tên người phản ánh"
            placeholderTextColor={COLORS.textLight}
          />
          <TextInput
            style={styles.input}
            value={reporterPhone}
            onChangeText={setReporterPhone}
            placeholder="Số điện thoại liên hệ"
            placeholderTextColor={COLORS.textLight}
            keyboardType="phone-pad"
          />
        </View>
      ) : null}

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <Pressable
        style={({ pressed }) => [
          styles.submitBtn,
          loading && { opacity: 0.6 },
          pressed && { opacity: 0.9 },
        ]}
        onPress={handleSubmit}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color={COLORS.white} />
        ) : (
          <Text style={styles.submitBtnText}>Gửi tin báo đến Đồn CA KCN</Text>
        )}
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 40, maxWidth: 640, width: '100%', alignSelf: 'center' },
  label: { fontSize: 13.5, fontWeight: '700', color: COLORS.text, marginBottom: 7, marginTop: 4 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14, width: '100%' },
  chip: {
    maxWidth: '100%',
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontSize: 13, fontWeight: '600', color: COLORS.text, flexShrink: 1, lineHeight: 18 },
  chipTextActive: { color: COLORS.white },
  input: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    color: COLORS.text,
    marginBottom: 12,
  },
  toolRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  toolBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.primarySoft,
    paddingVertical: 11,
    borderRadius: 11,
  },
  toolBtnActive: { backgroundColor: COLORS.successSoft },
  toolBtnText: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  geoCard: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 11,
    marginBottom: 14,
    gap: 8,
  },
  geoHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  geoAddress: { flex: 1, fontSize: 13, color: COLORS.text, fontWeight: '600' },
  geoFooterRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  mapLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  mapLinkText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  gpsWarnBox: {
    backgroundColor: COLORS.goldSoft,
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
    gap: 8,
  },
  gpsWarnText: { fontSize: 12.5, color: '#92400E', lineHeight: 18, fontWeight: '600' },
  pinAreaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    backgroundColor: COLORS.white,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 8,
  },
  pinAreaBtnText: { fontSize: 12.5, fontWeight: '700', color: COLORS.primary },
  photoPreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 10,
    marginBottom: 14,
  },
  thumb: { width: 48, height: 48, borderRadius: 8, backgroundColor: COLORS.surface },
  photoName: { fontSize: 13, fontWeight: '700', color: COLORS.text },
  photoSub: { fontSize: 11.5, color: COLORS.success, marginTop: 2 },
  anonBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.successSoft,
    borderRadius: 12,
    padding: 13,
    marginBottom: 14,
  },
  anonTitle: { fontSize: 14, fontWeight: '700', color: COLORS.success },
  anonSub: { fontSize: 12, color: COLORS.textMuted, marginTop: 2, lineHeight: 17 },
  errorText: { color: COLORS.accent, fontWeight: '600', marginBottom: 10, fontSize: 13.5 },
  submitBtn: {
    backgroundColor: COLORS.accent,
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 4,
    width: '100%',
  },
  submitBtnText: { color: COLORS.white, fontSize: 15.5, fontWeight: '700' },
  successCard: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.success,
    ...SHADOW,
  },
  successIconWrap: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successTitle: { fontSize: 19, fontWeight: '800', color: COLORS.text, marginTop: 12 },
  trackingBox: {
    marginTop: 12,
    backgroundColor: COLORS.goldSoft,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
  },
  trackingLabel: { fontSize: 11.5, color: COLORS.gold, fontWeight: '600' },
  trackingCode: { fontSize: 19, fontWeight: '800', color: '#92400E', marginTop: 2 },
  successMsg: { textAlign: 'center', fontSize: 13.5, color: COLORS.textMuted, marginTop: 12, lineHeight: 20 },
  summaryBox: {
    width: '100%',
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 13,
    marginTop: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  summaryLabel: { fontSize: 12.5, fontWeight: '700', color: COLORS.textMuted },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  badgeText: { fontSize: 12, fontWeight: '700' },
  summaryText: { fontSize: 13.5, color: COLORS.text, lineHeight: 19 },
  exifRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 },
  exifText: { fontSize: 12, color: COLORS.success, fontWeight: '600' },
});
