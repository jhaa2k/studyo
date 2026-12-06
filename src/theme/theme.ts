import { Category, IconName } from '../lib/types';

export const palette = {
  dark: {
    bg: '#0F1115',
    card: '#181B22',
    cardAlt: '#20242D',
    border: '#2A2F3A',
    text: '#F1F5F9',
    sub: '#94A3B8',
    primary: '#3B82F6',
    accent: '#A855F7',
    success: '#22C55E',
    warn: '#F59E0B',
    danger: '#EF4444',
  },
  light: {
    bg: '#F8FAFC',
    card: '#FFFFFF',
    cardAlt: '#EEF2F7',
    border: '#E2E8F0',
    text: '#0F172A',
    sub: '#64748B',
    primary: '#3B82F6',
    accent: '#A855F7',
    success: '#16A34A',
    warn: '#F59E0B',
    danger: '#EF4444',
  },
};

export type Theme = typeof palette.dark;

export const fonts = {
  regular: 'Poppins_400Regular',
  medium: 'Poppins_500Medium',
  semibold: 'Poppins_600SemiBold',
  bold: 'Poppins_700Bold',
} as const;

export const categoryMeta: Record<Category, { label: string; color: string; icon: IconName }> = {
  study: { label: 'Study', color: '#3B82F6', icon: 'book' },
  exam: { label: 'Exam Prep', color: '#F59E0B', icon: 'flame' },
  design: { label: 'Freelance Design', color: '#A855F7', icon: 'color-palette' },
};

export const noteColors = ['#FDE68A', '#BFDBFE', '#DDD6FE', '#BBF7D0', '#FBCFE8', '#FED7AA'];

export const habitIcons: IconName[] = [
  'book', 'water', 'phone-portrait', 'brush', 'barbell', 'moon', 'walk', 'leaf',
];
