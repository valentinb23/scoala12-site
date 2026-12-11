// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  applyBannerWindow,
  initDrawer,
  initFilter,
  initForms,
  initTheme,
  initVideos,
} from '../src/scripts/behaviors';

const reset = (html: string) => {
  document.documentElement.dataset.theme = 'light';
  document.body.innerHTML = html;
};
const memory = () => {
  const m = new Map<string, string>();
  return {
    setItem: (k: string, v: string) => void m.set(k, v),
    getItem: (k: string) => m.get(k) ?? null,
  } as unknown as Storage;
};

describe('theme toggle', () => {
  it('toggles, reflects aria-pressed and persists the choice', () => {
    reset('<button data-theme-toggle aria-pressed="false"></button>');
    const store = memory();
    initTheme(document, store);
    const btn = document.querySelector('button')!;
    btn.click();
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(btn.getAttribute('aria-pressed')).toBe('true');
    expect(store.getItem('theme')).toBe('dark');
    btn.click();
    expect(store.getItem('theme')).toBe('light');
  });
});

describe('mobile drawer', () => {
  beforeEach(() =>
    reset(`<button data-menu-open aria-expanded="false" aria-controls="drawer">Menu</button>
      <div id="drawer" hidden><button data-menu-close>x</button><a href="/a">a</a><a href="/b">b</a></div>`),
  );

  it('opens, traps focus with Tab and closes on Escape returning focus', () => {
    initDrawer(document);
    const opener = document.querySelector<HTMLElement>('[data-menu-open]')!;
    const drawer = document.getElementById('drawer')!;
    opener.click();
    expect(drawer.hidden).toBe(false);
    expect(opener.getAttribute('aria-expanded')).toBe('true');
    const last = drawer.querySelectorAll('a')[1] as HTMLElement;
    last.focus();
    const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    last.dispatchEvent(tab);
    expect(tab.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(drawer.querySelector('[data-menu-close]'));
    drawer.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(drawer.hidden).toBe(true);
    expect(document.activeElement).toBe(opener);
  });
});

describe('banner window', () => {
  it('hides an expired banner and keeps a current one', () => {
    reset(
      '<div data-banner data-end="2026-03-01" id="old"></div><div data-banner data-start="2026-01-01" data-end="2026-12-31" id="now"></div>',
    );
    applyBannerWindow(document, new Date('2026-06-01'));
    expect(document.getElementById('old')!.hidden).toBe(true);
    expect(document.getElementById('now')!.hidden).toBe(false);
  });
});

describe('filters (teachers and documents)', () => {
  const html = `<div data-filter-root>
    <input data-filter="q"><select data-filter="level"><option value=""></option><option value="primar">p</option><option value="gimnazial">g</option></select>
    <ul>
      <li data-item data-level="primar" data-text="Popescu Ioana Învățător">1</li>
      <li data-item data-level="gimnazial" data-text="Ionescu Mihai Matematică">2</li>
    </ul><p data-empty hidden></p></div>`;
  const visible = () =>
    [...document.querySelectorAll<HTMLElement>('[data-item]')]
      .filter((i) => !i.hidden)
      .map((i) => i.textContent);

  it('filters by diacritic-insensitive name/subject and by level', () => {
    reset(html);
    initFilter(document);
    const q = document.querySelector<HTMLInputElement>('[data-filter="q"]')!;
    q.value = 'invatator';
    q.dispatchEvent(new Event('input'));
    expect(visible()).toEqual(['1']);
    q.value = '';
    const level = document.querySelector<HTMLSelectElement>('[data-filter="level"]')!;
    level.value = 'gimnazial';
    level.dispatchEvent(new Event('input'));
    expect(visible()).toEqual(['2']);
    q.value = 'zzz';
    q.dispatchEvent(new Event('input'));
    expect(visible()).toEqual([]);
    expect(document.querySelector<HTMLElement>('[data-empty]')!.hidden).toBe(false);
  });
});

describe('click-to-load video', () => {
  it('has no iframe (no third-party request) until play, then uses the no-cookie domain', () => {
    reset('<div data-video="abc123" data-title="T"><button>play</button></div>');
    initVideos(document);
    expect(document.querySelector('iframe')).toBeNull();
    document.querySelector('button')!.click();
    const src = document.querySelector('iframe')!.src;
    expect(src).toContain('youtube-nocookie.com/embed/abc123');
  });
});

describe('ajax forms', () => {
  const formHtml = `<form action="/api/contact" data-ajax>
    <input name="t"><input name="email">
    <p data-error="email" hidden></p><p data-ok hidden></p><p data-fail hidden></p></form>`;
  const submit = async () => {
    document.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    await new Promise((r) => setTimeout(r, 0));
  };

  it('stamps the fill time and shows field errors beside the field on 422', async () => {
    reset(formHtml);
    const fetcher = vi.fn().mockResolvedValue({
      ok: false,
      status: 422,
      json: async () => ({ errors: { email: 'Invalid' } }),
    });
    initForms(document, fetcher as never, () => 123);
    expect(document.querySelector<HTMLInputElement>('[name="t"]')!.value).toBe('123');
    await submit();
    const slot = document.querySelector<HTMLElement>('[data-error="email"]')!;
    expect(slot.hidden).toBe(false);
    expect(slot.textContent).toContain('Invalid');
    expect(document.querySelector('[name="email"]')!.getAttribute('aria-invalid')).toBe('true');
  });

  it('shows success after a 200 and failure on network error', async () => {
    reset(formHtml);
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, status: 200 })
      .mockRejectedValueOnce(new Error('x'));
    initForms(document, fetcher as never);
    await submit();
    expect(document.querySelector<HTMLElement>('[data-ok]')!.hidden).toBe(false);
    await submit();
    expect(document.querySelector<HTMLElement>('[data-fail]')!.hidden).toBe(false);
  });
});
