import type { APIRoute } from 'astro';
import { handleSubscribe, resendMailer } from '../../lib/forms';
import { formData, json, serverEnv } from '../../lib/server-env';

export const prerender = false;

export const POST: APIRoute = async ({ request, url }) => {
  const { apiKey, from, secret } = serverEnv;
  if (!apiKey() || !from() || !secret()) return json({ ok: false }, 503);
  try {
    const result = await handleSubscribe(await formData(request), {
      mailer: resendMailer(apiKey()!, from()!),
      secret: secret()!,
      origin: url.origin,
      now: Date.now(),
    });
    return json(result, result.ok ? 200 : result.status);
  } catch {
    return json({ ok: false }, 502);
  }
};
