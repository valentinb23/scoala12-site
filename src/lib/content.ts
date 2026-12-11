import type {
  Album,
  Banner,
  DocumentItem,
  Ensemble,
  Gated,
  Magazine,
  NavItem,
  Page,
  Post,
  SchoolEvent,
  Settings,
  Teacher,
  Enrollment,
} from './types';
import posts from '../data/posts.json';
import events from '../data/events.json';
import teachers from '../data/teachers.json';
import documents from '../data/documents.json';
import albums from '../data/albums.json';
import magazines from '../data/magazines.json';
import pages from '../data/pages.json';
import ensembles from '../data/ensembles.json';
import navigation from '../data/navigation.json';
import settings from '../data/settings.json';
import enrollment from '../data/enrollment.json';

/**
 * Data access boundary. Today it reads local sample content migrated from the old site;
 * the Sanity adapter replaces these imports (task 4.4) without changing callers.
 * Every collection goes through isPublishable so the approval gates also hold at build time.
 */
export function isPublishable(item: Gated): boolean {
  if (item.draft) return false;
  if (item.containsChildren && !item.approvedByPrincipal) return false;
  return true;
}

export const published = <T extends Gated>(items: T[]): T[] => items.filter(isPublishable);

export const byDateDesc = <T extends { date: string }>(items: T[]): T[] =>
  [...items].sort((a, b) => b.date.localeCompare(a.date));

export function getPosts(source: Post[] = posts as Post[]): Post[] {
  return byDateDesc(published(source));
}

export function getPost(slug: string): Post | undefined {
  return getPosts().find((p) => p.slug === slug);
}

export function paginate<T>(items: T[], page: number, perPage: number) {
  const totalPages = Math.max(1, Math.ceil(items.length / perPage));
  const current = Math.min(Math.max(1, page), totalPages);
  return {
    items: items.slice((current - 1) * perPage, current * perPage),
    page: current,
    totalPages,
  };
}

export function getUpcomingEvents(now: Date, source: SchoolEvent[] = events as SchoolEvent[]) {
  const today = now.toISOString().slice(0, 10);
  return published(source)
    .filter((e) => (e.end ?? e.start) >= today)
    .sort((a, b) => a.start.localeCompare(b.start));
}

export const getEvents = () => published(events as SchoolEvent[]);

export const getTeachers = (): Teacher[] => teachers as Teacher[];

export function getDocuments(opts: { includeArchived?: boolean } = {}): DocumentItem[] {
  return published(documents as DocumentItem[]).filter((d) => opts.includeArchived || !d.archived);
}

export function filterDocuments(
  docs: DocumentItem[],
  filter: { category?: string; year?: string },
): DocumentItem[] {
  return docs.filter(
    (d) =>
      (!filter.category || d.category === filter.category) &&
      (!filter.year || d.year === filter.year),
  );
}

export const getAlbums = (): Album[] => byDateDesc(published(albums as Album[]));
export const getAlbum = (slug: string) => getAlbums().find((a) => a.slug === slug);
export const getMagazines = (): Magazine[] => magazines as Magazine[];
export const getPages = (): Page[] => published(pages as Page[]);
export const getPage = (slug: string) => getPages().find((p) => p.slug === slug);
export const getEnsembles = (): Ensemble[] =>
  published(ensembles as Ensemble[]).map((e) => ({
    ...e,
    videos: published(e.videos),
    images: published(e.images),
  }));
export const getNavigation = (): NavItem[] => navigation as NavItem[];
export const getSettings = (): Settings => settings as Settings;
export const getEnrollment = (): Enrollment => enrollment as Enrollment;

/** Banner shown only when enabled and inside its optional date window (inclusive). */
export function activeBanner(banner: Banner, now: Date): Banner | undefined {
  if (!banner.enabled) return undefined;
  const today = now.toISOString().slice(0, 10);
  if (banner.start && today < banner.start) return undefined;
  if (banner.end && today > banner.end) return undefined;
  return banner;
}
