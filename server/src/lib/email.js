import { config } from '../config.js';
// Email transaksional lewat Resend. Tanpa RESEND_API_KEY, email hanya dicatat ke konsol (mode pengembangan).
export const outbox = [];
export async function sendEmail({ to, subject, html, unsubscribeToken }) {
  const footer = unsubscribeToken
    ? `<p style="font-size:12px;color:#8A8378">Tidak ingin menerima promo? <a href="${config.appUrl}/berhenti-langganan/${unsubscribeToken}">Berhenti berlangganan</a></p>`
    : '';
  const body = `<div style="font-family:Inter,Arial,sans-serif;color:#161616">${html}${footer}</div>`;
  if (!config.resendKey) {
    outbox.push({ to, subject, at: new Date() });
    if (outbox.length > 200) outbox.shift();
    if (process.env.NODE_ENV !== 'test') console.log(`[email] ke ${to}: ${subject}`);
    return { ok: true, dev: true };
  }
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${config.resendKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: config.emailFrom, to, subject, html: body }),
    });
    if (!r.ok) console.error('[email] gagal', r.status, await r.text());
    return { ok: r.ok };
  } catch (e) {
    console.error('[email] gagal', e.message);
    return { ok: false };
  }
}
