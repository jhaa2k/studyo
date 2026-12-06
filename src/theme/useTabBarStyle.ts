import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';

export function useTabBarStyle() {
  const { theme } = useApp();
  const insets = useSafeAreaInsets();
  return useMemo(
    () => ({
      backgroundColor: theme.card,
      borderTopColor: theme.border,
      borderTopWidth: StyleSheet.hairlineWidth,
      height: 60 + insets.bottom,
      paddingBottom: insets.bottom > 0 ? insets.bottom : 8,
      paddingTop: 8,
    }),
    [theme, insets.bottom]
  );
}
