import React from 'react';
import {
  KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleProp, StyleSheet,
  Text, TextInput, TextInputProps, TextStyle, View, ViewProps, ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { fonts } from '../theme/theme';
import { paperStyle, type PaperTone } from '../theme/pastels';
import { IconName } from '../lib/types';

type Weight = keyof typeof fonts;

export function Txt({
  w = 'regular', size = 14, color, style, children, ...rest
}: { w?: Weight; size?: number; color?: string; style?: StyleProp<TextStyle>; children?: React.ReactNode } &
  Omit<React.ComponentProps<typeof Text>, 'style'>) {
  const { theme } = useApp();
  return (
    <Text {...rest} style={[{ fontFamily: fonts[w], fontSize: size, color: color ?? theme.text }, style]}>
      {children}
    </Text>
  );
}

export function Card({ style, children, tone, prominent, ...rest }: ViewProps & { style?: StyleProp<ViewStyle>; tone?: PaperTone; prominent?: boolean }) {
  const { theme, isDark } = useApp();
  const tint = tone ? paperStyle(tone, isDark, prominent) : undefined;
  return (
    <View {...rest} style={[{
      backgroundColor: tint?.surface ?? theme.card, borderRadius: 22, padding: 16,
      borderWidth: 1, borderColor: tint?.border ?? theme.border,
    }, style]}>
      {children}
    </View>
  );
}

export function Screen({
  children, fab, scroll = true, contentStyle,
}: { children: React.ReactNode; fab?: React.ReactNode; scroll?: boolean; contentStyle?: StyleProp<ViewStyle> }) {
  const { theme } = useApp();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top }}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={[{ padding: 20, paddingBottom: 120 }, contentStyle]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1, padding: 20 }, contentStyle]}>{children}</View>
      )}
      {fab}
    </View>
  );
}

export function Header({ title, subtitle, right }: { title: string; subtitle?: string; right?: React.ReactNode }) {
  const { theme } = useApp();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
      <View style={{ flex: 1 }}>
        {subtitle ? <Txt size={13} color={theme.sub}>{subtitle}</Txt> : null}
        <Txt w="bold" size={26}>{title}</Txt>
      </View>
      {right}
    </View>
  );
}

export function SectionTitle({ children, right }: { children: string; right?: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 24, marginBottom: 12 }}>
      <Txt w="semibold" size={17} style={{ flex: 1 }}>{children}</Txt>
      {right}
    </View>
  );
}

export function IconButton({
  icon, onPress, size = 40, color, bg, label,
}: { icon: IconName; onPress: () => void; size?: number; color?: string; bg?: string; label?: string }) {
  const { theme } = useApp();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      style={({ pressed }) => ({
        width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center',
        backgroundColor: bg ?? theme.cardAlt, opacity: pressed ? 0.7 : 1,
      })}
    >
      <Ionicons name={icon} size={size * 0.5} color={color ?? theme.text} />
    </Pressable>
  );
}

export function Chip({
  label, active, color, icon, onPress,
}: { label: string; active?: boolean; color?: string; icon?: IconName; onPress: () => void }) {
  const { theme } = useApp();
  const c = color ?? theme.primary;
  return (
    <Pressable
      onPress={onPress}
      style={{
        flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 9,
        borderRadius: 999, borderWidth: 1.5, borderColor: active ? c : theme.border,
        backgroundColor: active ? c + '26' : 'transparent',
      }}
    >
      {icon ? <Ionicons name={icon} size={14} color={active ? c : theme.sub} /> : null}
      <Txt w="medium" size={13} color={active ? c : theme.sub}>{label}</Txt>
    </Pressable>
  );
}

