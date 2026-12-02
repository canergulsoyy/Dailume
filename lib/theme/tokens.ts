/**
 * Tema token'ları (PLAN 5.11). Bileşenlerde sabit renk yazılmaz; her şey buradan gelir.
 *
 * Kararlar (mobile-design skill):
 * - Koyu modda saf siyah/beyaz yok: arka plan #101214 (OLED dostu, "smear" yok), metin #E9EAEC.
 * - Vurgu renkleri koyu modda daha açık ve daha az doygun tonlara geçer.
 * - Semantik renkler (doğru/yanlış) vurgu renginden ayrıdır; yalnızca renge
 *   güvenilmez, her zaman ikon/metin ile birlikte kullanılır.
 * - Yazı: sistem fontu (SF Pro / Roboto), Dinamik Yazı/sp ölçeklemesine açık.
 */

export type ColorMode = 'light' | 'dark';
export type ThemePreference = 'light' | 'dark' | 'system';
export type AccentName = 'ocean' | 'forest' | 'sunset' | 'lavender' | 'graphite' | 'pomegranate';
export type FontSizePreference = 'small' | 'normal' | 'large';
export type CardStyle = 'flat' | 'gradient';

export interface AccentPalette {
  nameTr: string;
  light: { accent: string; onAccent: string; accentSoft: string; accentText: string };
  dark: { accent: string; onAccent: string; accentSoft: string; accentText: string };
}

/**
 * accent: dolgu (buton); onAccent: dolgu üzerindeki metin;
 * accentSoft: hafif zemin (seçili çip); accentText: zemin üzerinde vurgu metni (≥4.5:1).
 */
export const ACCENTS: Record<AccentName, AccentPalette> = {
  ocean: {
    nameTr: 'Okyanus',
    light: { accent: '#0B63B6', onAccent: '#FFFFFF', accentSoft: '#E3EEF9', accentText: '#0A5AA6' },
    dark: { accent: '#7CB8F2', onAccent: '#08243F', accentSoft: '#16283A', accentText: '#8CC2F5' },
  },
  forest: {
    nameTr: 'Orman',
    light: { accent: '#1D7348', onAccent: '#FFFFFF', accentSoft: '#E2F1E8', accentText: '#1A6A42' },
    dark: { accent: '#7FCDA3', onAccent: '#0B2A1B', accentSoft: '#15281E', accentText: '#8DD5AE' },
  },
  sunset: {
    nameTr: 'Gün batımı',
    light: { accent: '#B8481A', onAccent: '#FFFFFF', accentSoft: '#FBE9E0', accentText: '#A84117' },
    dark: { accent: '#F2A27A', onAccent: '#3A1607', accentSoft: '#33211A', accentText: '#F4AD8A' },
  },
  lavender: {
    nameTr: 'Lavanta',
    light: { accent: '#6A4BB8', onAccent: '#FFFFFF', accentSoft: '#EEE9F8', accentText: '#5F42A8' },
    dark: { accent: '#BBA6EE', onAccent: '#24174A', accentSoft: '#241E35', accentText: '#C4B2F0' },
  },
  graphite: {
    nameTr: 'Grafit',
    light: { accent: '#3A4450', onAccent: '#FFFFFF', accentSoft: '#E8EBEE', accentText: '#36404B' },
    dark: { accent: '#B9C3CE', onAccent: '#1A1F25', accentSoft: '#22272D', accentText: '#C3CCD6' },
  },
  pomegranate: {
    nameTr: 'Nar',
    light: { accent: '#B0263F', onAccent: '#FFFFFF', accentSoft: '#F9E3E7', accentText: '#A1223A' },
    dark: { accent: '#F2939F', onAccent: '#3D0B14', accentSoft: '#351E23', accentText: '#F4A2AC' },
  },
};

export interface ColorTokens {
  background: string;
  surface: string;
  surfaceRaised: string;
  border: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  onAccent: string;
  accentSoft: string;
  accentText: string;
  success: string;
  successSoft: string;
  danger: string;
  dangerSoft: string;
  warning: string;
  warningSoft: string;
  streak: string;
  overlay: string;
  /** Kart gradyanı (kart stili "gradyan" iken) */
  gradientFrom: string;
  gradientTo: string;
  /** Isı haritası 0-4 kademeleri */
  heat: [string, string, string, string, string];
  /** SRS durum rozetleri */
  stateNew: string;
  stateLearning: string;
  stateReview: string;
}

