import { contrastRatio } from './contrast';
import { ACCENTS, AccentName, buildColors, buildTypography, ColorMode, resolveMode } from './tokens';

const modes: ColorMode[] = ['light', 'dark'];
const accents = Object.keys(ACCENTS) as AccentName[];

describe('tema kontrastı (PLAN 5.11: en az 4.5:1)', () => {
  for (const mode of modes) {
    for (const accent of accents) {
      const c = buildColors(mode, accent);
      it(`${mode}/${accent}: metinler zemin ve yüzeyde okunur`, () => {
        for (const fg of [c.text, c.textSecondary, c.textMuted, c.accentText, c.success, c.danger, c.warning]) {
          expect(contrastRatio(fg, c.background)).toBeGreaterThanOrEqual(4.5);
          expect(contrastRatio(fg, c.surface)).toBeGreaterThanOrEqual(4.5);
        }
      });
      it(`${mode}/${accent}: vurgu dolgusu üzerindeki metin okunur`, () => {
        expect(contrastRatio(c.onAccent, c.accent)).toBeGreaterThanOrEqual(4.5);
      });
      it(`${mode}/${accent}: vurgu metni soft zeminde okunur`, () => {
        expect(contrastRatio(c.accentText, c.accentSoft)).toBeGreaterThanOrEqual(4.5);
      });
    }
  }
});

describe('yazı ölçeği', () => {
  it('büyük ayar gövde metnini büyütür, küçük ayar 11pt altına inmez', () => {
    expect(buildTypography('large').body.fontSize).toBeGreaterThan(buildTypography('normal').body.fontSize);
    const small = buildTypography('small');
    for (const s of Object.values(small)) expect(s.fontSize).toBeGreaterThanOrEqual(11);
  });
});

describe('resolveMode', () => {
  it('sistem tercihini izler', () => {
    expect(resolveMode('system', 'dark')).toBe('dark');
    expect(resolveMode('system', null)).toBe('light');
    expect(resolveMode('dark', 'light')).toBe('dark');
  });
});
