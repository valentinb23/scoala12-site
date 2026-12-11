import type { APIRoute } from 'astro';
import { handleConfirm, resendSubscriber, toLang } from '../../lib/forms';
import { localizedPath } from '../../lib/i18n';
import { serverEnv } from '../../lib/server-env';

export const prerender = false;

export const GET: APIRoute = async ({ url, redirect }) => {
  const { apiKey, secret, audience } = serverEnv;
  const lang = toLang(url.searchParams.get('lang') ?? undefined);
  if (!apiKey() || !secret() || !audience())
    return new Response('Service unavailable', { status: 503 });
  try {
    const result = await handleConfirm(url.searchParams.get('token') ?? '', {
      secret: secret()!,
      now: Date.now(),
      subscribe: resendSubscriber(apiKey()!, audience()!),
    });
    if (!result.ok) return new Response('Invalid or expired link', { status: 400 });
    return redirect(localizedPath('/confirmare-newsletter/', lang), 303);
  } catch {
    return new Response('Could not subscribe, try again later', { status: 502 });
  }
};
