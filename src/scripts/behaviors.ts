export function applyTheme(doc: Document, theme: 'light' | 'dark', store?: Storage) {
  doc.documentElement.dataset.theme = theme;
  try {
    store?.setItem('theme', theme);
  } catch {
    /* storage may be blocked; the theme still applies for this page */
  }
  doc
    .querySelectorAll('[data-theme-toggle]')
    .forEach((b) => b.setAttribute('aria-pressed', String(theme === 'dark')));
}

export function initTheme(doc: Document, store?: Storage) {
  const sync = () =>
    doc
      .querySelectorAll('[data-theme-toggle]')
      .forEach((b) =>
        b.setAttribute('aria-pressed', String(doc.documentElement.dataset.theme === 'dark')),
      );
  sync();
  doc
    .querySelectorAll('[data-theme-toggle]')
    .forEach((b) =>
      b.addEventListener('click', () =>
        applyTheme(doc, doc.documentElement.dataset.theme === 'dark' ? 'light' : 'dark', store),
      ),
    );
}

export function initDrawer(doc: Document) {
  const drawer = doc.getElementById('drawer');
  const opener = doc.querySelector<HTMLElement>('[data-menu-open]');
  const closer = doc.querySelector<HTMLElement>('[data-menu-close]');
  if (!drawer || !opener) return;
  const close = () => {
    drawer.hidden = true;
    opener.setAttribute('aria-expanded', 'false');
    doc.body.style.overflow = '';
    opener.focus();
  };
  const open = () => {
    drawer.hidden = false;
    opener.setAttribute('aria-expanded', 'true');
    doc.body.style.overflow = 'hidden';
    closer?.focus();
  };
  opener.addEventListener('click', open);
  closer?.addEventListener('click', close);
  drawer.addEventListener('keydown', (e) => {
    const ev = e as KeyboardEvent;
    if (ev.key === 'Escape') return close();
    if (ev.key !== 'Tab') return;
    const items = [...drawer.querySelectorAll<HTMLElement>('a[href],button')];
    const first = items[0];
    const last = items[items.length - 1];
    if (ev.shiftKey && doc.activeElement === first) {
      ev.preventDefault();
      last.focus();
    } else if (!ev.shiftKey && doc.activeElement === last) {
      ev.preventDefault();
      first.focus();
    }
  });
}

/** Hides the banner outside its start/end window (inclusive), since the static page cannot expire it. */
export function applyBannerWindow(doc: Document, now = new Date()) {
  const today = now.toISOString().slice(0, 10);
  doc.querySelectorAll<HTMLElement>('[data-banner]').forEach((el) => {
    const { start, end } = el.dataset;
    if ((start && today < start) || (end && today > end)) el.hidden = true;
  });
}

const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

/** Generic client filter: inputs/selects with data-filter-* drive items with data-* attributes. */
export function initFilter(doc: Document) {
  const root = doc.querySelector<HTMLElement>('[data-filter-root]');
  if (!root) return;
  const items = [...root.querySelectorAll<HTMLElement>('[data-item]')];
  const empty = root.querySelector<HTMLElement>('[data-empty]');
  const controls = [
    ...root.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[data-filter]'),
  ];
  const run = () => {
    let shown = 0;
    for (const item of items) {
      const ok = controls.every((c) => {
        const v = c.value;
        if (!v) return true;
        if (c.dataset.filter === 'q') return norm(item.dataset.text ?? '').includes(norm(v));
        return item.dataset[c.dataset.filter as string] === v;
      });
      item.hidden = !ok;
      if (ok) shown++;
    }
    if (empty) empty.hidden = shown > 0;
  };
  controls.forEach((c) => c.addEventListener('input', run));
  run();
}

export function initVideos(doc: Document) {
  doc.querySelectorAll<HTMLElement>('[data-video]').forEach((box) => {
    const btn = box.querySelector('button');
    btn?.addEventListener('click', () => {
      const id = box.dataset.video as string;
      const frame = doc.createElement('iframe');
      frame.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1`;
      frame.title = box.dataset.title ?? 'Video';
      frame.allow = 'autoplay; encrypted-media; picture-in-picture';
      frame.allowFullscreen = true;
      frame.className = 'w-full aspect-video rounded-2xl';
      box.replaceChildren(frame);
      frame.focus();
    });
  });
}

export function initLightbox(doc: Document) {
  const dlg = doc.querySelector<HTMLDialogElement>('[data-lightbox]');
  if (!dlg) return;
  const img = dlg.querySelector('img') as HTMLImageElement;
  doc.querySelectorAll<HTMLElement>('[data-zoom]').forEach((a) =>
    a.addEventListener('click', (e) => {
      e.preventDefault();
      img.src = a.getAttribute('href') ?? '';
      img.alt = a.dataset.alt ?? '';
      dlg.showModal?.();
    }),
  );
  dlg.querySelector('[data-lightbox-close]')?.addEventListener('click', () => dlg.close?.());
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) dlg.close?.();
  });
}

export function initForms(
  doc: Document,
  fetcher: typeof fetch = fetch,
  now: () => number = Date.now,
) {
  doc.querySelectorAll<HTMLFormElement>('form[data-ajax]').forEach((form) => {
    const stamp = () => {
      const t = form.querySelector<HTMLInputElement>('[name="t"]');
      if (t) t.value = String(now());
    };
    stamp();
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const ok = form.querySelector<HTMLElement>('[data-ok]');
      const fail = form.querySelector<HTMLElement>('[data-fail]');
      const slots = [...form.querySelectorAll<HTMLElement>('[data-error]')];
      for (const el of [ok, fail, ...slots]) if (el) el.hidden = true;
      form.querySelectorAll('[aria-invalid]').forEach((i) => i.removeAttribute('aria-invalid'));
      try {
        const res = await fetcher(form.action, {
          method: 'POST',
          body: new URLSearchParams(new FormData(form) as unknown as Record<string, string>),
        });
        if (res.status === 422) {
          const { errors = {} } = (await res.json()) as { errors?: Record<string, string> };
          for (const [field, text] of Object.entries(errors)) {
            const slot = form.querySelector<HTMLElement>(`[data-error="${field}"]`);
            if (slot) {
              slot.textContent = `⚠ ${text}`;
              slot.hidden = false;
            }
            form.querySelector(`[name="${field}"]`)?.setAttribute('aria-invalid', 'true');
          }
          form.querySelector<HTMLElement>('[aria-invalid]')?.focus();
          return;
        }
        if (!res.ok) throw new Error(String(res.status));
        form.reset();
        stamp();
        if (ok) ok.hidden = false;
      } catch {
        if (fail) fail.hidden = false;
      }
    });
  });
}
