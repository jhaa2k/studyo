import React, { useRef, useState } from 'react';
import { Alert, Switch, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context/AppContext';
import { Chip, Field, PrimaryButton, Segmented, Sheet, Txt } from './ui';
import { DateTimeField } from './DateTimeField';
import { moveTaskToDay } from '../lib/taskEdit';
import { Category, Task } from '../lib/types';
import { categoryMeta } from '../theme/theme';

const defaultWhen = () => {
  const d = new Date(Date.now() + 3600000);
  d.setMinutes(0, 0, 0);
  return d;
};

export function AddSheet({ onClose, task }: { onClose: () => void; task?: Task }) {
  const { theme, addTask, editTask, addCountdown } = useApp();
  const [type, setType] = useState<'task' | 'countdown'>('task');
  const [title, setTitle] = useState(task?.title ?? '');
  const [category, setCategory] = useState<Category>(task?.category ?? 'study');
  const [cKind, setCKind] = useState<'exam' | 'deadline'>('exam');
  const [when, setWhen] = useState<Date>(() => {
    const due = task ? new Date(task.dueAt) : defaultWhen();
    return Number.isFinite(due.getTime()) ? due : defaultWhen();
  });
  const [remind, setRemind] = useState(!task || (!task.done && !!task.notificationId && Date.parse(task.dueAt) > Date.now()));
  const [busy, setBusy] = useState(false);

  const saving = useRef(false);
  const close = () => { if (!saving.current) onClose(); };

  const save = async () => {
    if (saving.current) return;
    const name = title.trim();
    if (!name) {
      Alert.alert('Add a title', 'Give your task a short name first.');
      return;
    }
    if (type === 'task' && remind && when.getTime() <= Date.now()) {
      Alert.alert('Pick a future time', 'Alarms can only be scheduled for a time that is still ahead.');
      return;
    }
    saving.current = true;
    setBusy(true);
    try {
      const input = { title: name, category, dueAt: when, remind };
      let ok: boolean;
      if (task) {
        const result = await editTask(task.id, input);
        if (result === 'unavailable') {
          Alert.alert('Task unavailable', 'Close the editor and try again.');
          return;
        }
        ok = result === 'saved';
      } else {
        ok = type === 'task'
          ? await addTask(input)
          : await addCountdown({ title: name, kind: cKind, targetAt: when, remind });
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      onClose();
      if (!ok) {
        Alert.alert('Saved without alarm', 'Check notification and alarm permissions, or choose a time further in the future.');
      }
    } finally {
      saving.current = false;
      setBusy(false);
    }
  };

  return (
    <Sheet visible onClose={close} title={task ? 'Edit task' : type === 'task' ? 'New task' : 'New countdown'}>
      {!task ? <View style={{ marginBottom: 16 }}>
        <Segmented
          options={[{ key: 'task', label: 'Study task' }, { key: 'countdown', label: 'Exam / Assignment' }]}
          value={type}
          onChange={setType}
        />
      </View> : null}
      <Field accessibilityLabel="Title" label="Title" value={title} onChangeText={setTitle} placeholder={type === 'task' ? 'e.g. Revise chapter 5' : 'e.g. Physics midterm'} />

      {type === 'task' ? (
        <View style={{ marginBottom: 14 }}>
          <Txt w="medium" size={12} color={theme.sub} style={{ marginBottom: 8 }}>Category</Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {(['study', 'revision', 'exam', ...(category === 'design' ? ['design'] : [])] as Category[]).map((c) => (
              <Chip key={c} label={categoryMeta[c].label} icon={categoryMeta[c].icon} color={categoryMeta[c].color} active={category === c} onPress={() => setCategory(c)} />
            ))}
          </View>
        </View>
      ) : (
        <View style={{ marginBottom: 14, flexDirection: 'row', gap: 8 }}>
          <Chip label="Exam" icon="school" color="#F59E0B" active={cKind === 'exam'} onPress={() => setCKind('exam')} />
          <Chip label="Assignment" icon="document-text" color="#A855F7" active={cKind === 'deadline'} onPress={() => setCKind('deadline')} />
        </View>
      )}

      {task ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
          <Chip label="Move to today" icon="today-outline" onPress={() => setWhen((due) => moveTaskToDay(due, 0))} />
          <Chip label="Move to tomorrow" icon="calendar-outline" onPress={() => setWhen((due) => moveTaskToDay(due, 1))} />
        </View>
      ) : null}
      <DateTimeField label={type === 'task' ? 'Date & time' : 'Exam / due date & time'} value={when} onChange={setWhen} />

      {!task?.done ? <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
        <View style={{ flex: 1 }}>
          <Txt w="medium" size={14}>{type === 'task' ? 'Alarm at this time' : 'Remind me 1 hour before'}</Txt>
          <Txt size={12} color={theme.sub}>Delivery depends on phone notification settings</Txt>
        </View>
        <Switch accessibilityLabel={type === 'task' ? 'Task alarm' : 'Countdown reminder'} value={remind} onValueChange={setRemind} trackColor={{ true: theme.primary, false: theme.border }} thumbColor="#fff" />
      </View> : null}

      <PrimaryButton label={busy ? 'Saving…' : task ? 'Save changes' : 'Save'} icon="checkmark" onPress={save} disabled={busy} />
    </Sheet>
  );
}
