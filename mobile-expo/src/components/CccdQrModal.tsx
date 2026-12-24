import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CccdQrData, parseVietnameseCccdQr, SAMPLE_CCCD_QR_DEMO } from '@/lib/cccdQr';
import { decodeQrFromImageData, decodeQrFromPhotoFile } from '@/lib/qrImageDecoder';
import { COLORS } from '@/theme';

interface Props {
  visible: boolean;
  onClose: () => void;
  onParsed: (data: CccdQrData) => void;
}

/**
 * Ban Web / iPhone Safari PWA:
 * - Su dung ZXing (HybridBinarizer + TRY_HARDER) + cat 6 vung do phan giai cao + tang tuong phan
 *   giup bat ma QR nho day dac tren the CCCD gan chip nhay hon gap nhieu lan.
 * - 100% xu ly cuc bo tren thiet bi, khong gui anh the len may chu.
 */
export function CccdQrModal({ visible, onClose, onParsed }: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [decodingPhoto, setDecodingPhoto] = useState(false);
  const [showManual, setShowManual] = useState(false);
  const [rawQr, setRawQr] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setError(null);
      setCameraError(null);
      setShowManual(false);
      setDecodingPhoto(false);
      startLiveCamera();
    } else {
      stopCamera();
    }
    return () => stopCamera();
  }, [visible]);

  const stopCamera = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const handleDecodedString = (text: string) => {
    const parsed = parseVietnameseCccdQr(text);
    if (!parsed) {
      setError('Đã đọc được mã QR nhưng không phải định dạng chuẩn của thẻ CCCD gắn chip.');
      return false;
    }
    stopCamera();
    setRawQr('');
    setError(null);
    onParsed(parsed);
    onClose();
    return true;
  };

  const startLiveCamera = async () => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        'Mở trên HTTP nội bộ nên Safari dùng chế độ chụp ảnh trực tiếp. Khi chạy HTTPS camera sẽ quét liên tục tự động.'
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      setCameraError(null);

      setTimeout(() => {
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        video.setAttribute('playsinline', 'true');
        video.play().catch(() => {});

        timerRef.current = setInterval(() => {
          scanVideoFrame();
        }, 200);
      }, 100);
    } catch {
      setCameraError(
        'Chưa bật được luồng camera trực tiếp. Hãy bấm nút chụp ảnh bên dưới để quét ngay bằng camera iPhone.'
      );
    }
  };

  const scanVideoFrame = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.readyState < 2 || video.videoWidth === 0) return;

    const vw = video.videoWidth;
    const vh = video.videoHeight;
    // Cat vung trung tam do phan giai cao giup doc QR nho tren CCCD nhanh
    const cw = Math.round(vw * 0.72);
    const ch = Math.round(vh * 0.72);
    const sx = Math.round((vw - cw) / 2);
    const sy = Math.round((vh - ch) / 2);

    const maxW = 900;
    const scale = Math.min(1, maxW / Math.max(cw, ch));
    const dw = Math.round(cw * scale);
    const dh = Math.round(ch * scale);

    canvas.width = dw;
    canvas.height = dh;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    ctx.drawImage(video, sx, sy, cw, ch, 0, 0, dw, dh);
    const imgData = ctx.getImageData(0, 0, dw, dh);
    const decoded = decodeQrFromImageData(imgData, false);
    if (decoded) {
      handleDecodedString(decoded);
    }
  };

  const handlePhotoFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setError(null);
    setDecodingPhoto(true);
    try {
      const decoded = await decodeQrFromPhotoFile(file);
      if (decoded) {
        handleDecodedString(decoded);
      } else {
        setError(
          'Chưa đọc được mã QR trong ảnh. Mẹo: đưa camera lại gần góc mã QR (cách ~10–15cm), nghiêng nhẹ thẻ tránh bóng đèn chói rồi chụp lại.'
        );
      }
    } catch {
      setError('Không đọc được tệp ảnh đã chụp.');
    } finally {
      setDecodingPhoto(false);
    }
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
              <Text style={styles.sub}>Bộ giải mã ZXing cục bộ 100%, không gửi ảnh lên mạng</Text>
            </View>
            <Pressable
              onPress={() => {
                stopCamera();
                onClose();
              }}
              hitSlop={8}
            >
              <Ionicons name="close" size={22} color={COLORS.textMuted} />
            </Pressable>
          </View>

          {cameraActive && !showManual ? (
            <View style={styles.cameraBox}>
              <video
                ref={videoRef}
                muted
                playsInline
                style={{ width: '100%', height: 240, objectFit: 'cover', display: 'block' }}
              />
              <View style={styles.scanFrameOverlay} pointerEvents="none">
                <View style={styles.scanSquare} />
              </View>
              <Text style={styles.cameraHint}>
                Đưa góc mã QR thẻ CCCD vào giữa khung xanh, tránh ánh đèn lóa
              </Text>
            </View>
          ) : null}

          {cameraError && !showManual ? (
            <View style={styles.noticeBox}>
              <Ionicons name="bulb-outline" size={18} color={COLORS.primary} />
              <Text style={styles.noticeText}>
                Mẹo chụp nhạy 99%: Đưa camera iPhone lại gần góc mã QR cách khoảng 10–15 cm, giữ nét và tránh bóng đèn phản chiếu lên mặt thẻ.
              </Text>
            </View>
          ) : null}

          <canvas ref={canvasRef} style={{ display: 'none' }} />
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handlePhotoFile}
            style={{ display: 'none' }}
          />

          {!showManual ? (
            <Pressable
              style={[styles.captureBtn, decodingPhoto && { opacity: 0.7 }]}
              onPress={() => fileInputRef.current?.click()}
              disabled={decodingPhoto}
            >
              {decodingPhoto ? (
                <>
                  <ActivityIndicator size="small" color={COLORS.white} />
                  <Text style={styles.captureBtnText}>Đang nhận diện mã QR...</Text>
                </>
              ) : (
                <>
                  <Ionicons name="camera" size={19} color={COLORS.white} />
                  <Text style={styles.captureBtnText}>Chụp cận cảnh mã QR bằng Camera</Text>
                </>
              )}
            </Pressable>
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
                onChangeText={(t) => {
                  setRawQr(t);
                  setError(null);
                }}
                placeholder="079095001234||Họ tên|15081995|Nam|Địa chỉ|10052022"
                placeholderTextColor={COLORS.textLight}
                multiline
              />
              <View style={styles.actions}>
                <Pressable style={styles.sampleBtn} onPress={() => setRawQr(SAMPLE_CCCD_QR_DEMO)}>
                  <Text style={styles.sampleText}>Điền thẻ mẫu</Text>
                </Pressable>
                <Pressable style={styles.primaryBtn} onPress={() => handleDecodedString(rawQr)}>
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
    backgroundColor: 'rgba(15,41,66,0.6)',
    justifyContent: 'center',
    padding: 16,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 18,
    maxWidth: 460,
    width: '100%',
    alignSelf: 'center',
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
  cameraBox: {
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#000',
    position: 'relative',
  },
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
    backgroundColor: 'transparent',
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
  noticeBox: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: COLORS.primarySoft,
    padding: 12,
    borderRadius: 11,
  },
  noticeText: { flex: 1, fontSize: 12.5, color: COLORS.primary, lineHeight: 18 },
  captureBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingVertical: 13,
    borderRadius: 12,
  },
  captureBtnText: { color: COLORS.white, fontSize: 14.5, fontWeight: '700' },
  err: { color: COLORS.accent, fontSize: 12.5, fontWeight: '600', lineHeight: 18 },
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
