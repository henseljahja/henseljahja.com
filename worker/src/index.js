import { EmailMessage } from 'cloudflare:email';

const PAGE_RE = /^\/(guestbook|writing\/[a-z0-9-]{1,80})\/$/;
const MAX_NAME = 40;
const MAX_BODY = 2000;
const MAX_LINKS = 2;
const MAX_PER_10_MIN = 5;
const MAX_PER_DAY = 30;
const MAX_PER_PAGE = 500;

const enc = new TextEncoder();
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

async function sha256(text) {
  return hex(await crypto.subtle.digest('SHA-256', enc.encode(text)));
}

async function hmac(secret, text) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, enc.encode(text)));
}

function sameString(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function allowedOrigin(request, env) {
  const origin = request.headers.get('Origin') || '';
  return env.ALLOWED_ORIGINS.split(',').includes(origin) ? origin : null;
}

function cors(origin) {
  return origin
    ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', Vary: 'Origin' }
    : { Vary: 'Origin' };
}

function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...cors(origin) },
  });
}

function html(body, status = 200) {
  const page = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Comment</title><body style="font:16px/1.6 system-ui,sans-serif;max-width:34rem;margin:4rem auto;padding:0 1.5rem">${body}</body></html>`;
  return new Response(page, { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'", 'X-Content-Type-Options': 'nosniff' } });
}

const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// Collapse whitespace runs and strip control characters; keep newlines in the body.
function clean(value, multiline) {
  if (typeof value !== 'string') return '';
  let s = value.normalize('NFC').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F​-‏‪-‮⁦-⁩]/g, '');
  s = multiline ? s.replace(/\r\n?/g, '\n').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n') : s.replace(/\s+/g, ' ');
  return s.trim();
}

async function verifyTurnstile(token, ip, env) {
  if (typeof token !== 'string' || !token || token.length > 2048) return false;
  const form = new FormData();
  form.append('secret', env.TURNSTILE_SECRET);
  form.append('response', token);
  if (ip) form.append('remoteip', ip);
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form });
  if (!res.ok) return false;
  const out = await res.json();
  return out.success === true;
}

async function listComments(url, env, origin) {
  const page = url.searchParams.get('page') || '';
  if (!PAGE_RE.test(page)) return json({ error: 'Unknown page.' }, 400, origin);
  const { results } = await env.DB.prepare(
    'SELECT id, parent_id, name, body, created_at FROM comments WHERE page = ? AND deleted = 0 ORDER BY created_at ASC LIMIT ?'
  ).bind(page, MAX_PER_PAGE).all();
  return json({ comments: results }, 200, origin);
}

async function createComment(request, env, ctx, origin) {
  if (!origin) return json({ error: 'Not allowed from this site.' }, 403, null);
  if (!(request.headers.get('Content-Type') || '').startsWith('application/json')) return json({ error: 'Send JSON.' }, 415, origin);
  const raw = await request.text();
  if (raw.length > 20000) return json({ error: 'Too long.' }, 413, origin);
  let input;
  try { input = JSON.parse(raw); } catch { return json({ error: 'Bad request.' }, 400, origin); }
  if (!input || typeof input !== 'object') return json({ error: 'Bad request.' }, 400, origin);

  // Honeypot: bots fill every field. Answer as if it worked.
  if (input.website) return json({ comment: null }, 200, origin);

  const page = typeof input.page === 'string' ? input.page : '';
  const name = clean(input.name, false);
  const body = clean(input.body, true);
  const parentId = input.parent_id == null ? null : Number(input.parent_id);

  if (!PAGE_RE.test(page)) return json({ error: 'Unknown page.' }, 400, origin);
  if (!name || name.length > MAX_NAME) return json({ error: `Add a name, up to ${MAX_NAME} characters.` }, 400, origin);
  if (!body || body.length > MAX_BODY) return json({ error: `Write a message, up to ${MAX_BODY} characters.` }, 400, origin);
  if ((body.match(/https?:\/\/|www\./gi) || []).length > MAX_LINKS || /https?:\/\/|www\./i.test(name)) return json({ error: `Use at most ${MAX_LINKS} links, and none in the name.` }, 400, origin);
  if (parentId !== null && !Number.isSafeInteger(parentId)) return json({ error: 'Bad request.' }, 400, origin);

  const ip = request.headers.get('CF-Connecting-IP') || '';
  if (!(await verifyTurnstile(input.token, ip, env))) return json({ error: 'The spam check did not pass. Reload the page and try again.' }, 403, origin);

  const ipHash = (await hmac(env.HMAC_SECRET, `ip:${ip}`)).slice(0, 32);
  const now = Date.now();
  const recent = await env.DB.prepare(
    'SELECT SUM(created_at > ?1) AS ten, COUNT(*) AS day FROM comments WHERE ip_hash = ?2 AND created_at > ?3'
  ).bind(now - 10 * 60 * 1000, ipHash, now - 24 * 60 * 60 * 1000).first();
  if ((recent?.ten || 0) >= MAX_PER_10_MIN || (recent?.day || 0) >= MAX_PER_DAY) return json({ error: 'Too many comments from you for now. Try again later.' }, 429, origin);

  if (parentId !== null) {
    const parent = await env.DB.prepare('SELECT id FROM comments WHERE id = ? AND page = ? AND deleted = 0').bind(parentId, page).first();
    if (!parent) return json({ error: 'The comment you replied to is gone.' }, 400, origin);
  }
  const dupe = await env.DB.prepare('SELECT id FROM comments WHERE page = ? AND ip_hash = ? AND body = ? AND deleted = 0 AND created_at > ?').bind(page, ipHash, body, now - 24 * 60 * 60 * 1000).first();
  if (dupe) return json({ error: 'You already posted that.' }, 409, origin);

  const row = await env.DB.prepare(
    'INSERT INTO comments (page, parent_id, name, body, created_at, ip_hash) VALUES (?, ?, ?, ?, ?, ?) RETURNING id, parent_id, name, body, created_at'
  ).bind(page, parentId, name, body, now, ipHash).first();

  ctx.waitUntil(notify(env, page, row).catch((err) => console.error('notify failed', err?.message || err)));
  return json({ comment: row }, 201, origin);
}

// RFC 2047 encoded-word, so a non-ASCII name cannot break or inject headers.
function encodeHeader(text) {
  const bytes = enc.encode(text.slice(0, 60));
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return `=?UTF-8?B?${btoa(bin)}?=`;
}

async function notify(env, page, row) {
  if (!env.NOTIFY || !env.NOTIFY_TO) return;
  const sig = await hmac(env.HMAC_SECRET, `delete:${row.id}`);
  const self = `https://api.henseljahja.com`;
  const text = [
    `${row.name} wrote on ${env.SITE}${page}${row.parent_id ? ' (a reply)' : ''}:`,
    '',
    row.body,
    '',
    `Open: ${env.SITE}${page}#c${row.id}`,
    `Delete: ${self}/delete?id=${row.id}&sig=${sig}`,
  ].join('\r\n').replace(/([^\r])\n/g, '$1\r\n');
  let bin = '';
  for (const b of enc.encode(text)) bin += String.fromCharCode(b);
  const b64 = btoa(bin).replace(/(.{76})/g, '$1\r\n');
  const mime = [
    `From: ${encodeHeader('henseljahja.com comments')} <${env.MAIL_FROM}>`,
    `To: <${env.NOTIFY_TO}>`,
    `Subject: ${encodeHeader(`New comment from ${row.name}`)}`,
    `Message-ID: <c${row.id}.${row.created_at}@henseljahja.com>`,
    `Date: ${new Date(row.created_at).toUTCString().replace('GMT', '+0000')}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=utf-8',
    'Content-Transfer-Encoding: base64',
    '',
    b64,
  ].join('\r\n');
  await env.NOTIFY.send(new EmailMessage(env.MAIL_FROM, env.NOTIFY_TO, mime));
}

async function deletePage(request, url, env) {
  const id = Number(url.searchParams.get('id'));
  const sig = url.searchParams.get('sig') || '';
  if (!Number.isSafeInteger(id) || !sameString(sig, await hmac(env.HMAC_SECRET, `delete:${id}`))) return html('<p>This link is not valid.</p>', 403);
  const row = await env.DB.prepare('SELECT name, body, page, deleted FROM comments WHERE id = ?').bind(id).first();
  if (!row) return html('<p>No such comment.</p>', 404);
  if (row.deleted) return html('<p>This comment is already deleted.</p>');
  // A GET only shows the comment, so mail scanners that open links cannot delete anything.
  if (request.method !== 'POST') {
    return html(`<p>Delete this comment by <strong>${esc(row.name)}</strong> on ${esc(row.page)}?</p><blockquote style="white-space:pre-wrap;color:#555;border-left:1px solid #ccc;margin:1rem 0;padding-left:1rem">${esc(row.body)}</blockquote><form method="post"><button style="font:inherit;padding:.5rem 1rem">Delete comment</button></form>`);
  }
  await env.DB.prepare('UPDATE comments SET deleted = 1 WHERE id = ?').bind(id).run();
  return html('<p>Deleted.</p>');
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const origin = allowedOrigin(request, env);
    try {
      if (url.pathname === '/comments') {
        if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) });
        if (request.method === 'GET') return await listComments(url, env, origin);
        if (request.method === 'POST') return await createComment(request, env, ctx, origin);
        return json({ error: 'Method not allowed.' }, 405, origin);
      }
      if (url.pathname === '/delete' && (request.method === 'GET' || request.method === 'POST')) return await deletePage(request, url, env);
      return json({ error: 'Not found.' }, 404, origin);
    } catch (err) {
      console.error('request failed', err?.message || err);
      return json({ error: 'Something broke on the server. Try again in a minute.' }, 500, origin);
    }
  },
};
