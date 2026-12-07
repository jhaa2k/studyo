export const paper = {
  lemon: '#FDE68A',
  sky: '#BFDBFE',
  lilac: '#DDD6FE',
  mint: '#BBF7D0',
  rose: '#FBCFE8',
  peach: '#FED7AA',
} as const;

export type PaperTone = keyof typeof paper;
const tones = Object.keys(paper) as PaperTone[];
export const noteColors = Object.values(paper);

const lightInk = {
  lemon: '#624715', sky: '#244875', lilac: '#493968',
  mint: '#1C503B', rose: '#64374E', peach: '#683D24',
} satisfies Record<PaperTone, string>;

function blend(base: string, color: string, share: number) {
  const read = (hex: string, i: number) => Number.parseInt(hex.slice(i, i + 2), 16);
  return '#' + [1, 3, 5].map((i) => Math.round(read(base, i) * (1 - share) + read(color, i) * share)
    .toString(16).padStart(2, '0')).join('');
}

export function paperStyle(tone: PaperTone, dark: boolean, prominent = false) {
  const color = paper[tone];
  const base = dark ? '#18211E' : '#FFFFFF';
  return {
    surface: blend(base, color, dark ? prominent ? 0.19 : 0.12 : prominent ? 0.72 : 0.40),
    border: blend(base, color, dark ? 0.37 : 0.86),
    ink: dark ? '#F3F8F3' : '#182C23',
    accent: dark ? color : lightInk[tone],
    action: lightInk[tone],
    actionText: '#FFFFFF',
  };
}

// Stable variation for each habit; reordering or reopening never changes its color.
export function stablePaper(id: string): PaperTone {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (Math.imul(31, hash) + id.charCodeAt(i)) | 0;
  return tones[(hash >>> 0) % tones.length];
}
