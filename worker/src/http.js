// HTTP helpers: JSON responses, errors, security headers.

export const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  // الصفحة تستخدم سكربتات داخلية، فالحماية هنا في منع أي مصدر خارجي وإرسال البيانات إلى خارج الموقع
  'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; media-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self' https://cloudflareinsights.com; frame-src 'self' blob: https://challenges.cloudflare.com; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'",
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
};

export function withHeaders(res, extra = {}) {
  const h = new Headers(res.headers);
  for (const [k, v] of Object.entries({ ...SECURITY_HEADERS, ...extra })) {
    // a stricter per-response CSP (uploaded files, brand assets) is kept; we only add frame-ancestors to it
    if (k === 'Content-Security-Policy' && h.has(k) && !(k in extra)) { const c = h.get(k); if (!/frame-ancestors/.test(c)) h.set(k, c + "; frame-ancestors 'self'"); continue }
    if (k === 'Referrer-Policy' && h.has(k)) continue; // صفحات الروابط الخاصة لا تكشف عنوانها لموقع آخر. same-origin لا no-referrer: الأخيرة تجعل المتصفح يرسل Origin فارغًا فيُرفض الدخول
    h.set(k, v);
  }
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
}

export function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...SECURITY_HEADERS, ...extra },
  });
}

export class HttpError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const fail = (status, code, message, details) => { throw new HttpError(status, code, message, details); };

export function errorResponse(err) {
  if (err instanceof HttpError) return json({ error: { code: err.code, message: err.message, details: err.details } }, err.status);
  console.error(err);
  return json({ error: { code: 'internal', message: 'حدث خطأ غير متوقع' } }, 500);
}

/** للزائر عند عطل غير متوقع: لا تعتمد على قاعدة البيانات ولا على ملفات الموقع */
export const sorryPage = () => new Response(`<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>الموقع غير متاح مؤقتًا</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#090951;color:#fff;font:18px/1.9 system-ui,"Segoe UI",Tahoma,sans-serif}main{max-width:520px;padding:32px}h1{font-size:28px;margin:0 0 12px}a{color:#BFD0FF}.b{display:inline-block;margin-top:18px;padding:12px 26px;border-radius:12px;background:#fff;color:#090951;text-decoration:none;font-weight:700}</style>
<main><h1>الموقع غير متاح مؤقتًا</h1><p>نعتذر منك. حاول بعد دقائق، وإن كان أمرك عاجلًا فراسلنا على <a href="mailto:info.ase@ccsa.org.sa" dir="ltr">info.ase@ccsa.org.sa</a></p><a class="b" href="">أعد المحاولة</a><p>مجلس الجمعيات الأهلية بمنطقة عسير</p></main></html>`,
  { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Retry-After': '120', ...SECURITY_HEADERS } });

export async function readJson(req, maxBytes = 64 * 1024) {
  const len = Number(req.headers.get('Content-Length') || 0);
  if (len > maxBytes) fail(413, 'payload_too_large', 'حجم الطلب أكبر من المسموح');
  const text = await req.text();
  if (text.length > maxBytes) fail(413, 'payload_too_large', 'حجم الطلب أكبر من المسموح');
  try { return text ? JSON.parse(text) : {}; } catch { fail(400, 'bad_json', 'صيغة JSON غير صحيحة'); }
}
