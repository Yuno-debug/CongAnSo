import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/context/AuthContext';
import { COLORS, SHADOW } from '@/theme';

export default function OfficerLoginScreen() {
  const router = useRouter();
  const { login, token, user } = useAuth();
  const [username, setUsername] = useState('chihuy');
  const [password, setPassword] = useState('Demo@123456');
  const [otp, setOtp] = useState('123456');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Chuyen trang chi sau khi AuthContext da cap nhat xong token & user
  useEffect(() => {
    if (token && user) {
      router.replace('/officer/dashboard');
    }
  }, [token, user]);

  const handleLogin = async () => {
    Keyboard.dismiss();
    if (!username.trim() || !password.trim() || !otp.trim()) {
      setError('Vui lòng nhập đầy đủ thông tin đăng nhập và mã xác thực.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await login(username, password, otp);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Đăng nhập thất bại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.card}>
        <View style={styles.header}>
          <View style={styles.badgeCircle}>
            <Ionicons name="shield-checkmark" size={30} color="#FDE047" />
          </View>
          <Text style={styles.title}>Cổng cán bộ Công an xã</Text>
          <Text style={styles.sub}>Xác thực hai lớp và phân quyền theo địa bàn quản lý</Text>
        </View>

        <Text style={styles.label}>Tên đăng nhập</Text>
        <TextInput
          style={styles.input}
          value={username}
          onChangeText={setUsername}
          autoCapitalize="none"
          placeholder="Nhập tên tài khoản"
          placeholderTextColor={COLORS.textLight}
        />

        <Text style={styles.label}>Mật khẩu</Text>
        <TextInput
          style={styles.input}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          placeholder="Nhập mật khẩu"
          placeholderTextColor={COLORS.textLight}
        />

        <Text style={styles.label}>Mã xác thực OTP</Text>
        <TextInput
          style={styles.input}
          value={otp}
          onChangeText={setOtp}
          keyboardType="number-pad"
          maxLength={6}
          placeholder="Nhập 6 chữ số OTP"
          placeholderTextColor={COLORS.textLight}
        />

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <Pressable
          style={({ pressed }) => [
            styles.loginBtn,
            loading && { opacity: 0.7 },
            pressed && { opacity: 0.9 },
          ]}
          onPress={handleLogin}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <Text style={styles.loginBtnText}>Đăng nhập</Text>
          )}
        </Pressable>

        <View style={styles.divider} />
        <Text style={styles.quickTitle}>Chọn nhanh vai trò trải nghiệm</Text>
        <View style={styles.quickRow}>
          <Pressable
            style={[styles.quickBtn, username === 'chihuy' && styles.quickBtnActive]}
            onPress={() => {
              setUsername('chihuy');
              setPassword('Demo@123456');
              setOtp('123456');
            }}
          >
            <Text style={[styles.quickText, username === 'chihuy' && styles.quickTextActive]}>
              Chỉ huy xã
            </Text>
          </Pressable>
          <Pressable
            style={[styles.quickBtn, username === 'cskv1' && styles.quickBtnActive]}
            onPress={() => {
              setUsername('cskv1');
              setPassword('Demo@123456');
              setOtp('123456');
            }}
          >
            <Text style={[styles.quickText, username === 'cskv1' && styles.quickTextActive]}>
              CSKV Khu phố 1
            </Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, maxWidth: 460, width: '100%', alignSelf: 'center' },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW,
  },
  header: { alignItems: 'center', marginBottom: 20 },
  badgeCircle: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 19, fontWeight: '800', color: COLORS.primary, marginTop: 12 },
  sub: { fontSize: 13, color: COLORS.textMuted, marginTop: 4, textAlign: 'center' },
  label: { fontSize: 13, fontWeight: '700', color: COLORS.text, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    padding: 12,
    fontSize: 15,
    color: COLORS.text,
    backgroundColor: COLORS.surface,
    marginBottom: 13,
  },
  errorText: { color: COLORS.accent, fontWeight: '600', marginBottom: 12, fontSize: 13 },
  loginBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  loginBtnText: { color: COLORS.white, fontSize: 15.5, fontWeight: '700' },
  divider: { height: 1, backgroundColor: COLORS.border, marginVertical: 18 },
  quickTitle: { fontSize: 12, fontWeight: '600', color: COLORS.textLight, textAlign: 'center', marginBottom: 10 },
  quickRow: { flexDirection: 'row', gap: 10 },
  quickBtn: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  quickBtnActive: { backgroundColor: COLORS.primarySoft, borderColor: COLORS.primary },
  quickText: { fontSize: 13, fontWeight: '700', color: COLORS.textMuted },
  quickTextActive: { color: COLORS.primary },
});
