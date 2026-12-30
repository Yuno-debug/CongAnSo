import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '@/context/AuthContext';
import { COLORS } from '@/theme';

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Đã xảy ra lỗi hiển thị.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.errWrap}>
          <Text style={styles.errTitle}>Ứng dụng cần tải lại</Text>
          <Text style={styles.errMsg}>{this.state.message}</Text>
          <Pressable
            style={styles.errBtn}
            onPress={() => {
              this.setState({ hasError: false, message: '' });
              if (typeof window !== 'undefined') window.location.reload();
            }}
          >
            <Text style={styles.errBtnText}>Tải lại ngay</Text>
          </Pressable>
        </View>
      );
    }
    return this.props.children;
  }
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppErrorBoundary>
        <AuthProvider>
          <StatusBar style="light" />
          <Stack
            screenOptions={{
              headerStyle: { backgroundColor: COLORS.primary },
              headerTintColor: COLORS.white,
              headerTitleStyle: { fontWeight: '700', fontSize: 17 },
              headerShadowVisible: false,
              contentStyle: { backgroundColor: COLORS.bg },
            }}
          >
            <Stack.Screen name="index" options={{ title: 'Đồn CA KCN Bắc Đồng Phú' }} />
            <Stack.Screen name="citizen/assistant" options={{ title: 'Trợ lý thủ tục hành chính' }} />
            <Stack.Screen name="citizen/report" options={{ title: 'Gửi tin báo an ninh' }} />
            <Stack.Screen name="citizen/track" options={{ title: 'Tra cứu tin báo' }} />
            <Stack.Screen name="officer/login" options={{ title: 'Đăng nhập cán bộ' }} />
            <Stack.Screen name="officer/dashboard" options={{ title: 'Nghiệp vụ Đồn CA KCN' }} />
          </Stack>
        </AuthProvider>
      </AppErrorBoundary>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  errWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: COLORS.bg },
  errTitle: { fontSize: 18, fontWeight: '800', color: COLORS.primary, marginBottom: 8 },
  errMsg: { fontSize: 13.5, color: COLORS.textMuted, textAlign: 'center', marginBottom: 16 },
  errBtn: { backgroundColor: COLORS.primary, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 10 },
  errBtnText: { color: COLORS.white, fontWeight: '700' },
});
