import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { createAudioPlayer, setAudioModeAsync, AudioPlayer } from 'expo-audio';
import { useApp } from './AppContext';
import { cancelNotification, scheduleAt } from '../lib/notifications';

const TIMER_KEY = 'studyo:timer:v1';

export type Status = 'idle' | 'running' | 'paused';
export type Kind = 'focus' | 'break';
export type AmbientKey = 'brown' | 'rain';

export interface Preset { id: string; label: string; minutes: number; kind: Kind }
export const PRESETS: Preset[] = [
  { id: 'pomodoro', label: 'Pomodoro', minutes: 25, kind: 'focus' },
  { id: 'deep', label: 'Deep Work', minutes: 50, kind: 'focus' },
  { id: 'break', label: 'Short Break', minutes: 5, kind: 'break' },
];

interface TimerState {
  status: Status;
  presetId: string;
  kind: Kind;
  totalSec: number;
  endAt: number | null;
  remainingSec: number;
  label: string;
}
interface Persisted extends TimerState { notificationId: string | null }

interface TimerCtx {
  status: Status;
  presetId: string;
  kind: Kind;
  label: string;
  totalSec: number;
  remaining: number;
  progress: number;
  customMinutes: number;
  ambient: Record<AmbientKey, { on: boolean; vol: number }>;
  selectPreset: (id: string) => void;
  setCustomMinutes: (m: number) => void;
  setLabel: (l: string) => void;
  start: () => Promise<void>;
  pause: () => Promise<void>;
  reset: () => Promise<void>;
  toggleAmbient: (k: AmbientKey) => void;
  setVolume: (k: AmbientKey, v: number) => void;
}

const Ctx = createContext<TimerCtx | null>(null);
export const useTimer = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error('useTimer must be used inside TimerProvider');
  return c;
};

const initial: TimerState = {
  status: 'idle', presetId: 'pomodoro', kind: 'focus', totalSec: 1500, endAt: null, remainingSec: 1500, label: '',
};

