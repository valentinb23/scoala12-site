import { getAlbums, getEnsembles, getPages, getPosts, paginate } from './content';

export const POSTS_PER_PAGE = 6;

export type ViewName =
  | 'home'
  | 'enrollment'
  | 'news'
  | 'post'
  | 'teachers'
  | 'documents'
  | 'galleries'
  | 'album'
  | 'ensembles'
  | 'ensemble'
  | 'magazine'
  | 'contact'
  | 'search'
  | 'privacy'
  | 'page'
  | 'newsletter-confirmed';

export interface Route {
  /** Path without language prefix; always starts and ends with "/". */
  path: string;
  view: ViewName;
  slug?: string;
  page?: number;
}

export function allRoutes(): Route[] {
  const routes: Route[] = [
    { path: '/', view: 'home' },
    { path: '/inscriere/', view: 'enrollment' },
    { path: '/profesori/', view: 'teachers' },
    { path: '/documente/', view: 'documents' },
    { path: '/galerie/', view: 'galleries' },
    { path: '/ansambluri/', view: 'ensembles' },
    { path: '/revista/', view: 'magazine' },
    { path: '/contact/', view: 'contact' },
    { path: '/cautare/', view: 'search' },
    { path: '/confidentialitate/', view: 'privacy' },
    { path: '/confirmare-newsletter/', view: 'newsletter-confirmed' },
  ];
  const posts = getPosts();
  routes.push({ path: '/noutati/', view: 'news', page: 1 });
  const { totalPages } = paginate(posts, 1, POSTS_PER_PAGE);
  for (let p = 2; p <= totalPages; p++)
    routes.push({ path: `/noutati/pagina/${p}/`, view: 'news', page: p });
  for (const post of posts)
    routes.push({ path: `/noutati/${post.slug}/`, view: 'post', slug: post.slug });
  for (const a of getAlbums())
    routes.push({ path: `/galerie/${a.slug}/`, view: 'album', slug: a.slug });
  for (const e of getEnsembles())
    routes.push({ path: `/ansambluri/${e.slug}/`, view: 'ensemble', slug: e.slug });
  for (const pg of getPages()) routes.push({ path: `/${pg.slug}/`, view: 'page', slug: pg.slug });
  return routes;
}

/** Astro param ("" for home) for a route path. */
export const toParam = (path: string): string | undefined => {
  const s = path.replace(/^\/|\/$/g, '');
  return s === '' ? undefined : s;
};
