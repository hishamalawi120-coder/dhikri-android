import { FontSizeOption } from '../types/dhikri';

export function stripArabicTashkeel(input: string): string {
  return input
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .trim();
}

export function getDhikrFontSizeClass(size: FontSizeOption): string {
  switch (size) {
    case 'small':
      return 'text-lg leading-[2.0]';
    case 'medium':
      return 'text-xl leading-[2.15]';
    case 'large':
      return 'text-2xl leading-[2.25]';
    case 'xlarge':
      return 'text-[28px] leading-[2.35]';
  }
}

export function formatRepeatLabel(repeat: number): string {
  if (repeat === 1) return 'مرة واحدة';
  if (repeat === 2) return 'مرتان';
  if (repeat <= 10) return `${repeat} مرات`;
  return `${repeat} مرة`;
}
