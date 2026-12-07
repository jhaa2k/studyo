import { Category, IconName } from '../lib/types';

export const palette = {
  dark: {
    bg: '#111B19',
    card: '#182723',
    cardAlt: '#21342E',
    border: '#334941',
    text: '#F3F8F3',
    sub: '#AFC5BA',
    primary: '#22674F',
    accent: '#89D6AC',
    success: '#22C55E',
    warn: '#F59E0B',
    danger: '#EF4444',
  },
  light: {
    bg: '#F3F6F1',
    card: '#FFFFFF',
    cardAlt: '#E5EEE6',
    border: '#CDDCD2',
    text: '#182C23',
    sub: '#466154',
    primary: '#22674F',
    accent: '#236C54',
    success: '#166445',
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
  revision: { label: 'Revision', color: '#378067', icon: 'refresh-circle' },
  design: { label: 'Other', color: '#7864A5', icon: 'archive-outline' },
};

export const noteColors = ['#FDE68A', '#BFDBFE', '#DDD6FE', '#BBF7D0', '#FBCFE8', '#FED7AA'];

export const habitIcons: IconName[] = [
  'book', 'water', 'phone-portrait', 'brush', 'barbell', 'moon', 'walk', 'leaf',
];
