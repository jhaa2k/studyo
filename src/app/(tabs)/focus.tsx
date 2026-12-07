import React, { useEffect, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from 'expo-router';
import { useApp } from '../../context/AppContext';
import { AmbientKey, PRESETS, useTimer } from '../../context/TimerContext';
import { paperStyle } from '../../theme/pastels';
import { useTabBarStyle } from '../../theme/useTabBarStyle';
import { Card, Chip, Field, GhostButton, Header, IconButton, PrimaryButton, Screen, SectionTitle, Sheet, Stepper, Txt } from '../../components/ui';
import { ProgressRing } from '../../components/ProgressRing';
import { dayKey, fmtClock, fmtTime } from '../../lib/time';

function Volume({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const { theme } = useApp();
  return (
    <View style={{ flexDirection: 'row', gap: 4 }}>
      {[0.2, 0.4, 0.6, 0.8, 1].map((v) => (
        <Pressable key={v} onPress={() => onChange(v)} hitSlop={6}>
          <View style={{ width: 8, height: 8 + v * 14, borderRadius: 3, backgroundColor: v <= value + 0.01 ? theme.primary : theme.border, alignSelf: 'flex-end' }} />
        </Pressable>
      ))}
    </View>
  );
}

export default function Focus() {
  const { theme, isDark, data, logSession } = useApp();
  const tm = useTimer();
  const navigation = useNavigation();
  const tabBarStyle = useTabBarStyle();
  const [logOpen, setLogOpen] = useState(false);
  const [manualLabel, setManualLabel] = useState('');
  const [manualMin, setManualMin] = useState(25);

  const running = tm.status === 'running';
  const { width } = useWindowDimensions();
  const focusPaper = paperStyle('lilac', isDark, true);
  const ringSize = Math.min(running ? 272 : 238, width - 64);
  const [soundsOpen, setSoundsOpen] = useState(false);

  useEffect(() => {
    // distraction-free: hide the tab bar while the timer is running
    navigation.setOptions({ tabBarStyle: running ? { display: 'none' } : tabBarStyle } as never);
  }, [running, tabBarStyle, navigation]);

  const today = dayKey();
  const todays = data.sessions
    .filter((s) => dayKey(new Date(s.endedAt)) === today)
    .sort((a, b) => +new Date(b.endedAt) - +new Date(a.endedAt));
  const todayMin = todays.reduce((n, s) => n + s.minutes, 0);
  const goal = data.settings.dailyGoalMinutes;

  const ambientRows: { key: AmbientKey; label: string; icon: 'water' | 'cloud' }[] = [
    { key: 'brown', label: 'Brown noise', icon: 'cloud' },
    { key: 'rain', label: 'Lo-Fi rain', icon: 'water' },
  ];

  const statusText =
    tm.status === 'running' ? (tm.kind === 'focus' ? 'Stay in the zone' : 'Rest your eyes')
    : tm.status === 'paused' ? 'Paused'
    : tm.kind === 'focus' ? 'Ready to focus' : 'Take a short break';

  const saveManual = () => {
    logSession(manualLabel.trim() || 'Manual session', manualMin);
    setManualLabel('');
    setLogOpen(false);
  };

  return (
    <Screen>
      <Header title="Focus" subtitle={running ? 'Distraction-free study' : 'One subject at a time'} />

      {!running ? (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
            {PRESETS.map((p) => (
              <Chip
                key={p.id}
                label={`${p.label} · ${p.minutes}m`}
                color={p.kind === 'break' ? theme.success : theme.primary}
                active={tm.presetId === p.id}
                onPress={() => tm.selectPreset(p.id)}
              />
            ))}
            <Chip label="Custom" icon="options" color={theme.accent} active={tm.presetId === 'custom'} onPress={() => tm.selectPreset('custom')} />
          </View>

          {tm.presetId === 'custom' ? (
            <Card style={{ marginBottom: 14, alignItems: 'center', gap: 12 }}>
              <Stepper value={tm.customMinutes} onChange={tm.setCustomMinutes} min={1} max={180} step={1} suffix=" min" />
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
                {[10, 15, 20, 30, 45, 60, 90].map((m) => (
                  <Chip key={m} label={`${m}m`} color={theme.accent} active={tm.customMinutes === m} onPress={() => tm.setCustomMinutes(m)} />
                ))}
              </View>
            </Card>
          ) : null}

          <Field
            placeholder="What are you studying?"
            value={tm.label}
            onChangeText={tm.setLabel}
            maxLength={40}
          />
        </>
      ) : (
        <Txt w="medium" size={16} color={theme.sub} style={{ textAlign: 'center', marginBottom: 8 }} numberOfLines={1}>
          {tm.label.trim() || (tm.kind === 'focus' ? 'Focus session' : 'Break')}
        </Txt>
      )}

      <Card tone="lilac" prominent style={{ alignItems: 'center', marginVertical: running ? 18 : 10, paddingVertical: 18 }}>
        <ProgressRing size={ringSize} stroke={running ? 16 : 14} progress={tm.progress} track={focusPaper.border} colors={[focusPaper.accent, paperStyle('sky', isDark).accent]} gid="timerRing">
          <Txt w="bold" size={ringSize < 235 ? 46 : 54} style={{ letterSpacing: 1 }}>{fmtClock(tm.remaining)}</Txt>
          <Txt size={14} color={focusPaper.accent}>{statusText}</Txt>
        </ProgressRing>
      </Card>

      <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 20, marginVertical: 16 }}>
        <IconButton icon="refresh" label="Reset timer" size={52} onPress={tm.reset} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={running ? 'Pause timer' : tm.status === 'paused' ? 'Resume timer' : 'Start study timer'}
          onPress={running ? tm.pause : tm.start}
          style={({ pressed }) => ({
            width: 84, height: 84, borderRadius: 42, alignItems: 'center', justifyContent: 'center',
            backgroundColor: focusPaper.action, transform: [{ scale: pressed ? 0.95 : 1 }],
            shadowColor: running ? theme.accent : theme.primary, shadowOpacity: 0.45, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 8,
          })}
        >
          <Ionicons name={running ? 'pause' : 'play'} size={38} color="#fff" style={{ marginLeft: running ? 0 : 4 }} />
        </Pressable>
        <View style={{ width: 52 }} />
      </View>

      <GhostButton label={soundsOpen ? "Hide study sounds" : "Study sounds"} icon="headset-outline" onPress={() => setSoundsOpen((open) => !open)} />
      {soundsOpen ? <Card tone="mint" style={{ gap: 14, marginTop: 10 }}>
        {ambientRows.map((r) => (
          <View key={r.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Pressable
              onPress={() => tm.toggleAmbient(r.key)}
              style={{
                width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center',
                backgroundColor: tm.ambient[r.key].on ? theme.primary : theme.cardAlt,
              }}
            >
              <Ionicons name={r.icon} size={20} color={tm.ambient[r.key].on ? '#fff' : theme.sub} />
            </Pressable>
            <View style={{ flex: 1 }}>
              <Txt w="medium" size={15}>{r.label}</Txt>
              <Txt size={12} color={theme.sub}>{tm.ambient[r.key].on ? 'Playing' : 'Off'}</Txt>
            </View>
            <Volume value={tm.ambient[r.key].vol} onChange={(v) => tm.setVolume(r.key, v)} />
          </View>
        ))}
      </Card> : null}

      {!running ? (
        <>
          <SectionTitle right={<GhostButton label="Log" icon="add" onPress={() => setLogOpen(true)} />}>Today&apos;s sessions</SectionTitle>
          <Card tone="sky">
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6, marginBottom: 8 }}>
              <Txt w="bold" size={24}>{todayMin}</Txt>
              <Txt size={13} color={theme.sub}>of {goal} min goal</Txt>
            </View>
            <View style={{ height: 8, borderRadius: 4, backgroundColor: theme.cardAlt, overflow: 'hidden', marginBottom: 14 }}>
              <View style={{ width: `${Math.min(100, (todayMin / goal) * 100)}%`, height: 8, backgroundColor: theme.primary }} />
            </View>
            {todays.length === 0 ? (
              <Txt size={13} color={theme.sub}>No sessions yet. Start the timer to log your first one.</Txt>
            ) : (
              todays.map((s) => (
                <View key={s.id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8, gap: 10 }}>
                  <Ionicons name="checkmark-circle" size={18} color={theme.success} />
                  <Txt w="medium" size={14} style={{ flex: 1 }} numberOfLines={1}>{s.label}</Txt>
                  <Txt size={12} color={theme.sub}>{fmtTime(new Date(s.endedAt))} · {s.minutes}m</Txt>
                </View>
              ))
            )}
          </Card>
        </>
      ) : null}

      <Sheet visible={logOpen} onClose={() => setLogOpen(false)} title="Log a session">
        <Field label="Subject" value={manualLabel} onChangeText={setManualLabel} placeholder="e.g. Logo sketches" />
        <View style={{ alignItems: 'center', marginBottom: 20 }}>
          <Stepper value={manualMin} onChange={setManualMin} min={5} max={240} step={5} suffix=" min" />
        </View>
        <PrimaryButton label="Save session" icon="checkmark" onPress={saveManual} />
      </Sheet>
    </Screen>
  );
}
