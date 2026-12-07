import React, { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  useFonts, Poppins_400Regular, Poppins_500Medium, Poppins_600SemiBold, Poppins_700Bold,
} from '@expo-google-fonts/poppins';
import { AppProvider, useApp } from '../context/AppContext';
import { TimerProvider } from '../context/TimerContext';
import { prepareNotifications } from '../lib/notifications';

function Shell() {
  const { theme, isDark, ready } = useApp();
  useEffect(() => {
    prepareNotifications().catch(() => {});
  }, []);
  if (!ready) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={theme.primary} />
      </View>
    );
  }
  return (
    <TimerProvider>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.bg } }} />
    </TimerProvider>
  );
}

export default function RootLayout() {
  const [loaded, fontError] = useFonts({ Poppins_400Regular, Poppins_500Medium, Poppins_600SemiBold, Poppins_700Bold });
  if (!loaded && !fontError) return <View style={{ flex: 1, backgroundColor: '#0F1115' }} />;
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
