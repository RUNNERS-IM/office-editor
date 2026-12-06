import { describe, expect, it } from 'vitest';
import { languageFontMatcher, orderFontsForLanguage } from '../../lib/onlyoffice/guards/font-order';

const catalog = [
  'Arial',
  'Calibri',
  'Carlito',
  'Noto Sans JP',
  'Noto Sans KR',
  'Noto Sans KR Light',
  'Noto Sans SC',
  '나눔고딕',
  '나눔명조',
  '经典仿宋简',
].map((name) => ({ name }));

describe('font picker order by interface language', () => {
  it('puts Korean families first on a Korean screen, in the vendor order', () => {
    const ordered = orderFontsForLanguage(catalog, 'ko').map((font) => font.name);
    expect(ordered.slice(0, 4)).toEqual(['Noto Sans KR', 'Noto Sans KR Light', '나눔고딕', '나눔명조']);
    expect(ordered.slice(4)).toEqual(['Arial', 'Calibri', 'Carlito', 'Noto Sans JP', 'Noto Sans SC', '经典仿宋简']);
  });

  it('reads regional locale tags', () => {
    expect(orderFontsForLanguage(catalog, 'ko-KR')[0].name).toBe('Noto Sans KR');
    expect(orderFontsForLanguage(catalog, 'ja')[0].name).toBe('Noto Sans JP');
    expect(
      orderFontsForLanguage(catalog, 'zh-TW')
        .map((font) => font.name)
        .slice(0, 2),
    ).toEqual(['Noto Sans SC', '经典仿宋简']);
  });

  it('keeps the vendor order for Latin-script languages', () => {
    expect(languageFontMatcher('en')).toBeNull();
    expect(orderFontsForLanguage(catalog, 'de')).toBe(catalog);
    expect(orderFontsForLanguage(catalog, '')).toBe(catalog);
  });

  it('returns the same list when the language fonts are already first', () => {
    const ordered = orderFontsForLanguage(catalog, 'ko');
    expect(orderFontsForLanguage(ordered, 'ko')).toBe(ordered);
  });

  it('keeps the list when no family matches', () => {
    const latin = [{ name: 'Arial' }, { name: 'Calibri' }];
    expect(orderFontsForLanguage(latin, 'ko')).toBe(latin);
  });
});
