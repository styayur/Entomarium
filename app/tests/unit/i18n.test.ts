import { describe, it, expect, beforeEach } from 'vitest';
import { t, s, setMode, getMode, orderLabel } from '../../src/core/i18n';

describe('i18n', () => {
  beforeEach(() => { localStorage.clear(); setMode('both'); });

  it('defaults to bilingual mode', () => { expect(getMode()).toBe('both'); });

  it('renders zh/en separately', () => {
    const x = { 'zh-CN': '鞘翅目', en: 'Coleoptera' };
    setMode('zh-CN'); expect(t(x)).toBe('鞘翅目');
    setMode('en'); expect(t(x)).toBe('Coleoptera');
  });

  it('combines both languages when they differ', () => {
    setMode('both');
    const out = t({ 'zh-CN': '鞘翅目', en: 'Coleoptera' });
    expect(out).toContain('鞘翅目');
    expect(out).toContain('Coleoptera');
  });

  it('falls back to scientific name when a locale is missing', () => {
    setMode('zh-CN');
    expect(t({ en: 'Coleoptera' } as any)).toBe('Coleoptera');
  });

  it('orderLabel respects mode', () => {
    setMode('en'); expect(orderLabel('Coleoptera', '鞘翅目')).toBe('Coleoptera');
    setMode('zh-CN'); expect(orderLabel('Coleoptera', '鞘翅目')).toBe('鞘翅目');
    setMode('both'); expect(orderLabel('Coleoptera', '鞘翅目')).toContain('鞘翅目');
  });

  it('exposes UI chrome strings', () => {
    setMode('en'); expect(s('navTaxonomy')).toBe('Taxonomy');
    setMode('zh-CN'); expect(s('navTaxonomy')).toBe('分类');
  });
});
