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
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (token && user) {
      router.replace('/officer/dashboard');
    }
  }, [token, user]);

  const handleLogin = async () => {
    Keyboard.dismiss();
    if (!username.trim() || !password.trim() || !otp.trim()) {
      setError('Vui lòng nhập đầy đủ tên đăng nhập, mật khẩu và mã OTP 6 số.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await login(username.trim(), password, otp.trim());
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
          <Text style={styles.orgText}>CÔNG AN THÀNH PHỐ ĐỒNG NAI</Text>
          <Text style={styles.title}>Đồn CA KCN Bắc Đồng Phú</Text>
          <Text style={styles.sub}>Đăng nhập cán bộ bằng tài khoản ngành và mã xác thực hai lớp</Text>
        </View>

        <Text style={styles.label}>Tên đăng nhập</Text>
        <TextInput
          style={styles.input}
          value={username}
          onChangeText={(v) => {
            setUsername(v);
            setError(null);
          }}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="Nhập tài khoản cán bộ"
          placeholderTextColor={COLORS.textLight}
        />

        <Text style={styles.label}>Mật khẩu</Text>
        <View style={styles.passwordWrap}>
          <TextInput
            style={styles.passwordInput}
            value={password}
            onChangeText={(v) => {
              setPassword(v);
              setError(null);
            }}
            secureTextEntry={!showPassword}
            placeholder="Nhập mật khẩu"
            placeholderTextColor={COLORS.textLight}
          />
          <Pressable onPress={() => setShowPassword((v) => !v)} style={styles.eyeBtn} hitSlop={8}>
            <Ionicons
              name={showPassword ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={COLORS.textMuted}
            />
          </Pressable>
        </View>

        <Text style={styles.label}>Mã xác thực 2FA OTP</Text>
        <TextInput
          style={styles.input}
          value={otp}
          onChangeText={(v) => {
            setOtp(v);
            setError(null);
          }}
          keyboardType="number-pad"
          maxLength={6}
          placeholder="Nhập mã xác thực 6 chữ số"
          placeholderTextColor={COLORS.textLight}
        />

        {error ? (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle" size={16} color={COLORS.accent} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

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
            <Text style={styles.loginBtnText}>Đăng nhập hệ thống</Text>
          )}
        </Pressable>

        <View style={styles.securityNote}>
          <Ionicons name="lock-closed-outline" size={15} color={COLORS.textLight} />
          <Text style={styles.securityText}>
            Mọi phiên đăng nhập và truy xuất dữ liệu đều được ghi nhận vào nhật ký truy vết bảo mật.
          </Text>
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
  orgText: { fontSize: 11, fontWeight: '800', color: COLORS.accent, letterSpacing: 0.8, marginTop: 12 },
  title: { fontSize: 19, fontWeight: '800', color: COLORS.primary, marginTop: 2 },
  sub: { fontSize: 12.5, color: COLORS.textMuted, marginTop: 4, textAlign: 'center', lineHeight: 18 },
  label: { fontSize: 13.5, fontWeight: '700', color: COLORS.text, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    color: COLORS.text,
    backgroundColor: COLORS.surface,
    marginBottom: 14,
  },
  passwordWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    backgroundColor: COLORS.surface,
    marginBottom: 14,
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    color: COLORS.text,
  },
  eyeBtn: { paddingHorizontal: 12 },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: COLORS.accentSoft,
    padding: 10,
    borderRadius: 10,
    marginBottom: 12,
  },
  errorText: { flex: 1, color: COLORS.accent, fontWeight: '600', fontSize: 13 },
  loginBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  loginBtnText: { color: COLORS.white, fontSize: 15.5, fontWeight: '700' },
  securityNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginTop: 18,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  securityText: { flex: 1, fontSize: 11.5, color: COLORS.textLight, lineHeight: 16 },
});