export function TimerProvider({ children }: { children: React.ReactNode }) {
  const { logSession } = useApp();
  const [state, setState] = useState<TimerState>(initial);
  const [now, setNow] = useState(Date.now());
  const [customMinutes, setCustomMinutesState] = useState(40);
  const [restored, setRestored] = useState(false);
  const [audioReady, setAudioReady] = useState(false);
  const [ambient, setAmbient] = useState<Record<AmbientKey, { on: boolean; vol: number }>>({
    brown: { on: false, vol: 0.6 },
    rain: { on: false, vol: 0.6 },
  });

  const stateRef = useRef(state);
  stateRef.current = state;
  const notifRef = useRef<string | null>(null);
  const finishingRef = useRef(false);
  const alarmGeneration = useRef(0);
  const players = useRef<{ brown?: AudioPlayer; rain?: AudioPlayer; chime?: AudioPlayer }>({});

  const remaining =
    state.status === 'running' && state.endAt ? Math.max(0, Math.ceil((state.endAt - now) / 1000)) : state.remainingSec;
  const progress = state.totalSec > 0 ? 1 - remaining / state.totalSec : 0;

  // ---- audio setup
  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'mixWithOthers' }).catch(() => {});
    const p = players.current;
    try {
      p.brown = createAudioPlayer(require('../../assets/sounds/brown-noise.wav'));
      p.rain = createAudioPlayer(require('../../assets/sounds/lofi-rain.wav'));
      p.chime = createAudioPlayer(require('../../assets/sounds/chime.wav'));
      p.brown.loop = true;
      p.rain.loop = true;
      setAudioReady(true);
    } catch {
      // audio unavailable; timer still works
    }
    return () => {
      [p.brown, p.rain, p.chime].forEach((x) => {
        try { x?.release(); } catch { /* noop */ }
      });
    };
  }, []);

  useEffect(() => {
    if (!audioReady) return;
    (['brown', 'rain'] as AmbientKey[]).forEach((k) => {
      const pl = players.current[k];
      if (!pl) return;
      try {
        pl.volume = ambient[k].vol;
        if (ambient[k].on) pl.play();
        else pl.pause();
      } catch { /* noop */ }
    });
  }, [ambient, audioReady]);

  const playChime = useCallback(async () => {
    const c = players.current.chime;
    if (!c) return;
    try {
      await c.seekTo(0);
      c.play();
    } catch { /* noop */ }
  }, []);

  // ---- restore persisted timer
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(TIMER_KEY);
        if (raw) {
          const { notificationId, ...s } = JSON.parse(raw) as Persisted;
          notifRef.current = notificationId;
          if (s.status === 'running' && s.endAt) {
            if (s.endAt <= Date.now()) {
              notifRef.current = null;
              setState({ ...s, status: 'idle', endAt: null, remainingSec: s.totalSec });
              if (s.kind === 'focus') logSession(s.label.trim() || 'Focus session', Math.max(1, Math.round(s.totalSec / 60)));
            } else {
              setNow(Date.now());
              setState(s);
            }
          } else {
            setState(s);
          }
        }
      } catch { /* start fresh */ }
      setRestored(true);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!restored) return;
    const payload: Persisted = { ...state, notificationId: notifRef.current };
    AsyncStorage.setItem(TIMER_KEY, JSON.stringify(payload)).catch(() => {});
  }, [state, restored]);

  // ---- ticking based on timestamps (accurate across app switches)
  useEffect(() => {
    if (state.status !== 'running') return;
    const id = setInterval(() => setNow(Date.now()), 250);
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') setNow(Date.now());
    });
    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, [state.status]);

  const finish = useCallback(async () => {
    if (finishingRef.current) return;
    finishingRef.current = true;
    const s = stateRef.current;
    const hasAlarm = !!notifRef.current;
    alarmGeneration.current++;
    notifRef.current = null;
    setState((prev) => ({ ...prev, status: 'idle', endAt: null, remainingSec: prev.totalSec }));
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    if (!hasAlarm && AppState.currentState === 'active') void playChime();
    if (s.kind === 'focus') logSession(s.label.trim() || 'Focus session', Math.max(1, Math.round(s.totalSec / 60)));
  }, [logSession, playChime]);

  useEffect(() => {
    if (state.status === 'running' && remaining <= 0) finish();
  }, [remaining, state.status, finish]);

  // ---- actions
  const start = useCallback(async () => {
    const s = stateRef.current;
    if (s.status === 'running') return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    const dur = s.status === 'paused' ? s.remainingSec : s.totalSec;
    const endAt = Date.now() + dur * 1000;
    const generation = ++alarmGeneration.current;
    const previousId = notifRef.current;
    notifRef.current = null;
    finishingRef.current = false;
    setNow(Date.now());
    setState((prev) => ({ ...prev, status: 'running', endAt, remainingSec: dur }));

    await cancelNotification(previousId);
    if (generation !== alarmGeneration.current) return;
    const id = await scheduleAt(
      s.kind === 'focus' ? 'Study session complete' : 'Break is over',
      s.kind === 'focus' ? `${s.label.trim() || 'Nice work'}. Take a short break.` : 'Ready for the next study block?',
      new Date(endAt),
      'timer',
      false
    );
    if (generation !== alarmGeneration.current) {
      await cancelNotification(id);
      return;
    }
    notifRef.current = id;
    // Persist the notification ID once scheduling completes, even if the timer state is unchanged.
    setState((prev) => prev.endAt === endAt ? { ...prev } : prev);
  }, []);

  const pause = useCallback(async () => {
    const s = stateRef.current;
    if (s.status !== 'running' || !s.endAt) return;
    Haptics.selectionAsync().catch(() => {});
    const rem = Math.max(1, Math.ceil((s.endAt - Date.now()) / 1000));
    alarmGeneration.current++;
    const id = notifRef.current;
    notifRef.current = null;
    setState((prev) => ({ ...prev, status: 'paused', endAt: null, remainingSec: rem }));
    await cancelNotification(id);
  }, []);

  const reset = useCallback(async () => {
    Haptics.selectionAsync().catch(() => {});
    alarmGeneration.current++;
    const id = notifRef.current;
    notifRef.current = null;
    finishingRef.current = false;
    setState((prev) => ({ ...prev, status: 'idle', endAt: null, remainingSec: prev.totalSec }));
    await cancelNotification(id);
  }, []);

  const selectPreset = useCallback((id: string) => {
    if (stateRef.current.status === 'running') return;
    const p = PRESETS.find((x) => x.id === id);
    const minutes = p ? p.minutes : customMinutes;
    Haptics.selectionAsync().catch(() => {});
    setState((prev) => ({
      ...prev, status: 'idle', presetId: id, kind: p ? p.kind : 'focus',
      totalSec: minutes * 60, endAt: null, remainingSec: minutes * 60,
    }));
  }, [customMinutes]);

  const setCustomMinutes = useCallback((m: number) => {
    const v = Math.min(180, Math.max(1, Math.round(m)));
    setCustomMinutesState(v);
    setState((prev) =>
      prev.presetId === 'custom' && prev.status !== 'running'
        ? { ...prev, status: 'idle', totalSec: v * 60, endAt: null, remainingSec: v * 60 }
        : prev
    );
  }, []);

  const setLabel = useCallback((label: string) => setState((prev) => ({ ...prev, label })), []);
  const toggleAmbient = useCallback((k: AmbientKey) => {
    Haptics.selectionAsync().catch(() => {});
    setAmbient((a) => ({ ...a, [k]: { ...a[k], on: !a[k].on } }));
  }, []);
  const setVolume = useCallback((k: AmbientKey, v: number) => setAmbient((a) => ({ ...a, [k]: { ...a[k], vol: v } })), []);

  const value = useMemo<TimerCtx>(
    () => ({
      status: state.status, presetId: state.presetId, kind: state.kind, label: state.label, totalSec: state.totalSec,
      remaining, progress, customMinutes, ambient,
      selectPreset, setCustomMinutes, setLabel, start, pause, reset, toggleAmbient, setVolume,
    }),
    [state, remaining, progress, customMinutes, ambient, selectPreset, setCustomMinutes, setLabel, start, pause, reset, toggleAmbient, setVolume]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
