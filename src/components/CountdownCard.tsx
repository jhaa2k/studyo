import React from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useApp } from '../context/AppContext';
import { Txt } from './ui';
import { Countdown } from '../lib/types';
import { countdownParts, fmtDateTime } from '../lib/time';

function Box({ n, label, light }: { n: number; label: string; light?: boolean }) {
  const { theme } = useApp();
  return (
    <View
      style={{
        flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 14,
        backgroundColor: light ? 'rgba(255,255,255,0.18)' : theme.cardAlt,
      }}
    >
      <Txt w="bold" size={24} color={light ? '#fff' : theme.text}>{n}</Txt>
      <Txt size={11} color={light ? 'rgba(255,255,255,0.8)' : theme.sub}>{label}</Txt>
    </View>
  );
}

export function CountdownCard({
  item, now, hero, onLongPress,
}: { item: Countdown; now: number; hero?: boolean; onLongPress: () => void }) {
  const { theme } = useApp();
  const target = new Date(item.targetAt);
  const p = countdownParts(target.getTime(), now);
  const isExam = item.kind === 'exam';
  const accent = isExam ? theme.warn : theme.accent;

  const inner = (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 }}>
        <Ionicons name={isExam ? 'school' : 'briefcase'} size={16} color={hero ? '#fff' : accent} />
        <Txt w="medium" size={12} color={hero ? 'rgba(255,255,255,0.85)' : accent}>
          {isExam ? 'EXAM' : 'CLIENT DEADLINE'}
        </Txt>
      </View>
      <Txt w="semibold" size={hero ? 18 : 15} color={hero ? '#fff' : theme.text} numberOfLines={2}>{item.title}</Txt>
      <Txt size={12} color={hero ? 'rgba(255,255,255,0.8)' : theme.sub} style={{ marginTop: 2, marginBottom: 12 }}>
        {fmtDateTime(target)}
      </Txt>
      {p.done ? (
        <Txt w="semibold" size={15} color={hero ? '#fff' : theme.sub}>Time&apos;s up</Txt>
      ) : (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Box n={p.days} label="days" light={hero} />
          <Box n={p.hours} label="hours" light={hero} />
          <Box n={p.minutes} label="min" light={hero} />
        </View>
      )}
    </>
  );

  if (hero) {
    return (
      <Pressable onLongPress={onLongPress}>
        <LinearGradient colors={['#3B82F6', '#A855F7']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 24, padding: 18 }}>
          {inner}
        </LinearGradient>
      </Pressable>
    );
  }
  return (
    <Pressable
      onLongPress={onLongPress}
      style={{ width: 250, backgroundColor: theme.card, borderColor: theme.border, borderWidth: 1, borderRadius: 22, padding: 16 }}
    >
      {inner}
    </Pressable>
  );
}
