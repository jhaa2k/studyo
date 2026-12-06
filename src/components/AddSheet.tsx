import React, { useState } from 'react';
import { Alert, Switch, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context/AppContext';
import { Chip, Field, PrimaryButton, Segmented, Sheet, Txt } from './ui';
import { DateTimeField } from './DateTimeField';
import { Category } from '../lib/types';
import { categoryMeta } from '../theme/theme';

const defaultWhen = () => {
  const d = new Date(Date.now() + 3600000);
  d.setMinutes(0, 0, 0);
  return d;
};

export function AddSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { theme, addTask, addCountdown } = useApp();
  const [type, setType] = useState<'task' | 'countdown'>('task');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Category>('study');
  const [cKind, setCKind] = useState<'exam' | 'deadline'>('exam');
  const [when, setWhen] = useState<Date>(defaultWhen);
  const [remind, setRemind] = useState(true);
  const [busy, setBusy] = useState(false);

  const close = () => {
    setTitle('');
    setWhen(defaultWhen());
    onClose();
  };

  const save = async () => {
    const name = title.trim();
    if (!name) {
      Alert.alert('Add a title', 'Give your task a short name first.');
      return;
    }
    if (type === 'task' && remind && when.getTime() <= Date.now()) {
      Alert.alert('Pick a future time', 'Alarms can only be scheduled for a time that is still ahead.');
      return;
    }
    setBusy(true);
    const ok =
      type === 'task'
        ? await addTask({ title: name, category, dueAt: when, remind })
        : await addCountdown({ title: name, kind: cKind, targetAt: when, remind });
    setBusy(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    if (!ok) {
      Alert.alert('Saved without alarm', 'Notifications are off or the reminder time has passed. Enable notifications in Habits & Stats → Settings.');
    }
    close();
  };

  return (
    <Sheet visible={visible} onClose={close} title={type === 'task' ? 'New task' : 'New countdown'}>
      <View style={{ marginBottom: 16 }}>
        <Segmented
          options={[{ key: 'task', label: 'Task / Study block' }, { key: 'countdown', label: 'Exam / Deadline' }]}
          value={type}
          onChange={setType}
        />
      </View>
      <Field label="Title" value={title} onChangeText={setTitle} placeholder={type === 'task' ? 'e.g. Revise chapter 5' : 'e.g. Physics midterm'} />

      {type === 'task' ? (
        <View style={{ marginBottom: 14 }}>
          <Txt w="medium" size={12} color={theme.sub} style={{ marginBottom: 8 }}>Category</Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {(Object.keys(categoryMeta) as Category[]).map((c) => (
              <Chip key={c} label={categoryMeta[c].label} icon={categoryMeta[c].icon} color={categoryMeta[c].color} active={category === c} onPress={() => setCategory(c)} />
            ))}
          </View>
        </View>
      ) : (
        <View style={{ marginBottom: 14, flexDirection: 'row', gap: 8 }}>
          <Chip label="Exam" icon="school" color="#F59E0B" active={cKind === 'exam'} onPress={() => setCKind('exam')} />
          <Chip label="Client deadline" icon="briefcase" color="#A855F7" active={cKind === 'deadline'} onPress={() => setCKind('deadline')} />
        </View>
      )}

      <DateTimeField label={type === 'task' ? 'Date & time' : 'Exam / due date & time'} value={when} onChange={setWhen} />

      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
        <View style={{ flex: 1 }}>
          <Txt w="medium" size={14}>{type === 'task' ? 'Alarm at this time' : 'Remind me 1 hour before'}</Txt>
          <Txt size={12} color={theme.sub}>Rings even when the app is closed</Txt>
        </View>
        <Switch value={remind} onValueChange={setRemind} trackColor={{ true: theme.primary, false: theme.border }} thumbColor="#fff" />
      </View>

      <PrimaryButton label={busy ? 'Saving…' : 'Save'} icon="checkmark" onPress={save} disabled={busy} />
    </Sheet>
  );
}
