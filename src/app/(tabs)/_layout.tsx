import React from 'react';
import { ColorValue } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../../context/AppContext';
import { useTabBarStyle } from '../../theme/useTabBarStyle';
import { fonts } from '../../theme/theme';
import { IconName } from '../../lib/types';

const icon = (on: IconName, off: IconName) =>
  function TabIcon({ color, focused }: { color: ColorValue; focused: boolean }) {
    return <Ionicons name={focused ? on : off} size={24} color={color as string} />;
  };

export default function TabsLayout() {
  const { theme } = useApp();
  const tabBarStyle = useTabBarStyle();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle,
        tabBarActiveTintColor: theme.accent,
        tabBarInactiveTintColor: theme.sub,
        tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 11 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Today', tabBarIcon: icon('today', 'today-outline') }} />
      <Tabs.Screen name="focus" options={{ title: 'Focus', tabBarIcon: icon('timer', 'timer-outline') }} />
      <Tabs.Screen name="notes" options={{ title: 'Notes', tabBarIcon: icon('bookmarks', 'bookmarks-outline') }} />
      <Tabs.Screen name="habits" options={{ title: 'Progress', tabBarIcon: icon('stats-chart', 'stats-chart-outline') }} />
    </Tabs>
  );
}
