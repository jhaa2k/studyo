import React from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { Txt } from './ui';
import { Task } from '../lib/types';
import { categoryMeta } from '../theme/theme';
import { fmtTime, fmtDate } from '../lib/time';

export function TaskRow({
  task, onToggle, onLongPress, showDate,
}: { task: Task; onToggle: () => void; onLongPress: () => void; showDate?: boolean }) {
  const { theme } = useApp();
  const meta = categoryMeta[task.category];
  const due = new Date(task.dueAt);
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: task.done }}
      accessibilityLabel={`${task.title}, ${meta.label}, ${showDate ? fmtDate(due) + ', ' : ''}${fmtTime(due)}`}
      accessibilityActions={[{ name: 'delete', label: 'Delete task' }]}
      onAccessibilityAction={({ nativeEvent }) => {
        if (nativeEvent.actionName === 'delete') onLongPress();
      }}
      onPress={onToggle}
      onLongPress={onLongPress}
      style={({ pressed }) => ({
        flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: theme.card, borderColor: theme.border,
        borderWidth: 1, borderRadius: 18, padding: 14, marginBottom: 10, opacity: pressed ? 0.85 : 1,
      })}
    >
      <View style={{ width: 4, alignSelf: 'stretch', borderRadius: 2, backgroundColor: meta.color }} />
      <View style={{ flex: 1 }}>
        <Txt w="medium" size={15} style={task.done ? { textDecorationLine: 'line-through', opacity: 0.5 } : undefined}>
          {task.title}
        </Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 3 }}>
          <Ionicons name={meta.icon} size={12} color={meta.color} />
          <Txt size={12} color={theme.sub} style={{ flexShrink: 1 }}>
            {meta.label} · {showDate ? `${fmtDate(due)}, ` : ''}{fmtTime(due)}
          </Txt>
          {task.notificationId ? <Ionicons name="notifications" size={12} color={theme.sub} /> : null}
        </View>
      </View>
      <Ionicons
        name={task.done ? 'checkmark-circle' : 'ellipse-outline'}
        size={28}
        color={task.done ? theme.success : theme.sub}
      />
    </Pressable>
  );
}
