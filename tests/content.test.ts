import { describe, expect, it } from 'vitest';
import {
  activeBanner,
  filterDocuments,
  getAlbums,
  getEnsembles,
  getPosts,
  getUpcomingEvents,
  paginate,
} from '../src/lib/content';
import { alternatePath, localize, localizedPath, stripLang } from '../src/lib/i18n';
import type { Post, SchoolEvent } from '../src/lib/types';

const post = (id: string, date: string, extra: Record<string, unknown> = {}): Post =>
  ({
    id,
    slug: id,
    date,
    ro: { title: `ro-${id}` },
    en: { title: `en-${id}` },
    translationReviewed: false,
    ...extra,
  }) as unknown as Post;

describe('publishing gates', () => {
  it('hides drafts and unapproved children media, sorts newest first', () => {
    const result = getPosts([
      post('a', '2026-01-01'),
      post('b', '2026-03-01'),
      post('draft', '2026-04-01', { draft: true }),
      post('kids', '2026-05-01', { containsChildren: true }),
      post('kids-ok', '2026-02-01', { containsChildren: true, approvedByPrincipal: true }),
    ]);
    expect(result.map((p) => p.id)).toEqual(['b', 'kids-ok', 'a']);
  });

  it('never exposes unapproved children media from the real data', () => {
    expect(getAlbums().every((a) => !a.containsChildren || a.approvedByPrincipal)).toBe(true);
    for (const e of getEnsembles()) {
      expect(e.videos).toHaveLength(0);
    }
  });
});

describe('events, banner, pagination, documents', () => {
  const ev = (id: string, start: string, end?: string): SchoolEvent =>
    ({
      id,
      slug: id,
      start,
      end,
      ro: { title: id },
      translationReviewed: false,
    }) as unknown as SchoolEvent;

  it('keeps events until their end date', () => {
    const now = new Date('2026-03-14T10:00:00Z');
    const ids = getUpcomingEvents(now, [
      ev('past', '2026-03-01'),
      ev('today', '2026-03-14'),
      ev('multi', '2026-03-10', '2026-03-20'),
    ]).map((e) => e.id);
    expect(ids).toEqual(['multi', 'today']);
  });

  it('honours banner enabled flag and date window', () => {
    const b = { enabled: true, text: { ro: 'x' }, start: '2026-03-01', end: '2026-03-31' } as never;
    expect(activeBanner(b, new Date('2026-02-28'))).toBeUndefined();
    expect(activeBanner(b, new Date('2026-03-31'))).toBeDefined();
    expect(activeBanner(b, new Date('2026-04-01'))).toBeUndefined();
    expect(
      activeBanner({ ...(b as object), enabled: false } as never, new Date('2026-03-10')),
    ).toBeUndefined();
  });

  it('clamps pagination pages', () => {
    const items = [1, 2, 3, 4, 5];
    expect(paginate(items, 99, 2)).toEqual({ items: [5], page: 3, totalPages: 3 });
    expect(paginate([], 1, 2).totalPages).toBe(1);
  });

  it('filters documents by category and year', () => {
    const docs = [
      { category: 'A', year: '2024' },
      { category: 'B', year: '2024' },
    ] as never[];
    expect(filterDocuments(docs, { category: 'A' })).toHaveLength(1);
    expect(filterDocuments(docs, { year: '2024' })).toHaveLength(2);
  });
});

describe('i18n', () => {
  const doc = { ro: { title: 'RO' }, en: { title: 'EN' }, translationReviewed: false };

  it('falls back to Romanian until English is reviewed', () => {
    expect(localize(doc, 'en')).toEqual({ fields: { title: 'RO' }, fallback: true });
    expect(localize({ ...doc, translationReviewed: true }, 'en').fields.title).toBe('EN');
    expect(localize(doc, 'en', { allowUnreviewed: true }).fields.title).toBe('EN');
    expect(localize(doc, 'ro').fallback).toBe(false);
  });

  it('builds and switches language paths', () => {
    expect(localizedPath('/contact', 'en')).toBe('/en/contact/');
    expect(localizedPath('/contact/', 'ro')).toBe('/contact/');
    expect(stripLang('/en/contact/')).toEqual({ lang: 'en', path: '/contact/' });
    expect(stripLang('/en')).toEqual({ lang: 'en', path: '/' });
    expect(alternatePath('/en/noutati/', 'ro')).toBe('/noutati/');
    expect(alternatePath('/noutati/', 'en')).toBe('/en/noutati/');
  });
});
