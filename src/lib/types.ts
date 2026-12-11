export type Lang = 'ro' | 'en';
export const LANGS: Lang[] = ['ro', 'en'];
export const DEFAULT_LANG: Lang = 'ro';

export interface Fields {
  title: string;
  summary?: string;
  bodyHtml?: string;
}

/** Content that exists in Romanian and may have an English draft awaiting teacher review. */
export interface Translatable {
  ro: Fields;
  en?: Fields;
  translationReviewed?: boolean;
}

/** Publishing gates enforced both in the CMS (validation) and again at build time. */
export interface Gated {
  draft?: boolean;
  containsChildren?: boolean;
  approvedByPrincipal?: boolean;
}

export interface Image {
  src: string;
  alt: string;
}

export interface Post extends Translatable, Gated {
  id: string;
  slug: string;
  date: string;
  category: 'Anunțuri' | 'Evenimente' | 'Concursuri' | 'Admitere';
  cover?: Image;
  videoId?: string;
  attachments?: { label: string; href: string }[];
}

export interface SchoolEvent extends Translatable, Gated {
  id: string;
  slug: string;
  start: string;
  end?: string;
  place: string;
}

export interface Teacher {
  id: string;
  name: string;
  level: 'conducere' | 'primar' | 'gimnazial';
  subjects: string[];
}

export interface DocumentItem extends Gated {
  id: string;
  title: { ro: string; en?: string };
  translationReviewed?: boolean;
  category: string;
  year: string;
  href: string;
  sizeKb?: number;
  archived?: boolean;
}

export interface Album extends Translatable, Gated {
  id: string;
  slug: string;
  date: string;
  images: Image[];
}

export interface Magazine {
  id: string;
  title: string;
  issue: string;
  year: string;
  pdf: string;
}

export interface Page extends Translatable, Gated {
  id: string;
  slug: string;
  section: string;
}

export interface Ensemble extends Translatable, Gated {
  id: string;
  slug: string;
  videos: (Gated & { id: string; title: string })[];
  images: (Gated & Image)[];
}

export interface NavItem {
  label: { ro: string; en?: string };
  href: string;
  children?: NavItem[];
}

export interface Banner {
  enabled: boolean;
  text: { ro: string; en?: string };
  link?: string;
  start?: string;
  end?: string;
}

export interface Settings {
  name: string;
  address: string;
  phone: string;
  email: string;
  mapQuery: string;
  schedule: { day: { ro: string; en: string }; hours: { ro: string; en: string } }[];
  banner: Banner;
}

export interface EnrollmentStep {
  ro: { title: string; text: string };
  en?: { title: string; text: string };
}

export interface Enrollment extends Gated {
  year: string;
  period: { ro: string; en?: string };
  translationReviewed?: boolean;
  steps: EnrollmentStep[];
  groups: {
    title: { ro: string; en?: string };
    links: { label: string; href: string }[];
  }[];
  phoneNote?: { ro: string; en?: string };
  admissions: { slug: string; title: { ro: string; en?: string }; href: string }[];
}
