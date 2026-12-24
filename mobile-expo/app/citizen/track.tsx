import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '@/lib/api';
import { formatCategory, formatPriority, formatStatus, formatTimeVi } from '@/lib/labels';
import { COLORS, SHADOW } from '@/theme';

const STEPS = ['Đã tiếp nhận', 'Đang xác minh', 'Đã xử lý'];

export default function TrackReportScreen() {
  const [code, setCode] = useState('TB-2026-0001');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<{
    trackingCode: string;
    category: string;
    title: string;
    areaName: string;
    priority: string;
    status: string;
    officerNote: string;
    createdAt: string;
  } | null>(null);

  const handleTrack = async () => {
    if (!code.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.trackReport(code.trim());
      setData(res);
    } catch (e: unknown) {
      setData(null);
      setError(e instanceof Error ? e.message : 'Không tìm thấy mã tin báo.');
    } finally {
      setLoading(false);
    }
  };

  const statusInfo = data ? formatStatus(data.status) : null;
  const priorityInfo = data ? formatPriority(data.priority) : null;

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.label}>Mã tin báo</Text>
      <View style={styles.row}>
        <TextInput
          style={styles.input}
          value={code}
          onChangeText={setCode}
          autoCapitalize="characters"
          placeholder="Nhập mã, ví dụ TB-2026-0001"
          placeholderTextColor={COLORS.textLight}
        />
        <Pressable
          style={({ pressed }) => [styles.btn, pressed && { opacity: 0.9 }]}
          onPress={handleTrack}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <Text style={styles.btnText}>Tra cứu</Text>
          )}
        </Pressable>
      </View>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      {data && statusInfo && priorityInfo ? (
        <View style={styles.card}>
          <View style={styles.topRow}>
            <Text style={styles.code}>{data.trackingCode}</Text>
            <View style={[styles.badge, { backgroundColor: priorityInfo.bg }]}>
              <Text style={[styles.badgeText, { color: priorityInfo.color }]}>
                {priorityInfo.label}
              </Text>
            </View>
          </View>

          <Text style={styles.title}>{data.title}</Text>
          <Text style={styles.meta}>
            {formatCategory(data.category)} · {data.areaName}
          </Text>
          {data.createdAt ? <Text style={styles.time}>{formatTimeVi(data.createdAt)}</Text> : null}

          {/* Thanh tien do 3 buoc */}
          {statusInfo.step > 0 ? (
            <View style={styles.stepper}>
              {STEPS.map((label, idx) => {
                const active = idx + 1 <= statusInfo.step;
                return (
                  <View key={label} style={styles.stepItem}>
                    <View style={[styles.stepDot, active && styles.stepDotActive]}>
                      <Ionicons
                        name={active ? 'checkmark' : 'ellipse'}
                        size={active ? 13 : 7}
                        color={active ? COLORS.white : COLORS.border}
                      />
                    </View>
                    <Text style={[styles.stepLabel, active && styles.stepLabelActive]}>{label}</Text>
                  </View>
                );
              })}
            </View>
          ) : null}

          <View style={[styles.statusBox, { backgroundColor: statusInfo.bg }]}>
            <Text style={[styles.statusLabel, { color: statusInfo.color }]}>
              Trạng thái: {statusInfo.label}
            </Text>
            <Text style={styles.note}>{data.officerNote}</Text>
          </View>
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, maxWidth: 640, width: '100%', alignSelf: 'center' },
  label: { fontSize: 13.5, fontWeight: '700', color: COLORS.text, marginBottom: 8 },
  row: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  input: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15.5,
    fontWeight: '700',
    color: COLORS.text,
  },
  btn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    borderRadius: 12,
    justifyContent: 'center',
  },
  btnText: { color: COLORS.white, fontWeight: '700', fontSize: 15 },
  errorText: { color: COLORS.accent, fontWeight: '600', marginBottom: 10 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 15,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW,
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  code: { fontSize: 13, fontWeight: '800', color: COLORS.primary },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  badgeText: { fontSize: 12, fontWeight: '700' },
  title: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginTop: 8 },
  meta: { fontSize: 13, color: COLORS.textMuted, marginTop: 4 },
  time: { fontSize: 12, color: COLORS.textLight, marginTop: 2 },
  stepper: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
    marginBottom: 14,
    paddingHorizontal: 6,
  },
  stepItem: { alignItems: 'center', flex: 1, gap: 6 },
  stepDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotActive: { backgroundColor: COLORS.success, borderColor: COLORS.success },
  stepLabel: { fontSize: 11.5, color: COLORS.textLight, fontWeight: '600', textAlign: 'center' },
  stepLabelActive: { color: COLORS.text, fontWeight: '700' },
  statusBox: { padding: 12, borderRadius: 11 },
  statusLabel: { fontSize: 13.5, fontWeight: '800' },
  note: { fontSize: 13.5, color: COLORS.text, marginTop: 4, lineHeight: 20 },
});
