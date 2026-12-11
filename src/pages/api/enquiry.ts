/*
 * The contact form's server side. Runs as a Vercel Function (everything
 * else on the site stays static). Each enquiry goes to whichever of these
 * are set up — any one is enough for it to count as sent:
 *
 *   Notion  NOTION_TOKEN + NOTION_ENQUIRIES_DB   a row in the Enquiries database
 *   Slack   SLACK_WEBHOOK_URL                    a post in the chosen channel
 *   Email   RESEND_API_KEY                       to ENQUIRY_TO (default hello@), from
 *           (+ RESEND_EMAIL_DOMAIN)              website@RESEND_EMAIL_DOMAIN or ENQUIRY_FROM,
 *                                                reply-to the sender
 */
import type { APIRoute } from 'astro';

export const prerender = false;

type Enquiry = {
  firstName: string;
  lastName: string;
  email: string;
  company: string;
  services: string[];
  budget: string;
  timeline: string;
  message: string;
};

const env = (name: string) => (import.meta.env[name] ?? process.env[name] ?? '') as string;

const clip = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function parse(body: any): Enquiry | null {
  const e: Enquiry = {
    firstName: clip(body?.firstName, 100),
    lastName: clip(body?.lastName, 100),
    email: clip(body?.email, 200),
    company: clip(body?.company, 200),
    services: Array.isArray(body?.services) ? body.services.map((s: unknown) => clip(s, 40)).filter(Boolean).slice(0, 10) : [],
    budget: clip(body?.budget, 40),
    timeline: clip(body?.timeline, 40),
    message: clip(body?.message, 5000),
  };
  // Everything but the message is required.
  if (!e.firstName || !e.lastName || !EMAIL_RE.test(e.email) || !e.company || !e.services.length || !e.budget || !e.timeline)
    return null;
  return e;
}

// Every outbound call gives up after this, so a slow service can't hold
// the visitor's request open until the function times out (and they retry,
// sending a duplicate).
const TIMEOUT_MS = 8000;

const fullName = (e: Enquiry) => [e.firstName, e.lastName].filter(Boolean).join(' ');

// Notion caps each piece of text at 2000 characters.
const chunks = (text: string, size = 2000) => text.match(new RegExp(`[\\s\\S]{1,${size}}`, 'g')) ?? [];

async function toNotion(e: Enquiry): Promise<string | null> {
  const token = env('NOTION_TOKEN');
  const db = env('NOTION_ENQUIRIES_DB');
  if (!token || !db) return null;
  const res = await fetch('https://api.notion.com/v1/pages', {
    method: 'POST',
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: {
      Authorization: `Bearer ${token}`,
      'Notion-Version': '2022-06-28',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      parent: { database_id: db },
      properties: {
        Name: { title: [{ text: { content: fullName(e) } }] },
        Email: { email: e.email },
        Company: { rich_text: e.company ? [{ text: { content: e.company } }] : [] },
        Services: { multi_select: e.services.map((name) => ({ name })) },
        ...(e.budget ? { Budget: { select: { name: e.budget } } } : {}),
        ...(e.timeline ? { Timeline: { select: { name: e.timeline } } } : {}),
        Status: { select: { name: 'New' } },
        Message: { rich_text: chunks(e.message).slice(0, 1).map((content) => ({ text: { content } })) },
      },
      children: chunks(e.message).map((content) => ({
        object: 'block',
        type: 'paragraph',
        paragraph: { rich_text: [{ type: 'text', text: { content } }] },
      })),
    }),
  });
  if (!res.ok) throw new Error(`Notion ${res.status}: ${await res.text()}`);
  const page = (await res.json()) as { url?: string };
  return page.url ?? '';
}

// Slack reads <…> as links and mentions (<!channel> pings everyone), so
// anything a visitor typed is escaped first, as Slack's docs require.
const slackEscape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

async function toSlack(e: Enquiry, notionUrl: string | null): Promise<boolean> {
  const hook = env('SLACK_WEBHOOK_URL');
  if (!hook) return false;
  const x = slackEscape;
  const details = [
    `*From:* ${x(fullName(e))}${e.company ? `, ${x(e.company)}` : ''} (<mailto:${x(e.email)}|${x(e.email)}>)`,
    e.services.length ? `*About:* ${x(e.services.join(', '))}` : '',
    e.budget ? `*Budget:* ${x(e.budget)}` : '',
    e.timeline ? `*Timeline:* ${x(e.timeline)}` : '',
  ].filter(Boolean);
  const raw = e.message.length > 2800 ? `${e.message.slice(0, 2800)}…` : e.message;
  const message = x(raw);
  const res = await fetch(hook, {
    method: 'POST',
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: `New enquiry from ${fullName(e)}${e.company ? ` (${e.company})` : ''}`,
      blocks: [
        { type: 'header', text: { type: 'plain_text', text: '✨ New enquiry', emoji: true } },
        { type: 'section', text: { type: 'mrkdwn', text: details.join('\n') } },
        ...(message ? [{ type: 'section', text: { type: 'mrkdwn', text: message.replace(/^/gm, '>') } }] : []),
        ...(notionUrl ? [{ type: 'context', elements: [{ type: 'mrkdwn', text: `<${notionUrl}|Open in Notion>` }] }] : []),
      ],
    }),
  });
  if (!res.ok) throw new Error(`Slack ${res.status}: ${await res.text()}`);
  return true;
}

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

