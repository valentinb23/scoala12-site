import { execSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { getNavigation } from '../src/lib/content';
import { allRoutes } from '../src/lib/routes';

const OUT = join(process.cwd(), '.vercel/output/static');
const page = (lang: 'ro' | 'en', path: string) =>
  readFileSync(join(OUT, lang === 'en' ? 'en' : '', path, 'index.html'), 'utf8');

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

beforeAll(() => {
  const env = Object.fromEntries(
    Object.entries(process.env).filter(
      ([k]) => !/^(VITEST|VITE|MODE|DEV|PROD|BASE_URL|SSR)/.test(k),
    ),
  );
  execSync('npm run build', {
    stdio: 'ignore',
    cwd: process.cwd(),
    env: { ...env, NODE_ENV: 'production' },
  });
}, 180_000);

describe('built site', () => {
  it('renders every route in both languages', () => {
    for (const r of allRoutes()) {
      expect(existsSync(join(OUT, r.path, 'index.html')), `ro ${r.path}`).toBe(true);
      expect(existsSync(join(OUT, 'en', r.path, 'index.html')), `en ${r.path}`).toBe(true);
    }
  });

  it('sets language, canonical and alternate links', () => {
    const en = page('en', '/contact/');
    expect(en).toContain('<html lang="en"');
    expect(en).toMatch(/hreflang="ro" href="[^"]+\/contact\/"/);
    expect(en).toMatch(/hreflang="en" href="[^"]+\/en\/contact\/"/);
    expect(page('ro', '/contact/')).toContain('<html lang="ro"');
  });

  it('falls back to Romanian with a notice while English is unreviewed', () => {
    const en = page('en', '/noutati/olimpiada-la-limba-engleza-14-03-2026/');
    expect(en).toContain('This page is not yet available in English');
    expect(en).toContain('Olimpiada la Limba engleză');
    expect(en).not.toContain('English Language Olympiad –');
  });

  it('never publishes unapproved children media', () => {
    const all = walk(OUT)
      .filter((f) => f.endsWith('.html'))
      .map((f) => readFileSync(f, 'utf8'))
      .join('\n');
    for (const leaked of ['San-Remo-2023', 'san-remo-2023', '8cJTmB5e184', 'GuUniJSy9lk']) {
      expect(all.includes(leaked), leaked).toBe(false);
    }
  });

  it('opens every menu item in both languages', () => {
    const hrefs = getNavigation().flatMap((i) => [
      i.href,
      ...(i.children ?? []).map((c) => c.href),
    ]);
    for (const h of hrefs) {
      const p = h.split('#')[0];
      expect(existsSync(join(OUT, p, 'index.html')), p).toBe(true);
      expect(existsSync(join(OUT, 'en', p, 'index.html')), `en ${p}`).toBe(true);
    }
  });

  it('indexes news and documents for search, separately per language', () => {
    expect(existsSync(join(OUT, 'pagefind/pagefind.js'))).toBe(true);
    const fragments = walk(join(OUT, 'pagefind')).filter((f) => f.endsWith('.pf_fragment'));
    expect(fragments.length).toBeGreaterThan(10);
    const langs = readdirSync(join(OUT, 'pagefind')).filter((f) => f.startsWith('pagefind-entry'));
    expect(langs.length).toBeGreaterThan(0);
  });

  it('embeds no third-party frames on ensemble pages before interaction', () => {
    expect(page('ro', '/ansambluri/roata-soarelui/')).not.toContain('<iframe');
  });
});
