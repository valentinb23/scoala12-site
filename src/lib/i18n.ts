import type { Fields, Lang, Translatable } from './types';
import { DEFAULT_LANG } from './types';

export interface Localized<F> {
  fields: F;
  /** True when English was requested but Romanian text is shown instead. */
  fallback: boolean;
}

/** Whether unreviewed English may be shown (local development preview only). */
export function allowUnreviewed(): boolean {
  return Boolean(import.meta.env?.DEV);
}

export function localize<T extends Translatable>(
  doc: T,
  lang: Lang,
  opts: { allowUnreviewed?: boolean } = {},
): Localized<Fields> {
  if (lang === 'en' && doc.en && (doc.translationReviewed || opts.allowUnreviewed)) {
    return { fields: doc.en, fallback: false };
  }
  return { fields: doc.ro, fallback: lang === 'en' };
}

/** Pick a plain {ro,en} label; English only when present. */
export function pick(label: { ro: string; en?: string }, lang: Lang, reviewed = true): string {
  return lang === 'en' && label.en && reviewed ? label.en : label.ro;
}

export function localizedPath(path: string, lang: Lang): string {
  const clean = path.startsWith('/') ? path : `/${path}`;
  const withSlash =
    clean.endsWith('/') || clean.includes('.') || clean.includes('#') ? clean : `${clean}/`;
  return lang === DEFAULT_LANG ? withSlash : `/en${withSlash}`;
}

export function stripLang(pathname: string): { lang: Lang; path: string } {
  if (pathname === '/en' || pathname.startsWith('/en/')) {
    return { lang: 'en', path: pathname.slice(3) || '/' };
  }
  return { lang: 'ro', path: pathname };
}

export function alternatePath(pathname: string, to: Lang): string {
  return localizedPath(stripLang(pathname).path, to);
}

/** Localize a document using the build-wide reviewed/dev preview policy. */
export const loc = <T extends Translatable>(doc: T, lang: Lang) =>
  localize(doc, lang, { allowUnreviewed: allowUnreviewed() });

export const formatDate = (iso: string, lang: Lang): string =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString(lang === 'ro' ? 'ro-RO' : 'en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
