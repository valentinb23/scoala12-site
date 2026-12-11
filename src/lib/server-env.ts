const read = (k: string): string | undefined =>
  (typeof process !== 'undefined' ? process.env[k] : undefined) ??
  (import.meta.env as Record<string, string>)[k];

/** Server-side configuration; every key is set in the Vercel project, never committed. */
export const serverEnv = {
  apiKey: () => read('RESEND_API_KEY'),
  from: () => read('MAIL_FROM'),
  contactTo: () => read('CONTACT_TO'),
  secret: () => read('NEWSLETTER_SECRET'),
  audience: () => read('RESEND_AUDIENCE_ID'),
};

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

export async function formData(request: Request): Promise<Record<string, string>> {
  const fd = await request.formData();
  const out: Record<string, string> = {};
  for (const [k, v] of fd.entries()) if (typeof v === 'string') out[k] = v;
  return out;
}