async function toEmail(e: Enquiry, notionUrl: string | null): Promise<boolean> {
  const key = env('RESEND_API_KEY');
  if (!key) return false;
  const rows: [string, string][] = [
    ['Name', fullName(e)],
    ['Email', e.email],
    ['Company', e.company],
    ['About', e.services.join(', ')],
    ['Budget', e.budget],
    ['Timeline', e.timeline],
  ];
  const filled = rows.filter(([, v]) => v);
  const text = [...filled.map(([k, v]) => `${k}: ${v}`), '', e.message, ...(notionUrl ? ['', `Notion: ${notionUrl}`] : [])].join('\n');
  const html = `<div style="font-family:-apple-system,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.5;color:#111">
<table cellpadding="0" cellspacing="0" style="margin-bottom:16px">${filled
    .map(([k, v]) => `<tr><td style="padding:2px 16px 2px 0;color:#777">${k}</td><td>${escapeHtml(v)}</td></tr>`)
    .join('')}</table>
${e.message ? `<p style="white-space:pre-wrap;margin:0 0 16px">${escapeHtml(e.message)}</p>` : ''}
${notionUrl ? `<p style="margin:0"><a href="${escapeHtml(notionUrl)}">Open in Notion</a></p>` : ''}
</div>`;
  const send = (from: string) =>
    fetch('https://api.resend.com/emails', {
      method: 'POST',
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from,
        to: [env('ENQUIRY_TO') || 'hello@friendhood.co.uk'],
        reply_to: e.email,
        subject: `New enquiry: ${fullName(e)}${e.company ? `, ${e.company}` : ''}`,
        text,
        html,
      }),
    });
  // From our own domain once it's verified in Resend; until then Resend
  // refuses that, so fall back to its shared test sender.
  const domain = env('RESEND_EMAIL_DOMAIN');
  const ownFrom = env('ENQUIRY_FROM') || (domain ? `Friendhood website <website@${domain}>` : '');
  let res = ownFrom ? await send(ownFrom) : null;
  if (!res || res.status === 403) {
    if (res) console.warn('[enquiry] own domain refused, using Resend test sender', await res.text());
    res = await send('Friendhood website <onboarding@resend.dev>');
  }
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
  return true;
}

const json = (status: number, body: object) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

// A light per-visitor limit. Function instances are reused across requests,
// so this catches a script hammering the form; it isn't a hard guarantee
// across every instance (a Vercel Firewall rate-limit rule would be).
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const recent = new Map<string, number[]>();
function tooMany(ip: string): boolean {
  const now = Date.now();
  const hits = (recent.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  hits.push(now);
  recent.set(ip, hits);
  if (recent.size > 5000) recent.clear();
  return hits.length > MAX_PER_WINDOW;
}

export const POST: APIRoute = async ({ request, clientAddress }) => {
  // Only the site's own form: browsers always send Origin on a POST.
  const origin = request.headers.get('origin');
  if (!origin || new URL(origin).host !== new URL(request.url).host) {
    return json(403, { ok: false, error: 'forbidden' });
  }
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || clientAddress || 'unknown';
  if (tooMany(ip)) return json(429, { ok: false, error: 'too-many' });

  let body: any;
  try {
    body = await request.json();
  } catch {
    return json(400, { ok: false, error: 'bad-request' });
  }
  // The hidden field only bots fill in: say thanks and drop it.
  if (clip(body?.fh_trap, 200)) {
    console.warn('[enquiry] spam trap filled, dropped', { from: clip(body?.email, 200) });
    return json(200, { ok: true });
  }

  const enquiry = parse(body);
  if (!enquiry) return json(400, { ok: false, error: 'invalid' });

  // Notion first, so Slack and the email can link to the row.
  let notionUrl: string | null = null;
  let sent = 0;
  try {
    notionUrl = await toNotion(enquiry);
    if (notionUrl !== null) sent++;
  } catch (err) {
    console.error('[enquiry] Notion failed', err);
  }
  const results = await Promise.allSettled([toSlack(enquiry, notionUrl), toEmail(enquiry, notionUrl)]);
  for (const r of results) {
    if (r.status === 'fulfilled' && r.value) sent++;
    if (r.status === 'rejected') console.error('[enquiry] delivery failed', r.reason);
  }

  if (!sent) {
    console.error('[enquiry] nothing delivered (is anything set up?)', { from: enquiry.email });
    return json(502, { ok: false, error: 'not-delivered' });
  }
  return json(200, { ok: true });
};
