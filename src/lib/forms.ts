import type { Lang } from './types';

export type Errors = Record<string, string>;
export type FormResult = { ok: true } | { ok: false; status: number; errors?: Errors };
export type Mailer = (m: {
  to: string;
  subject: string;
  text: string;
  replyTo?: string;
}) => Promise<void>;

export const MIN_FILL_MS = 3000;
export const MAX_FILL_MS = 2 * 60 * 60 * 1000;

const msg = {
  required: { ro: 'Câmp obligatoriu.', en: 'This field is required.' },
  email: { ro: 'Adresa de e-mail nu este validă.', en: 'The email address is not valid.' },
  short: {
    ro: 'Mesajul este prea scurt (minim 10 caractere).',
    en: 'The message is too short (at least 10 characters).',
  },
  consent: {
    ro: 'Trebuie să fii de acord cu prelucrarea datelor.',
    en: 'You must agree to the data processing.',
  },
} as const;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Honeypot filled, or the JS-set timestamp missing/too fresh/too old, means an automated submission. */
export function isBot(data: Record<string, string>, now: number): boolean {
  if (data.website) return true;
  const started = Number(data.t);
  if (!Number.isFinite(started) || started <= 0) return true;
  const elapsed = now - started;
  return elapsed < MIN_FILL_MS || elapsed > MAX_FILL_MS;
}

export function validateContact(data: Record<string, string>, lang: Lang): Errors {
  const e: Errors = {};
  if (!data.name?.trim()) e.name = msg.required[lang];
  if (!data.email?.trim()) e.email = msg.required[lang];
  else if (!EMAIL.test(data.email.trim())) e.email = msg.email[lang];
  if (!data.message?.trim()) e.message = msg.required[lang];
  else if (data.message.trim().length < 10) e.message = msg.short[lang];
  if (data.consent !== 'yes') e.consent = msg.consent[lang];
  return e;
}

export function validateSubscribe(data: Record<string, string>, lang: Lang): Errors {
  const e: Errors = {};
  if (!data.email?.trim()) e.email = msg.required[lang];
  else if (!EMAIL.test(data.email.trim())) e.email = msg.email[lang];
  if (data.consent !== 'yes') e.consent = msg.consent[lang];
  return e;
}

export const toLang = (v: string | undefined): Lang => (v === 'en' ? 'en' : 'ro');

export async function handleContact(
  data: Record<string, string>,
  deps: { mailer: Mailer; to: string; now: number },
): Promise<FormResult> {
  if (isBot(data, deps.now)) return { ok: false, status: 400 };
  const errors = validateContact(data, toLang(data.lang));
  if (Object.keys(errors).length) return { ok: false, status: 422, errors };
  await deps.mailer({
    to: deps.to,
    subject: `Mesaj de pe site de la ${data.name.trim().slice(0, 100)}`,
    text: `${data.message.trim()}\n\n— ${data.name.trim()} <${data.email.trim()}>`,
    replyTo: data.email.trim(),
  });
  return { ok: true };
}

const enc = new TextEncoder();
const b64 = (bytes: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
const unb64 = (s: string) => atob(s.replace(/-/g, '+').replace(/_/g, '/'));

async function sign(payload: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  return b64(await crypto.subtle.sign('HMAC', key, enc.encode(payload)));
}

const TOKEN_TTL_MS = 48 * 60 * 60 * 1000;

export async function createToken(email: string, secret: string, now: number): Promise<string> {
  const payload = b64(enc.encode(JSON.stringify({ e: email, x: now + TOKEN_TTL_MS })));
  return `${payload}.${await sign(payload, secret)}`;
}

export async function verifyToken(
  token: string,
  secret: string,
  now: number,
): Promise<string | null> {
  const [payload, sig] = token.split('.');
  if (!payload || !sig || (await sign(payload, secret)) !== sig) return null;
  try {
    const { e, x } = JSON.parse(decodeURIComponent(escape(unb64(payload))));
    return typeof e === 'string' && typeof x === 'number' && x > now ? e : null;
  } catch {
    return null;
  }
}

export async function handleSubscribe(
  data: Record<string, string>,
  deps: { mailer: Mailer; secret: string; origin: string; now: number },
): Promise<FormResult> {
  if (isBot(data, deps.now)) return { ok: false, status: 400 };
  const lang = toLang(data.lang);
  const errors = validateSubscribe(data, lang);
  if (Object.keys(errors).length) return { ok: false, status: 422, errors };
  const email = data.email.trim();
  const token = await createToken(email, deps.secret, deps.now);
  const link = `${deps.origin}/api/newsletter-confirm?token=${encodeURIComponent(token)}&lang=${lang}`;
  await deps.mailer({
    to: email,
    subject:
      lang === 'ro'
        ? 'Confirmă abonarea la noutățile școlii'
        : 'Confirm your subscription to school news',
    text:
      lang === 'ro'
        ? `Confirmă abonarea apăsând pe link: ${link}\nDacă nu ai cerut tu acest lucru, ignoră mesajul.`
        : `Confirm your subscription by opening this link: ${link}\nIf you did not request this, ignore this message.`,
  });
  return { ok: true };
}

/** Subscribes only when the token is valid and unexpired. */
export async function handleConfirm(
  token: string,
  deps: { secret: string; now: number; subscribe: (email: string) => Promise<void> },
): Promise<FormResult> {
  const email = await verifyToken(token, deps.secret, deps.now);
  if (!email) return { ok: false, status: 400 };
  await deps.subscribe(email);
  return { ok: true };
}

export function resendMailer(apiKey: string, from: string, fetcher: typeof fetch = fetch): Mailer {
  return async ({ to, subject, text, replyTo }) => {
    const res = await fetcher('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to, subject, text, reply_to: replyTo }),
    });
    if (!res.ok) throw new Error(`mail provider ${res.status}`);
  };
}

export function resendSubscriber(
  apiKey: string,
  audienceId: string,
  fetcher: typeof fetch = fetch,
) {
  return async (email: string) => {
    const res = await fetcher(`https://api.resend.com/audiences/${audienceId}/contacts`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, unsubscribed: false }),
    });
    if (!res.ok) throw new Error(`audience provider ${res.status}`);
  };
}