const NEUTRAL: Record<ColorMode, Omit<ColorTokens, 'accent' | 'onAccent' | 'accentSoft' | 'accentText' | 'gradientFrom' | 'gradientTo' | 'heat'>> = {
  light: {
    background: '#F6F7F9',
    surface: '#FFFFFF',
    surfaceRaised: '#FFFFFF',
    border: '#DDE1E6',
    text: '#14171A',
    textSecondary: '#4A535C',
    textMuted: '#5F6871',
    success: '#1B7A43',
    successSoft: '#E1F3E8',
    danger: '#B3261E',
    dangerSoft: '#FBE7E6',
    warning: '#8A5A00',
    warningSoft: '#FFF1D6',
    streak: '#C2410C',
    overlay: '#0000008C',
    stateNew: '#5F6871',
    stateLearning: '#8A5A00',
    stateReview: '#1B7A43',
  },
  dark: {
    background: '#101214',
    surface: '#1A1D21',
    surfaceRaised: '#23272C',
    border: '#343A41',
    text: '#E9EAEC',
    textSecondary: '#B5BBC2',
    textMuted: '#9AA1A9',
    success: '#7DD3A0',
    successSoft: '#16291E',
    danger: '#F2A09A',
    dangerSoft: '#3A1B19',
    warning: '#F3C76B',
    warningSoft: '#33290F',
    streak: '#FDA46A',
    overlay: '#000000B3',
    stateNew: '#9AA1A9',
    stateLearning: '#F3C76B',
    stateReview: '#7DD3A0',
  },
};

export function buildColors(mode: ColorMode, accentName: AccentName): ColorTokens {
  const a = ACCENTS[accentName][mode];
  const n = NEUTRAL[mode];
  const heat: ColorTokens['heat'] =
    mode === 'light'
      ? [n.border, a.accentSoft, mixHex(a.accentSoft, a.accent, 0.4), mixHex(a.accentSoft, a.accent, 0.7), a.accent]
      : [n.surfaceRaised, mixHex(n.surfaceRaised, a.accent, 0.25), mixHex(n.surfaceRaised, a.accent, 0.5), mixHex(n.surfaceRaised, a.accent, 0.75), a.accent];
  return {
    ...n,
    ...a,
    gradientFrom: mode === 'light' ? a.accentSoft : n.surfaceRaised,
    gradientTo: mode === 'light' ? n.surface : a.accentSoft,
    heat,
  };
}

export function mixHex(a: string, b: string, t: number): string {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `#${pa
    .map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()}`;
}

// --- Boşluk, köşe, dokunma hedefi ---

export const space = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;
export const radius = { sm: 8, md: 12, lg: 16, xl: 24, pill: 999 } as const;

/** iOS 44pt / Android 48dp; ikisini de karşılayan tek alt sınır. */
export const touch = { min: 48, comfortable: 56, primary: 56 } as const;

// --- Yazı ölçeği ---

export const FONT_SCALE: Record<FontSizePreference, number> = { small: 0.9, normal: 1, large: 1.15 };

export interface TypeStyle {
  fontSize: number;
  lineHeight: number;
  fontWeight: '400' | '500' | '600' | '700';
  letterSpacing?: number;
}

const BASE_TYPE = {
  display: { fontSize: 40, lineHeight: 46, fontWeight: '700', letterSpacing: -0.5 },
  title1: { fontSize: 28, lineHeight: 34, fontWeight: '700', letterSpacing: -0.3 },
  title2: { fontSize: 22, lineHeight: 28, fontWeight: '700' },
  title3: { fontSize: 19, lineHeight: 24, fontWeight: '600' },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 24, fontWeight: '400' },
  callout: { fontSize: 15, lineHeight: 21, fontWeight: '400' },
  label: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
  footnote: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '500' },
} as const satisfies Record<string, TypeStyle>;

export type TypeName = keyof typeof BASE_TYPE;

export function buildTypography(pref: FontSizePreference): Record<TypeName, TypeStyle> {
  const k = FONT_SCALE[pref];
  const out = {} as Record<TypeName, TypeStyle>;
  (Object.keys(BASE_TYPE) as TypeName[]).forEach((name) => {
    const s = BASE_TYPE[name] as TypeStyle;
    out[name] = {
      ...s,
      fontSize: Math.round(s.fontSize * k),
      lineHeight: Math.round(s.lineHeight * k),
    };
  });
  return out;
}

export const motion = {
  fast: 150,
  normal: 250,
  slow: 400,
} as const;

export interface Theme {
  mode: ColorMode;
  accentName: AccentName;
  colors: ColorTokens;
  type: Record<TypeName, TypeStyle>;
  space: typeof space;
  radius: typeof radius;
  touch: typeof touch;
  cardStyle: CardStyle;
  reduceMotion: boolean;
}

export function buildTheme(opts: {
  mode: ColorMode;
  accent: AccentName;
  fontSize: FontSizePreference;
  cardStyle: CardStyle;
  reduceMotion: boolean;
}): Theme {
  return {
    mode: opts.mode,
    accentName: opts.accent,
    colors: buildColors(opts.mode, opts.accent),
    type: buildTypography(opts.fontSize),
    space,
    radius,
    touch,
    cardStyle: opts.cardStyle,
    reduceMotion: opts.reduceMotion,
  };
}

export function resolveMode(pref: ThemePreference, system: ColorMode | null | undefined): ColorMode {
  if (pref === 'system') return system === 'dark' ? 'dark' : 'light';
  return pref;
}
