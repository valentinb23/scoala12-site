// Regenerates src/data/pages.json and src/data/teachers.json from content-src/pages (old WordPress export).
// Usage: node scripts/migrate-content.mjs   (needs content-src/pages, see issue #1/#2)
import { readFileSync, writeFileSync } from 'node:fs';

const src = (slug) => JSON.parse(readFileSync(new URL(`../content-src/pages/${slug}.json`, import.meta.url), 'utf8'));
const decode = (s) =>
  s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#8211;/g, '–').replace(/&#8217;/g, '’');

function clean(html) {
  return html
    .replace(/<(style|script|iframe|video|noscript)[\s\S]*?<\/\1>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(\/?)(div|span|section|figure|figcaption|font|center)\b[^>]*>/gi, '')
    .replace(/<(\w+)\s+([^>]*)>/g, (m, tag, attrs) => {
      const keep = [];
      for (const a of ['href', 'src', 'alt']) {
        const x = attrs.match(new RegExp(`\\b${a}="([^"]*)"`));
        if (x) keep.push(`${a}="${x[1]}"`);
      }
      if (tag === 'a') keep.push('rel="noopener"');
      if (tag === 'img') keep.push('loading="lazy"');
      return `<${tag}${keep.length ? ' ' + keep.join(' ') : ''}>`;
    })
    .replace(/<(p|h\d|li|ul|ol|strong|em|b|i|a)>\s*<\/\1>/gi, '')
    .replace(/\n{2,}/g, '\n')
    .trim();
}

const pageDefs = [
  { slug: 'scoala/prezentare', from: 'prezentare', section: 'scoala' },
  { slug: 'scoala/istoric', from: 'scurt-istoric', section: 'scoala' },
  { slug: 'scoala/oferta-educationala', from: 'oferta-educationala', section: 'scoala' },
  { slug: 'scoala/comisii', from: 'comisiile-care-functioneaza-la-nivelul-unitatii-de-invatamant', section: 'scoala' },
];
const pages = pageDefs.map(({ slug, from, section }) => {
  const d = src(from);
  return {
    id: `page-${slug.replace('/', '-')}`,
    slug,
    section,
    ro: { title: decode(d.title), bodyHtml: clean(d.html) },
  };
});
writeFileSync(new URL('../src/data/pages.json', import.meta.url), JSON.stringify(pages, null, 2));

const text = (slug) =>
  decode(
    src(slug)
      .html.replace(/<(style|script)[\s\S]*?<\/\1>/gi, '')
      .replace(/<(br|\/p|\/div|\/li|\/h\d|\/tr|\/td)[^>]*>/gi, '\n')
      .replace(/<[^>]+>/g, ''),
  )
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

const teachers = [];
let n = 0;
const add = (name, level, subjects) => teachers.push({ id: `t${++n}`, name, level, subjects });

let subject = null;
for (const line of text('lista-profesori').slice(1)) {
  if (/^Director( adjunct)?$/.test(line)) { subject = line; continue; }
  if (/^Catedra de /.test(line) || line === 'Alte catedre') { subject = line.replace(/^Catedra de /, ''); continue; }
  if (subject === 'Director' || subject === 'Director adjunct') {
    add(line.replace(/^Profesor( pentru învățământul primar)?\s+/, ''), 'conducere', [subject]);
  } else if (subject) {
    add(line.replace(/\s*\(.*\)$/, ''), 'gimnazial', [subject]);
  }
}
for (const line of text('1605-2').slice(1)) {
  const m = line.match(/^Clasa\s+(pregătitoare\s+[A-Z]|[IV]+\s*[–-]\s*[A-Z])\s*[–-]\s*(?:Prof\. înv\. primar\s+)?(.+)$/);
  if (m) add(m[2].trim(), 'primar', [`Clasa ${m[1].replace(/\s*[–-]\s*/, ' ').replace(/\s+/g, ' ')}`]);
}
writeFileSync(new URL('../src/data/teachers.json', import.meta.url), JSON.stringify(teachers, null, 2));
console.log(`pages: ${pages.length}, teachers: ${teachers.length}`);
