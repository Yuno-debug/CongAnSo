import React, { useEffect, useState } from 'react';
import { Linking, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { IosInstallBanner } from '@/components/IosInstallBanner';
import { useAuth } from '@/context/AuthContext';
import { api, getApiBaseUrl, setApiBaseUrl } from '@/lib/api';
import { COLORS, SHADOW } from '@/theme';

export default function LandingScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [provinceName, setProvinceName] = useState('CÔNG AN THÀNH PHỐ ĐỒNG NAI');
  const [unitName, setUnitName] = useState('ĐỒN CA KCN BẮC ĐỒNG PHÚ');
  const [unitAddress, setUnitAddress] = useState(
    'Đường N4, KCN Bắc Đồng Phú, Khu phố Tân An, Phường Đồng Phú, Thành phố Đồng Nai'
  );
  const [hotline, setHotline] = useState('02713.871.113');
  const [serverModal, setServerModal] = useState(false);
  const [apiInput, setApiInput] = useState(getApiBaseUrl());

  useEffect(() => {
    api
      .getHealthInfo()
      .then((info) => {
        if (info.provinceName) setProvinceName(info.provinceName);
        if (info.unitName) setUnitName(info.unitName);
        if (info.unitAddress) setUnitAddress(info.unitAddress);
        if (info.hotline) setHotline(info.hotline);
      })
      .catch(() => {});
  }, []);

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <IosInstallBanner />

      {/* Hero than thien cho ba con - dung ngay khong can dang nhap */}
      <View style={styles.hero}>
        <View style={styles.heroHeaderRow}>
          <View style={styles.emblem}>
            <Ionicons name="shield-checkmark" size={26} color="#FDE047" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroUnit}>{provinceName}</Text>
            <Text style={styles.heroTitle}>{unitName}</Text>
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
          Cổng hỗ trợ trực tuyến dành cho Nhân dân, công nhân và doanh nghiệp tại KCN Bắc Đồng Phú. Tra cứu thủ tục tạm trú, người nước ngoài và gửi tin báo ANTT ngay không cần đăng nhập.
        </Text>
        <Pressable
          style={styles.addressRow}
          onPress={() =>
            Linking.openURL(
              'https://www.google.com/maps/dir/?api=1&destination=11.47351,106.88268&travelmode=driving'
            ).catch(() => {})
          }
        >
          <Ionicons name="location-outline" size={14} color="#FDE047" />
          <Text style={styles.heroAddress}>{unitAddress}</Text>
        </Pressable>

        {/* Nut hanh dong nhanh noi bat ngay tren Landing Hero */}
        <View style={styles.heroCtaRow}>
          <Pressable
            style={({ pressed }) => [styles.heroPrimaryBtn, pressed && { opacity: 0.9 }]}
            onPress={() => router.push('/citizen/assistant')}
          >
            <Ionicons name="chatbubbles" size={18} color={COLORS.primary} />
            <Text style={styles.heroPrimaryText}>Hỏi thủ tục ngay</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.heroUrgentBtn, pressed && { opacity: 0.9 }]}
            onPress={() => router.push('/citizen/report')}
          >
            <Ionicons name="megaphone" size={18} color={COLORS.white} />
            <Text style={styles.heroUrgentText}>Báo tin ANTT</Text>
          </Pressable>
        </View>

        <View style={styles.trustRow}>
          <View style={styles.trustItem}>
            <Ionicons name="checkmark-circle" size={14} color="#86EFAC" />
            <Text style={styles.trustText}>Không cần đăng nhập</Text>
          </View>
          <View style={styles.trustItem}>
            <Ionicons name="lock-closed" size={14} color="#FDE047" />
            <Text style={styles.trustText}>Hỗ trợ ẩn danh an toàn</Text>
          </View>
        </View>
      </View>

      {/* Luoi 4 dich vu nhan dan - 1 cham la vao dung luon */}
      <Text style={styles.sectionTitle}>Dịch vụ cho Nhân dân</Text>
      <View style={styles.grid2}>
        <Pressable
          style={({ pressed }) => [styles.tileCard, pressed && styles.cardPressed]}
          onPress={() => router.push('/citizen/assistant')}
        >
          <View style={[styles.tileIcon, { backgroundColor: COLORS.primarySoft }]}>
            <Ionicons name="chatbubbles-outline" size={24} color={COLORS.primary} />
          </View>
          <Text style={styles.tileTitle}>Hỏi đáp thủ tục</Text>
          <Text style={styles.tileDesc}>Tạm trú, lưu trú, VNeID, giấy tờ cần mang</Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.tileCard, pressed && styles.cardPressed]}
          onPress={() => router.push('/citizen/report')}
        >
          <View style={[styles.tileIcon, { backgroundColor: COLORS.accentSoft }]}>
            <Ionicons name="alert-circle-outline" size={24} color={COLORS.accent} />
          </View>
          <Text style={styles.tileTitle}>Gửi tin báo ANTT</Text>
          <Text style={styles.tileDesc}>Đính kèm ảnh, vị trí và tùy chọn ẩn danh</Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.tileCard, pressed && styles.cardPressed]}
          onPress={() => router.push('/citizen/track')}
        >
          <View style={[styles.tileIcon, { backgroundColor: COLORS.successSoft }]}>
            <Ionicons name="search-outline" size={24} color={COLORS.success} />
          </View>
          <Text style={styles.tileTitle}>Tra cứu tiến độ</Text>
          <Text style={styles.tileDesc}>Xem kết quả xử lý theo mã tin báo</Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.tileCard, pressed && styles.cardPressed]}
          onPress={() => Linking.openURL(`tel:${hotline}`).catch(() => {})}
        >
          <View style={[styles.tileIcon, { backgroundColor: COLORS.goldSoft }]}>
            <Ionicons name="call-outline" size={24} color={COLORS.gold} />
          </View>
          <Text style={styles.tileTitle}>Gọi trực ban gấp</Text>
          <Text style={styles.tileDesc}>Trực ban Đồn {hotline}</Text>
        </Pressable>
      </View>

      {/* Huong dan nhanh 3 buoc de ba con yen tam su dung */}
      <View style={styles.guideCard}>
        <Text style={styles.guideHeading}>Sử dụng đơn giản trong 3 bước</Text>
        <View style={styles.guideSteps}>
          <View style={styles.guideItem}>
            <View style={styles.stepNum}><Text style={styles.stepNumText}>1</Text></View>
            <Text style={styles.guideText}>Chọn mục cần hỗ trợ ngay bên trên, không cần tạo tài khoản.</Text>
          </View>
          <View style={styles.guideItem}>
            <View style={styles.stepNum}><Text style={styles.stepNumText}>2</Text></View>
            <Text style={styles.guideText}>Hỏi thủ tục hoặc gửi phản ánh kèm ảnh, vị trí khu vực.</Text>
          </View>
          <View style={styles.guideItem}>
            <View style={styles.stepNum}><Text style={styles.stepNumText}>3</Text></View>
            <Text style={styles.guideText}>Nhận hướng dẫn ngay tức thì hoặc lưu mã tra cứu kết quả xử lý.</Text>
          </View>
        </View>
      </View>

      {/* Cong danh rieng cho can bo */}
      <Text style={styles.sectionTitle}>Dành cho cán bộ Đồn Công an KCN</Text>
      <Pressable
        style={({ pressed }) => [styles.officerCard, pressed && styles.cardPressed]}
        onPress={() => router.push(user ? '/officer/dashboard' : '/officer/login')}
      >
        <View style={styles.officerIcon}>
          <Ionicons name="shield" size={23} color="#FDE047" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.officerTitle}>
            {user ? user.fullName : 'Đăng nhập Cổng nghiệp vụ'}
          </Text>
          <Text style={styles.officerDesc}>
            Quản lý tin báo, sổ tay 70 doanh nghiệp KCN, bản đồ điểm nóng và lập biên bản điện tử
          </Text>
        </View>
        <Ionicons name="arrow-forward" size={20} color="#FDE047" />
      </Pressable>

      <Text style={styles.legalNote}>
        Lưu ý: Hành vi cố ý báo thông tin giả, sai sự thật có thể bị xử phạt theo Khoản 3 Điều 7 Nghị định 144/2021/NĐ-CP.
      </Text>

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
              placeholder="http://192.168.0.195:8080"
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
  container: { padding: 16, paddingBottom: 36, maxWidth: 640, width: '100%', alignSelf: 'center' },
  hero: {
    backgroundColor: COLORS.primary,
    borderRadius: 20,
    padding: 18,
    marginBottom: 20,
    ...SHADOW,
  },
  heroHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  emblem: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FDE047',
  },
  heroUnit: { color: '#FDE047', fontSize: 11, fontWeight: '800', letterSpacing: 0.7 },
  heroTitle: { color: COLORS.white, fontSize: 21, fontWeight: '800', marginTop: 1 },
  settingsBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroSub: { color: '#DCE6F1', fontSize: 13.5, lineHeight: 20, marginTop: 12 },
  addressRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 5, marginTop: 8 },
  heroAddress: { flex: 1, color: '#CBD5E1', fontSize: 11.5, lineHeight: 16, textDecorationLine: 'underline' },
  heroCtaRow: { flexDirection: 'row', gap: 10, marginTop: 16 },
  heroPrimaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: COLORS.white,
    paddingVertical: 12,
    borderRadius: 12,
  },
  heroPrimaryText: { color: COLORS.primary, fontSize: 14, fontWeight: '800' },
  heroUrgentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: COLORS.accent,
    paddingVertical: 12,
    borderRadius: 12,
  },
  heroUrgentText: { color: COLORS.white, fontSize: 14, fontWeight: '800' },
  trustRow: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.12)',
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  trustItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  trustText: { color: '#E2E8F0', fontSize: 12, fontWeight: '600' },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  grid2: { flexDirection: 'row', flexWrap: 'wrap', gap: 11, marginBottom: 18 },
  tileCard: {
    width: '48.2%',
    flexGrow: 1,
    backgroundColor: COLORS.card,
    borderRadius: 15,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW,
  },
  cardPressed: { opacity: 0.9, transform: [{ scale: 0.99 }] },
  tileIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  tileTitle: { fontSize: 15, fontWeight: '800', color: COLORS.text },
  tileDesc: { fontSize: 12.5, color: COLORS.textMuted, marginTop: 4, lineHeight: 17 },
  guideCard: {
    backgroundColor: COLORS.card,
    borderRadius: 15,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 20,
  },
  guideHeading: { fontSize: 14.5, fontWeight: '800', color: COLORS.primary, marginBottom: 12 },
  guideSteps: { gap: 10 },
  guideItem: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepNum: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumText: { fontSize: 12.5, fontWeight: '800', color: COLORS.primary },
  guideText: { flex: 1, fontSize: 13, color: COLORS.textMuted, lineHeight: 18 },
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
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  officerTitle: { fontSize: 15.5, fontWeight: '700', color: COLORS.white },
  officerDesc: { fontSize: 12.5, color: '#CBD5E1', marginTop: 3, lineHeight: 18 },
  legalNote: {
    textAlign: 'center',
    fontSize: 11.5,
    color: COLORS.textLight,
    marginTop: 18,
    lineHeight: 17,
    paddingHorizontal: 8,
  },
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
