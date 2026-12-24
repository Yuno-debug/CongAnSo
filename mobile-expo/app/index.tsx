import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { IosInstallBanner } from '@/components/IosInstallBanner';
import { useAuth } from '@/context/AuthContext';
import { getApiBaseUrl, setApiBaseUrl } from '@/lib/api';
import { COLORS, SHADOW } from '@/theme';

export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [serverModal, setServerModal] = useState(false);
  const [apiInput, setApiInput] = useState(getApiBaseUrl());

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <IosInstallBanner />

      <View style={styles.hero}>
        <View style={styles.heroHeaderRow}>
          <View style={styles.emblem}>
            <Ionicons name="shield-checkmark" size={26} color="#FDE047" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroBadge}>CỔNG DỊCH VỤ SỐ CẤP XÃ</Text>
            <Text style={styles.heroTitle}>Công an xã số</Text>
          </View>
          <Pressable
            style={({ pressed }) => [styles.settingsBtn, pressed && { opacity: 0.7 }]}
            onPress={() => setServerModal(true)}
            hitSlop={8}
            accessibilityLabel="Cài đặt máy chủ"
          >
            <Ionicons name="settings-outline" size={20} color="#CBD5E1" />
          </Pressable>
        </View>

        <Text style={styles.heroSub}>
          Hỗ trợ Nhân dân tra cứu thủ tục, phản ánh an ninh trật tự nhanh chóng và hiện đại hóa công tác quản lý địa bàn.
        </Text>

        <View style={styles.trustRow}>
          <View style={styles.trustItem}>
            <Ionicons name="lock-closed-outline" size={14} color="#86EFAC" />
            <Text style={styles.trustText}>Bảo mật dữ liệu cá nhân</Text>
          </View>
          <View style={styles.trustDot} />
          <View style={styles.trustItem}>
            <Ionicons name="flash-outline" size={14} color="#FDE047" />
            <Text style={styles.trustText}>Phản hồi 24/7</Text>
          </View>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Tiện ích cho Nhân dân</Text>

      <View style={styles.cardList}>
        <Pressable
          style={({ pressed }) => [styles.actionCard, pressed && styles.cardPressed]}
          onPress={() => router.push('/citizen/assistant')}
        >
          <View style={[styles.iconBox, { backgroundColor: COLORS.primarySoft }]}>
            <Ionicons name="chatbubbles" size={24} color={COLORS.primary} />
          </View>
          <View style={styles.cardBody}>
            <Text style={styles.cardTitle}>Hỏi đáp thủ tục hành chính</Text>
            <Text style={styles.cardDesc}>
              Tra cứu tạm trú, lưu trú, thường trú, VNeID và danh sách giấy tờ cần chuẩn bị
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={COLORS.textLight} />
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.actionCard, pressed && styles.cardPressed]}
          onPress={() => router.push('/citizen/report')}
        >
          <View style={[styles.iconBox, { backgroundColor: COLORS.accentSoft }]}>
            <Ionicons name="megaphone" size={24} color={COLORS.accent} />
          </View>
          <View style={styles.cardBody}>
            <Text style={styles.cardTitle}>Gửi tin báo an ninh trật tự</Text>
            <Text style={styles.cardDesc}>
              Phản ánh sự việc kèm ảnh và vị trí, hỗ trợ gửi ẩn danh an toàn
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={COLORS.textLight} />
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.actionCard, pressed && styles.cardPressed]}
          onPress={() => router.push('/citizen/track')}
        >
          <View style={[styles.iconBox, { backgroundColor: COLORS.successSoft }]}>
            <Ionicons name="document-text-outline" size={24} color={COLORS.success} />
          </View>
          <View style={styles.cardBody}>
            <Text style={styles.cardTitle}>Tra cứu tiến độ xử lý</Text>
            <Text style={styles.cardDesc}>
              Theo dõi tình trạng tiếp nhận và kết quả xác minh theo mã tin báo
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={COLORS.textLight} />
        </Pressable>
      </View>

      <Text style={styles.sectionTitle}>Phân hệ nội bộ</Text>

      <Pressable
        style={({ pressed }) => [styles.officerCard, pressed && styles.cardPressed]}
        onPress={() => router.push(user ? '/officer/dashboard' : '/officer/login')}
      >
        <View style={styles.officerIcon}>
          <Ionicons name="shield" size={24} color="#FDE047" />
        </View>
        <View style={styles.cardBody}>
          <Text style={styles.officerTitle}>
            {user ? `Cán bộ ${user.fullName}` : 'Cổng cán bộ Công an xã'}
          </Text>
          <Text style={styles.officerDesc}>
            Tiếp nhận tin báo địa bàn, tra cứu quy trình pháp luật và lập biên bản điện tử
          </Text>
        </View>
        <Ionicons name="arrow-forward" size={20} color="#FDE047" />
      </Pressable>

      <Modal visible={serverModal} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Kết nối máy chủ</Text>
            <Text style={styles.modalHint}>
              Nhập địa chỉ API Backend khi kiểm thử qua mạng nội bộ hoặc HTTPS.
            </Text>
            <TextInput
              style={styles.input}
              value={apiInput}
              onChangeText={setApiInput}
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="http://192.168.1.x:8080"
            />
            <View style={styles.modalActions}>
              <Pressable style={styles.btnGhost} onPress={() => setServerModal(false)}>
                <Text style={styles.btnGhostText}>Hủy</Text>
              </Pressable>
              <Pressable
                style={styles.btnPrimary}
                onPress={() => {
                  setApiBaseUrl(apiInput.trim());
                  setServerModal(false);
                }}
              >
                <Text style={styles.btnPrimaryText}>Lưu cài đặt</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 36, maxWidth: 620, width: '100%', alignSelf: 'center' },
  hero: {
    backgroundColor: COLORS.primary,
    borderRadius: 18,
    padding: 18,
    marginBottom: 22,
    ...SHADOW,
  },
  heroHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  emblem: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FDE047',
  },
  heroBadge: { color: '#FDE047', fontSize: 10.5, fontWeight: '800', letterSpacing: 0.8 },
  heroTitle: { color: COLORS.white, fontSize: 20, fontWeight: '800', marginTop: 1 },
  settingsBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroSub: { color: '#CBD5E1', fontSize: 13.5, lineHeight: 20, marginTop: 12 },
  trustRow: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.12)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  trustItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  trustText: { color: '#E2E8F0', fontSize: 12, fontWeight: '600' },
  trustDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: '#64748B' },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  cardList: { gap: 11, marginBottom: 22 },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    backgroundColor: COLORS.card,
    borderRadius: 15,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW,
  },
  cardPressed: { opacity: 0.9, transform: [{ scale: 0.99 }] },
  iconBox: {
    width: 46,
    height: 46,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: { flex: 1 },
  cardTitle: { fontSize: 15.5, fontWeight: '700', color: COLORS.text },
  cardDesc: { fontSize: 13, color: COLORS.textMuted, marginTop: 3, lineHeight: 18 },
  officerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    backgroundColor: COLORS.primaryMid,
    borderRadius: 15,
    padding: 16,
    ...SHADOW,
  },
  officerIcon: {
    width: 46,
    height: 46,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  officerTitle: { fontSize: 15.5, fontWeight: '700', color: COLORS.white },
  officerDesc: { fontSize: 12.5, color: '#CBD5E1', marginTop: 3, lineHeight: 18 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,41,66,0.55)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: { backgroundColor: COLORS.white, borderRadius: 16, padding: 20 },
  modalTitle: { fontSize: 17, fontWeight: '800', color: COLORS.text },
  modalHint: { fontSize: 13, color: COLORS.textMuted, marginTop: 4, marginBottom: 14, lineHeight: 18 },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    padding: 12,
    fontSize: 14,
    backgroundColor: COLORS.surface,
  },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 16 },
  btnGhost: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 9 },
  btnGhostText: { color: COLORS.textMuted, fontWeight: '600' },
  btnPrimary: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 9,
  },
  btnPrimaryText: { color: COLORS.white, fontWeight: '700' },
});
