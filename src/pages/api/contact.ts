import type { APIRoute } from 'astro';
import { handleContact, resendMailer } from '../../lib/forms';
import { formData, json, serverEnv } from '../../lib/server-env';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  const { apiKey, from, contactTo } = serverEnv;
  if (!apiKey() || !from() || !contactTo()) return json({ ok: false }, 503);
  try {
    const result = await handleContact(await formData(request), {
      mailer: resendMailer(apiKey()!, from()!),
      to: contactTo()!,
      now: Date.now(),
    });
    return json(result, result.ok ? 200 : result.status);
  } catch {
    return json({ ok: false }, 502);
  }
};
