import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { CccdQrData, parseVietnameseCccdQr, SAMPLE_CCCD_QR_DEMO } from '@/lib/cccdQr';
import { COLORS } from '@/theme';

interface Props {
  visible: boolean;
  onClose: () => void;
  onParsed: (data: CccdQrData) => void;
}

/**
 * Ban Native (Android APK / Expo Go):
 * Mo Camera sau quet truc tiep ma QR the CCCD gan chip bang expo-camera.
 * Giai ma 100% cuc bo tren dien thoai, khong gui anh the ra ben ngoai.
 */
export function CccdQrModal({ visible, onClose, onParsed }: Props) {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [showManual, setShowManual] = useState(false);
  const [rawQr, setRawQr] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setScanned(false);
      setError(null);
      setShowManual(false);
      if (permission && !permission.granted) {
        requestPermission().catch(() => {});
      }
    }
  }, [visible]);

  const handleDecoded = (text: string) => {
    const parsed = parseVietnameseCccdQr(text);
    if (!parsed) {
      setError('Mã QR vừa quét không phải định dạng chuẩn thẻ CCCD gắn chip.');
      setTimeout(() => setScanned(false), 1200);
      return;
    }
    setRawQr('');
    setError(null);
    onParsed(parsed);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.header}>
            <View style={styles.iconWrap}>
              <Ionicons name="qr-code-outline" size={22} color={COLORS.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>Quét mã QR thẻ CCCD</Text>
              <Text style={styles.sub}>Giải mã 100% trên thiết bị, không tải ảnh lên mạng</Text>
            </View>
            <Pressable onPress={onClose} hitSlop={8}>
              <Ionicons name="close" size={22} color={COLORS.textMuted} />
            </Pressable>
          </View>

          {!showManual ? (
            permission?.granted ? (
              <View style={styles.cameraBox}>
                <CameraView
                  style={styles.camera}
                  facing="back"
                  barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                  onBarcodeScanned={({ data }) => {
                    if (scanned || !data) return;
                    setScanned(true);
                    handleDecoded(data);
                  }}
                />
                <View style={styles.scanFrameOverlay} pointerEvents="none">
                  <View style={styles.scanSquare} />
                </View>
                <Text style={styles.cameraHint}>
                  Đưa góc mã QR trên mặt trước thẻ CCCD vào giữa khung xanh
                </Text>
              </View>
            ) : (
              <View style={styles.permBox}>
                <Text style={styles.permText}>
                  Ứng dụng cần quyền sử dụng Camera để quét mã QR trên thẻ CCCD.
                </Text>
                <Pressable style={styles.primaryBtn} onPress={() => requestPermission()}>
                  <Text style={styles.primaryText}>Cấp quyền Camera</Text>
                </Pressable>
              </View>
            )
          ) : null}

          {error ? <Text style={styles.err}>{error}</Text> : null}

          <Pressable
            style={styles.toggleRow}
            onPress={() => {
              setShowManual((v) => !v);
              setError(null);
            }}
          >
            <Text style={styles.toggleText}>
              {showManual ? 'Quay lại quét bằng Camera' : 'Nhập chuỗi QR hoặc dùng thẻ mẫu'}
            </Text>
          </Pressable>

          {showManual ? (
            <View style={{ gap: 8 }}>
              <TextInput
                style={styles.input}
                value={rawQr}
                onChangeText={setRawQr}
                placeholder="079095001234||Họ tên|15081995|Nam|Địa chỉ|10052022"
                placeholderTextColor={COLORS.textLight}
                multiline
              />
              <View style={styles.actions}>
                <Pressable style={styles.sampleBtn} onPress={() => setRawQr(SAMPLE_CCCD_QR_DEMO)}>
                  <Text style={styles.sampleText}>Điền thẻ mẫu</Text>
                </Pressable>
                <Pressable style={styles.primaryBtn} onPress={() => handleDecoded(rawQr)}>
                  <Text style={styles.primaryText}>Áp dụng vào biên bản</Text>
                </Pressable>
              </View>
            </View>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,41,66,0.65)',
    justifyContent: 'center',
    padding: 16,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 18,
    gap: 12,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: 11,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 16, fontWeight: '800', color: COLORS.primary },
  sub: { fontSize: 12, color: COLORS.success, fontWeight: '600', marginTop: 2 },
  cameraBox: { borderRadius: 14, overflow: 'hidden', backgroundColor: '#000', position: 'relative' },
  camera: { width: '100%', height: 260 },
  scanFrameOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanSquare: {
    width: 170,
    height: 170,
    borderWidth: 2.5,
    borderColor: '#4ADE80',
    borderRadius: 16,
  },
  cameraHint: {
    backgroundColor: 'rgba(15,41,66,0.9)',
    color: COLORS.white,
    fontSize: 12.5,
    fontWeight: '600',
    textAlign: 'center',
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  permBox: {
    backgroundColor: COLORS.primarySoft,
    padding: 14,
    borderRadius: 12,
    gap: 10,
    alignItems: 'center',
  },
  permText: { fontSize: 13, color: COLORS.primary, textAlign: 'center' },
  err: { color: COLORS.accent, fontSize: 12.5, fontWeight: '600' },
  toggleRow: { alignItems: 'center', paddingVertical: 4 },
  toggleText: { fontSize: 12.5, fontWeight: '700', color: COLORS.textMuted },
  input: {
    minHeight: 78,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    padding: 11,
    fontSize: 13,
    backgroundColor: COLORS.surface,
    color: COLORS.text,
    textAlignVertical: 'top',
  },
  actions: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  sampleBtn: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 9,
  },
  sampleText: { fontSize: 12.5, fontWeight: '700', color: COLORS.primary },
  primaryBtn: {
    flex: 1,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  primaryText: { color: COLORS.white, fontWeight: '700' },
});
