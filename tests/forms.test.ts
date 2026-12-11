import { describe, expect, it, vi } from 'vitest';
import {
  MIN_FILL_MS,
  createToken,
  handleConfirm,
  handleContact,
  handleSubscribe,
  resendMailer,
  verifyToken,
} from '../src/lib/forms';

const NOW = 1_800_000_000_000;
const human = { t: String(NOW - MIN_FILL_MS - 1000) };
const contact = {
  ...human,
  name: 'Ana',
  email: 'ana@example.com',
  message: 'Bună ziua, am o întrebare.',
  consent: 'yes',
  lang: 'ro',
};

describe('contact form', () => {
  it('delivers a valid submission to the school mailbox', async () => {
    const mailer = vi.fn().mockResolvedValue(undefined);
    const r = await handleContact(contact, { mailer, to: 'scoala@example.com', now: NOW });
    expect(r).toEqual({ ok: true });
    expect(mailer).toHaveBeenCalledWith(
      expect.objectContaining({ to: 'scoala@example.com', replyTo: 'ana@example.com' }),
    );
  });

  it.each([
    ['honeypot filled', { ...contact, website: 'http://spam' }],
    ['submitted too fast', { ...contact, t: String(NOW - 500) }],
    ['no timestamp', { ...contact, t: '' }],
  ])('rejects a bot (%s) without sending email', async (_n, data) => {
    const mailer = vi.fn();
    const r = await handleContact(data, { mailer, to: 'x@example.com', now: NOW });
    expect(r).toMatchObject({ ok: false, status: 400 });
    expect(mailer).not.toHaveBeenCalled();
  });

  it('returns field errors in the visitor language', async () => {
    const mailer = vi.fn();
    const r = await handleContact(
      { ...contact, email: 'nope', message: 'x', lang: 'en', consent: '' },
      { mailer, to: 'x@example.com', now: NOW },
    );
    expect(r).toMatchObject({ ok: false, status: 422 });
    if (!r.ok) {
      expect(r.errors?.email).toBe('The email address is not valid.');
      expect(Object.keys(r.errors ?? {})).toEqual(['email', 'message', 'consent']);
    }
    expect(mailer).not.toHaveBeenCalled();
  });

  it('surfaces provider payload via the Resend mailer', async () => {
    const fetcher = vi.fn().mockResolvedValue({ ok: true });
    await resendMailer(
      'key',
      'Scoala <a@b.ro>',
      fetcher as never,
    )({ to: 't@x.ro', subject: 's', text: 'b' });
    expect(fetcher.mock.calls[0][0]).toBe('https://api.resend.com/emails');
    await expect(
      resendMailer(
        'key',
        'a@b.ro',
        vi.fn().mockResolvedValue({ ok: false, status: 500 }) as never,
      )({ to: 't', subject: 's', text: 'b' }),
    ).rejects.toThrow();
  });
});

describe('newsletter double opt-in', () => {
  const sub = { ...human, email: 'ana@example.com', consent: 'yes', lang: 'ro' };
  const secret = 'test-secret';

  it('refuses signup without consent', async () => {
    const mailer = vi.fn();
    const r = await handleSubscribe(
      { ...sub, consent: '' },
      { mailer, secret, origin: 'https://s.ro', now: NOW },
    );
    expect(r).toMatchObject({ ok: false, status: 422 });
    expect(mailer).not.toHaveBeenCalled();
  });

  it('subscribes only after the emailed link is confirmed', async () => {
    let link = '';
    const mailer = vi.fn(async (m: { text: string }) => {
      link = /https?:\/\/\S+/.exec(m.text)![0];
    });
    expect(
      await handleSubscribe(sub, { mailer, secret, origin: 'https://s.ro', now: NOW }),
    ).toEqual({ ok: true });
    const subscribe = vi.fn().mockResolvedValue(undefined);
    expect(subscribe).not.toHaveBeenCalled();
    const token = decodeURIComponent(new URL(link).searchParams.get('token')!);
    expect(await handleConfirm(token, { secret, now: NOW + 1000, subscribe })).toEqual({
      ok: true,
    });
    expect(subscribe).toHaveBeenCalledWith('ana@example.com');
  });

  it('rejects tampered, wrong-secret and expired tokens', async () => {
    const token = await createToken('a@b.ro', secret, NOW);
    expect(await verifyToken(token, secret, NOW)).toBe('a@b.ro');
    expect(await verifyToken(token + 'x', secret, NOW)).toBeNull();
    expect(await verifyToken(token, 'other', NOW)).toBeNull();
    expect(await verifyToken(token, secret, NOW + 49 * 3600 * 1000)).toBeNull();
    const subscribe = vi.fn();
    expect(await handleConfirm('garbage', { secret, now: NOW, subscribe })).toMatchObject({
      ok: false,
    });
    expect(subscribe).not.toHaveBeenCalled();
  });
});
