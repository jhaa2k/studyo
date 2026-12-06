import React from 'react';
import { Platform, Pressable, View } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { Txt } from './ui';
import { fmtDate, fmtTime } from '../lib/time';

type Mode = 'datetime' | 'time';

export function DateTimeField({
  label, value, onChange, mode = 'datetime',
}: { label: string; value: Date; onChange: (d: Date) => void; mode?: Mode }) {
  const { theme, isDark } = useApp();

  if (Platform.OS === 'ios') {
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14 }}>
        <Txt w="medium" size={14} style={{ flex: 1 }}>{label}</Txt>
        <DateTimePicker
          value={value}
          mode={mode}
          display="compact"
          themeVariant={isDark ? 'dark' : 'light'}
          onChange={(_, d) => d && onChange(d)}
        />
      </View>
    );
  }

  const openDate = () =>
    DateTimePickerAndroid.open({
      value, mode: 'date',
      onChange: (e, d) => {
        if (e.type !== 'set' || !d) return;
        const next = new Date(value);
        next.setFullYear(d.getFullYear(), d.getMonth(), d.getDate());
        onChange(next);
      },
    });
  const openTime = () =>
    DateTimePickerAndroid.open({
      value, mode: 'time', is24Hour: false,
      onChange: (e, d) => {
        if (e.type !== 'set' || !d) return;
        const next = new Date(value);
        next.setHours(d.getHours(), d.getMinutes(), 0, 0);
        onChange(next);
      },
    });

  const Btn = ({ icon, text, onPress }: { icon: 'calendar-outline' | 'time-outline'; text: string; onPress: () => void }) => (
    <Pressable
      onPress={onPress}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: theme.cardAlt, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9 }}
    >
      <Ionicons name={icon} size={15} color={theme.primary} />
      <Txt w="medium" size={13}>{text}</Txt>
    </Pressable>
  );

  return (
    <View style={{ marginBottom: 14 }}>
      <Txt w="medium" size={12} color={theme.sub} style={{ marginBottom: 6 }}>{label}</Txt>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {mode === 'datetime' ? <Btn icon="calendar-outline" text={fmtDate(value)} onPress={openDate} /> : null}
        <Btn icon="time-outline" text={fmtTime(value)} onPress={openTime} />
      </View>
    </View>
  );
}
