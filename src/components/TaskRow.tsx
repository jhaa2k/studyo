import React from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { IconButton, Txt } from './ui';
import type { Task } from '../lib/types';
import { paperStyle } from '../theme/pastels';
import { categoryMeta } from '../theme/theme';
import { fmtTime, fmtDate } from '../lib/time';

export function TaskRow({
  task, onToggle, onEdit, onLongPress, showDate,
}: { task: Task; onToggle: () => void; onEdit: () => void; onLongPress: () => void; showDate?: boolean }) {
  const { theme, isDark } = useApp();
  const meta = categoryMeta[task.category];
  const tint = paperStyle(meta.tone, isDark);
  const due = new Date(task.dueAt);
  return (
    <View style={{
      flexDirection: 'row', alignItems: 'center', gap: 4, paddingRight: 8,
      backgroundColor: tint.surface, borderColor: tint.border,
      borderWidth: 1, borderRadius: 18, marginBottom: 10,
    }}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: task.done }}
        accessibilityLabel={`${task.title}, ${meta.label}, ${showDate ? fmtDate(due) + ', ' : ''}${fmtTime(due)}${task.notificationId ? ', alarm set' : ''}`}
        accessibilityActions={[{ name: 'delete', label: 'Delete task' }]}
        onAccessibilityAction={({ nativeEvent }) => {
          if (nativeEvent.actionName === 'delete') onLongPress();
        }}
        onPress={onToggle}
        onLongPress={onLongPress}
        style={({ pressed }) => ({
          flex: 1, minWidth: 0, minHeight: 52, flexDirection: 'row', alignItems: 'center',
          gap: 10, padding: 10, opacity: pressed ? 0.7 : 1,
        })}
      >
        <View style={{ width: 3, alignSelf: 'stretch', borderRadius: 2, backgroundColor: tint.accent }} />
        <View style={{ flex: 1 }}>
          <Txt w="medium" size={15} style={task.done ? { textDecorationLine: 'line-through', opacity: 0.65 } : undefined}>
            {task.title}
          </Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 3 }}>
            <Ionicons name={meta.icon} size={12} color={tint.accent} />
            <Txt size={12} color={theme.sub} style={{ flexShrink: 1 }}>
              {meta.label} · {showDate ? `${fmtDate(due)}, ` : ''}{fmtTime(due)}
            </Txt>
            {task.notificationId ? <Ionicons name="notifications" size={12} color={theme.sub} /> : null}
          </View>
        </View>
        <Ionicons
          name={task.done ? 'checkmark-circle' : 'ellipse-outline'}
          size={25}
          color={task.done ? theme.success : theme.sub}
        />
      </Pressable>
      <IconButton icon="pencil-outline" label={`Edit ${task.title}`} onPress={onEdit} size={36} color={tint.accent} bg={tint.border} />
    </View>
  );
}
