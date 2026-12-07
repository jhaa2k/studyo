import React from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { paperStyle } from '../theme/pastels';
import { useApp } from '../context/AppContext';
import { Txt } from './ui';
import { Countdown } from '../lib/types';
import { countdownParts, fmtDateTime } from '../lib/time';

function Box({ n, label, background, ink, sub }: { n: number; label: string; background: string; ink: string; sub: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 14, backgroundColor: background }}>
      <Txt w="bold" size={24} color={ink}>{n}</Txt>
      <Txt size={11} color={sub}>{label}</Txt>
    </View>
  );
}

export function CountdownCard({
  item, now, hero, onLongPress,
}: { item: Countdown; now: number; hero?: boolean; onLongPress: () => void }) {
  const { isDark } = useApp();
  const target = new Date(item.targetAt);
  const p = countdownParts(target.getTime(), now);
  const isExam = item.kind === 'exam';
  const tone = isExam ? 'lemon' : 'peach';
  const tint = paperStyle(tone, isDark, hero);
  const tile = paperStyle(tone, isDark);
  const units = [{ n: p.days, label: 'days' }, { n: p.hours, label: 'hours' }, { n: p.minutes, label: 'min' }];

  return (
    <Pressable onLongPress={onLongPress} style={{
      width: hero ? undefined : 230, padding: hero ? 18 : 16, borderRadius: 22,
      backgroundColor: tint.surface, borderWidth: 1, borderColor: tint.border,
    }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
        <Ionicons name={isExam ? 'school' : 'document-text'} size={16} color={tint.accent} />
        <Txt w="semibold" size={12} color={tint.accent}>{isExam ? 'EXAM' : 'ASSIGNMENT'}</Txt>
      </View>
      <Txt w="semibold" size={hero ? 18 : 15} color={tint.ink} numberOfLines={2}>{item.title}</Txt>
      <Txt size={12} color={tint.accent} style={{ marginTop: 2, marginBottom: 12 }}>{fmtDateTime(target)}</Txt>
      {p.done ? <Txt w="semibold" size={15} color={tint.accent}>Time&apos;s up</Txt> :
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {units.map(({ n, label }) => <Box key={label} n={n} label={label} background={tile.surface} ink={tile.ink} sub={tile.accent} />)}
        </View>}
    </Pressable>
  );
}
