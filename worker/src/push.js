// تنبيه أجهزة الفريق عند وصول رسالة أو رد (Web Push). بلا خدمة خارجية يشترك فيها المجلس وبلا بريد:
// كل موظف يفعّله من متصفحه. ما يمر بخدمة المتصفح إشارة فارغة، ثم يسأل الجهاز الخادم عن العدد بجلسة صاحبه، فلا يخرج اسم ولا نص.
// الاشتراكات والمفتاح في جدول settings بمفاتيح push_* (لا تُقرأ من واجهة الإعدادات).
import { fail } from './http.js';

const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const enc = (s) => new TextEncoder().encode(s);
const sha = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', enc(s)))].slice(0, 16).map((x) => x.toString(16).padStart(2, '0')).join('');
// خدمات المتصفحات المعروفة فقط: العنوان يأتي من المتصفح، فلا يُطلب من الخادم أي عنوان آخر
const HOSTS = /^(fcm\.googleapis\.com|([\w-]+\.)*push\.services\.mozilla\.com|([\w-]+\.)*push\.apple\.com|([\w-]+\.)*notify\.windows\.com)$/;
const okUrl = (env, s) => { try { const u = new URL(s); return (u.protocol === 'https:' && HOSTS.test(u.hostname) && !u.port) || (env.ENVIRONMENT === 'dev' && u.hostname === '127.0.0.1'); } catch { return false; } };

async function vapid(env) {
  const get = () => env.DB.prepare("SELECT value FROM settings WHERE key = 'push_vapid'").first();
  let r = await get();
  if (!r) {
    const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    const v = JSON.stringify({ pub: b64(await crypto.subtle.exportKey('raw', k.publicKey)), jwk: await crypto.subtle.exportKey('jwk', k.privateKey) });
    await env.DB.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES ('push_vapid', ?1)").bind(v).run();
    r = await get();
  }
  return JSON.parse(r.value);
}

const subs = async (env) => (await env.DB.prepare("SELECT key, value FROM settings WHERE key LIKE 'push_sub:%'").all()).results.map((r) => ({ key: r.key, ...JSON.parse(r.value) }));

export async function info(env, user) {
  const all = await subs(env);
  return { key: (await vapid(env)).pub, mine: all.filter((s) => s.uid === user.id).length, devices: all.length };
}
export async function subscribe(env, user, body) {
  const ep = String((body && body.endpoint) || '');
  if (ep.length > 1000 || !okUrl(env, ep)) fail(422, 'invalid', 'متصفحك لا يدعم التنبيهات');
  const mine = (await subs(env)).filter((s) => s.uid === user.id);
  if (mine.length >= 10) await env.DB.prepare('DELETE FROM settings WHERE key = ?1').bind(mine.sort((a, b) => (a.at < b.at ? -1 : 1))[0].key).run();
  await env.DB.prepare('INSERT INTO settings (key, value) VALUES (?1, ?2) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
    .bind('push_sub:' + (await sha(ep)), JSON.stringify({ endpoint: ep, uid: user.id, at: new Date().toISOString() })).run();
  return { ok: true };
}
export async function unsubscribe(env, user, body) {
  const key = 'push_sub:' + (await sha(String((body && body.endpoint) || '')));
  await env.DB.prepare("DELETE FROM settings WHERE key = ?1 AND json_extract(value, '$.uid') = ?2").bind(key, user.id).run();
  return { ok: true };
}

async function sendOne(env, V, s, topic) {
  const u = new URL(s.endpoint), exp = Math.floor(Date.now() / 1000) + 12 * 3600;
  const key = await crypto.subtle.importKey('jwk', V.jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const head = b64(enc(JSON.stringify({ typ: 'JWT', alg: 'ES256' }))) + '.' + b64(enc(JSON.stringify({ aud: u.origin, exp, sub: 'mailto:info.ase@ccsa.org.sa' })));
  const sig = b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc(head)));
  const r = await fetch(s.endpoint, { method: 'POST', redirect: 'manual', headers: { TTL: '86400', Urgency: 'high', Topic: topic, 'Content-Length': '0', Authorization: `vapid t=${head}.${sig}, k=${V.pub}` } });
  if (r.status === 404 || r.status === 410) await env.DB.prepare('DELETE FROM settings WHERE key = ?1').bind(s.key).run(); // الجهاز ألغى التنبيه
  return r.status;
}

/** module: inbox | updates. لمن يملك صلاحية الوحدة وحسابه مفعّل فقط. لا يُسقط الطلب الأصلي إن تعذّر */
export async function notify(env, modules, only) {
  try {
    const S = (await subs(env)).filter((s) => !only || s.uid === only);
    if (!S.length) return 0;
    const { results } = await env.DB.prepare(
      `SELECT u.id, p.module FROM users u JOIN roles r ON r.key = u.role_key JOIN role_permissions p ON p.role_key = u.role_key WHERE u.is_active = 1 AND r.is_active = 1`).all();
    const ok = new Set(results.filter((r) => only || r.module === '*' || modules.includes(r.module)).map((r) => r.id));
    const V = await vapid(env);
    const out = await Promise.allSettled(S.filter((s) => ok.has(s.uid)).slice(0, 40).map((s) => sendOne(env, V, s, 'asir-' + modules[0])));
    return out.filter((x) => x.status === 'fulfilled' && x.value < 300).length;
  } catch (e) { console.error('push', e); return 0; }
}

/** ما ينتظر صاحب الجلسة: أعداد فقط */
export async function waiting(env, can) {
  const n = async (sql) => (await env.DB.prepare(sql).first()).n;
  return {
    msgs: can('inbox') ? await n("SELECT count(*) AS n FROM contact_messages WHERE status = 'new'") : 0,
    upds: can('updates') ? await n("SELECT count(*) AS n FROM update_requests WHERE status = 'pending'") : 0,
  };
}

/** تذكير صباحي إن بقي شيء بلا فتح منذ يوم */
export async function morning(env) {
  const old = "strftime('%Y-%m-%dT%H:%M:%SZ','now','-20 hours')";
  const a = await env.DB.prepare(`SELECT count(*) AS n FROM contact_messages WHERE status = 'new' AND created_at < ${old}`).first();
  const b = await env.DB.prepare(`SELECT count(*) AS n FROM update_requests WHERE status = 'pending' AND created_at < ${old}`).first();
  const m = [a.n && 'inbox', b.n && 'updates'].filter(Boolean);
  return m.length ? notify(env, m) : 0;
}

export const SW = `self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('push',e=>e.waitUntil((async()=>{let b='افتح اللوحة لترى ما وصل';
 try{const r=await fetch('/api/push/waiting',{credentials:'same-origin'});if(r.ok){const j=await r.json(),n=(x,o,t,f,m)=>x==1?o:x==2?t:x+' '+(x%100>=3&&x%100<=10?f:m);
  b=[j.msgs&&n(j.msgs,'رسالة واحدة جديدة','رسالتان جديدتان','رسائل جديدة','رسالة جديدة'),j.upds&&n(j.upds,'طلب تحديث واحد','طلبا تحديث','طلبات تحديث','طلب تحديث')].filter(Boolean).join('، ')||b}}catch(x){}
 await self.registration.showNotification('لوحة مجلس عسير',{body:b,tag:'asir',renotify:true,lang:'ar',dir:'rtl',icon:'/pwa/icon-192.png',badge:'/pwa/favicon-48.png'})})()));
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil((async()=>{const L=await self.clients.matchAll({type:'window',includeUncontrolled:true}),c=L.find(x=>/#\\/admin/.test(x.url));if(c)return c.focus();return self.clients.openWindow('/admin')})())});`;