export function Segmented<T extends string>({
  options, value, onChange,
}: { options: { key: T; label: string }[]; value: T; onChange: (k: T) => void }) {
  const { theme } = useApp();
  return (
    <View style={{ flexDirection: 'row', backgroundColor: theme.cardAlt, borderRadius: 14, padding: 4 }}>
      {options.map((o) => {
        const active = o.key === value;
        return (
          <Pressable
            key={o.key}
            onPress={() => onChange(o.key)}
            style={{ flex: 1, paddingVertical: 8, borderRadius: 10, alignItems: 'center', backgroundColor: active ? theme.primary : 'transparent' }}
          >
            <Txt w="medium" size={13} color={active ? '#fff' : theme.sub}>{o.label}</Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

export function PrimaryButton({
  label, onPress, icon, color, disabled, style,
}: { label: string; onPress: () => void; icon?: IconName; color?: string; disabled?: boolean; style?: StyleProp<ViewStyle> }) {
  const { theme } = useApp();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [
        {
          flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
          backgroundColor: color ?? theme.primary, paddingVertical: 14, paddingHorizontal: 20,
          borderRadius: 16, opacity: disabled ? 0.4 : pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      {icon ? <Ionicons name={icon} size={18} color="#fff" /> : null}
      <Txt w="semibold" size={15} color="#fff">{label}</Txt>
    </Pressable>
  );
}

export function GhostButton({ label, onPress, icon }: { label: string; onPress: () => void; icon?: IconName }) {
  const { theme } = useApp();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => ({
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 12,
        paddingHorizontal: 16, borderRadius: 14, borderWidth: 1.5, borderColor: theme.border, opacity: pressed ? 0.7 : 1,
      })}
    >
      {icon ? <Ionicons name={icon} size={16} color={theme.text} /> : null}
      <Txt w="medium" size={14}>{label}</Txt>
    </Pressable>
  );
}

export function Fab({ onPress, icon = 'add', label = 'Add' }: { onPress: () => void; icon?: IconName; label?: string }) {
  const { theme } = useApp();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => ({
        position: 'absolute', right: 20, bottom: 24, width: 60, height: 60, borderRadius: 30,
        backgroundColor: theme.primary, alignItems: 'center', justifyContent: 'center',
        transform: [{ scale: pressed ? 0.95 : 1 }],
        shadowColor: theme.primary, shadowOpacity: 0.45, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 8,
      })}
    >
      <Ionicons name={icon} size={30} color="#fff" />
    </Pressable>
  );
}

export function Field({ label, style, ...rest }: TextInputProps & { label?: string }) {
  const { theme } = useApp();
  return (
    <View style={{ marginBottom: 14 }}>
      {label ? <Txt w="medium" size={12} color={theme.sub} style={{ marginBottom: 6 }}>{label}</Txt> : null}
      <TextInput
        placeholderTextColor={theme.sub}
        {...rest}
        style={[
          {
            fontFamily: fonts.regular, fontSize: 15, color: theme.text, backgroundColor: theme.cardAlt,
            borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12,
          },
          style,
        ]}
      />
    </View>
  );
}

export function Sheet({
  visible, onClose, title, children,
}: { visible: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  const { theme } = useApp();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.55)' }]} onPress={onClose} />
        <View
          style={{
            backgroundColor: theme.card, borderTopLeftRadius: 28, borderTopRightRadius: 28,
            padding: 20, paddingBottom: insets.bottom + 20, maxHeight: '88%',
          }}
        >
          <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: theme.border, marginBottom: 14 }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
            <Txt w="bold" size={20} style={{ flex: 1 }}>{title}</Txt>
            <IconButton icon="close" label="Close" onPress={onClose} size={34} />
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>{children}</ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function Stepper({
  value, onChange, min, max, step = 1, suffix = '',
}: { value: number; onChange: (v: number) => void; min: number; max: number; step?: number; suffix?: string }) {
  const { theme } = useApp();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
      <IconButton icon="remove" onPress={() => onChange(Math.max(min, value - step))} />
      <Txt w="semibold" size={18} style={{ minWidth: 80, textAlign: 'center' }} color={theme.text}>
        {value}{suffix}
      </Txt>
      <IconButton icon="add" onPress={() => onChange(Math.min(max, value + step))} />
    </View>
  );
}
