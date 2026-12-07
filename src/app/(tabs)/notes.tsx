import React, { useState } from 'react';
import { Alert, Linking, Pressable, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { useApp } from '../../context/AppContext';
import { Card, Chip, Fab, Field, Header, PrimaryButton, Screen, SectionTitle, Segmented, Sheet, Txt } from '../../components/ui';
import { Note, NoteKind } from '../../lib/types';
import { fonts, noteColors } from '../../theme/theme';

type Filter = 'all' | NoteKind;
const INK = '#1F2937';
const kindIcon: Record<NoteKind, 'document-text' | 'link' | 'calculator'> = {
  note: 'document-text', link: 'link', formula: 'calculator',
};

export default function Notes() {
  const { theme, data, addNote, deleteNote, updateSettings } = useApp();
  const [filter, setFilter] = useState<Filter>('all');
  const [sheet, setSheet] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  const [kind, setKind] = useState<NoteKind>('note');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [color, setColor] = useState(noteColors[0]);

  const items = data.notes.filter((n) => filter === 'all' || n.kind === filter);
  const left = items.filter((_, i) => i % 2 === 0);
  const right = items.filter((_, i) => i % 2 === 1);

  const copy = async (n: Note) => {
    const text = n.kind === 'note' ? [n.title, n.body].filter(Boolean).join('\n') : n.body || n.title;
    await Clipboard.setStringAsync(text);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setCopied(n.id);
    setTimeout(() => setCopied((c) => (c === n.id ? null : c)), 1300);
  };

  const open = async (n: Note) => {
    const url = /^https?:\/\//i.test(n.body) ? n.body : `https://${n.body}`;
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert('Could not open link', url);
    }
  };

  const confirmDelete = (n: Note) =>
    Alert.alert('Delete?', n.title || n.body, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteNote(n.id) },
    ]);

  const save = () => {
    if (!title.trim() && !body.trim()) {
      Alert.alert('Nothing to save', 'Add a title or some text first.');
      return;
    }
    addNote({ kind, title: title.trim(), body: body.trim(), color });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setTitle('');
    setBody('');
    setSheet(false);
  };

  const renderCard = (n: Note) => (
    <Pressable
      key={n.id}
      onLongPress={() => confirmDelete(n)}
      onPress={() => copy(n)}
      style={({ pressed }) => ({
        backgroundColor: n.color, borderRadius: 18, padding: 14, marginBottom: 12, opacity: pressed ? 0.9 : 1,
        transform: [{ rotate: '-0.4deg' }],
        shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 3,
      })}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8, gap: 6 }}>
        <Ionicons name={kindIcon[n.kind]} size={14} color={INK} />
        <Txt w="medium" size={11} color={INK} style={{ flex: 1, opacity: 0.7 }}>{n.kind.toUpperCase()}</Txt>
        {n.kind === 'link' ? (
          <Pressable onPress={() => open(n)} hitSlop={8}>
            <Ionicons name="open-outline" size={18} color={INK} />
          </Pressable>
        ) : null}
        <Ionicons name={copied === n.id ? 'checkmark-circle' : 'copy-outline'} size={18} color={INK} />
      </View>
      {n.title ? <Txt w="semibold" size={14} color={INK}>{n.title}</Txt> : null}
      {n.body ? (
        <Txt size={13} color={INK} style={{ marginTop: 4, opacity: 0.85, textDecorationLine: n.kind === 'link' ? 'underline' : 'none' }}>
          {n.body}
        </Txt>
      ) : null}
    </Pressable>
  );

  return (
    <Screen fab={<Fab onPress={() => setSheet(true)} />}>
      <Header title="Study notes" subtitle="Keep revision notes, links and formulas together" />

      <Segmented
        options={[
          { key: 'all', label: 'All' }, { key: 'note', label: 'Notes' },
          { key: 'link', label: 'Links' }, { key: 'formula', label: 'Formulas' },
        ]}
        value={filter}
        onChange={setFilter}
      />

      {filter === 'formula' || filter === 'all' ? (
        <>
          <SectionTitle>Formula scratchpad</SectionTitle>
          <Card tone="lemon" style={{ padding: 0 }}>
            <TextInput
              multiline
              value={data.settings.scratchpad}
              onChangeText={(t) => updateSettings({ scratchpad: t })}
              placeholder="Jot formulas, definitions or key facts…"
              placeholderTextColor={theme.sub}
              style={{ fontFamily: fonts.medium, fontSize: 15, color: theme.text, minHeight: 110, padding: 16, textAlignVertical: 'top' }}
            />
            <Pressable
              onPress={async () => {
                await Clipboard.setStringAsync(data.settings.scratchpad);
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
                setCopied('scratch');
                setTimeout(() => setCopied(null), 1300);
              }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 6, padding: 12, borderTopWidth: 1, borderTopColor: theme.border }}
            >
              <Ionicons name={copied === 'scratch' ? 'checkmark-circle' : 'copy-outline'} size={16} color={theme.primary} />
              <Txt w="medium" size={13} color={theme.accent}>{copied === 'scratch' ? 'Copied' : 'Copy scratchpad'}</Txt>
            </Pressable>
          </Card>
        </>
      ) : null}

      <SectionTitle>{filter === 'all' ? 'Everything' : filter === 'note' ? 'Sticky notes' : filter === 'link' ? 'Study links' : 'Saved formulas'}</SectionTitle>
      {items.length === 0 ? (
        <Card tone="rose"><Txt size={13} color={theme.sub}>Nothing here yet. Tap + to capture something.</Txt></Card>
      ) : (
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1 }}>{left.map(renderCard)}</View>
          <View style={{ flex: 1 }}>{right.map(renderCard)}</View>
        </View>
      )}

      <Sheet visible={sheet} onClose={() => setSheet(false)} title="Quick capture">
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
          <Chip label="Note" icon="document-text" active={kind === 'note'} onPress={() => setKind('note')} />
          <Chip label="Link" icon="link" active={kind === 'link'} onPress={() => setKind('link')} />
          <Chip label="Formula" icon="calculator" active={kind === 'formula'} onPress={() => setKind('formula')} />
        </View>
        <Field label="Title" value={title} onChangeText={setTitle} placeholder={kind === 'link' ? 'e.g. Lecture slides' : kind === 'formula' ? 'e.g. Ohm\'s law' : 'e.g. Lecture takeaway'} />
        <Field
          label={kind === 'link' ? 'URL' : kind === 'formula' ? 'Formula' : 'Note'}
          value={body}
          onChangeText={setBody}
          placeholder={kind === 'link' ? 'https://' : kind === 'formula' ? 'V = I × R' : 'Write it down…'}
          multiline={kind === 'note'}
          autoCapitalize={kind === 'link' ? 'none' : 'sentences'}
          keyboardType={kind === 'link' ? 'url' : 'default'}
          style={kind === 'note' ? { minHeight: 90, textAlignVertical: 'top' } : undefined}
        />
        <Txt w="medium" size={12} color={theme.sub} style={{ marginBottom: 8 }}>Colour tag</Txt>
        <View style={{ flexDirection: 'row', gap: 12, marginBottom: 20 }}>
          {noteColors.map((c) => (
            <Pressable
              key={c}
              onPress={() => setColor(c)}
              style={{
                width: 36, height: 36, borderRadius: 18, backgroundColor: c, alignItems: 'center', justifyContent: 'center',
                borderWidth: color === c ? 3 : 0, borderColor: theme.primary,
              }}
            >
              {color === c ? <Ionicons name="checkmark" size={16} color={INK} /> : null}
            </Pressable>
          ))}
        </View>
        <PrimaryButton label="Save" icon="checkmark" onPress={save} />
      </Sheet>
    </Screen>
  );
}
