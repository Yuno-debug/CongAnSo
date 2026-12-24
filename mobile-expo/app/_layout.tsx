import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '@/context/AuthContext';
import { COLORS } from '@/theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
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
          <Stack.Screen name="index" options={{ title: 'Công an xã số' }} />
          <Stack.Screen name="citizen/assistant" options={{ title: 'Trợ lý thủ tục hành chính' }} />
          <Stack.Screen name="citizen/report" options={{ title: 'Gửi tin báo an ninh' }} />
          <Stack.Screen name="citizen/track" options={{ title: 'Tra cứu tin báo' }} />
          <Stack.Screen name="officer/login" options={{ title: 'Đăng nhập cán bộ' }} />
          <Stack.Screen name="officer/dashboard" options={{ title: 'Nghiệp vụ Công an xã' }} />
        </Stack>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
