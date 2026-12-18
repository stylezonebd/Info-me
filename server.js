// Info-Uddokta server: স্ট্যাটিক ফাইল সার্ভ করে + Telegram টোকেন গোপন রাখে
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const TG_TOKEN = process.env.TG_BOT_TOKEN || '';
const TG_CHAT = process.env.TG_CHAT_ID || '';
const DB = (process.env.FIREBASE_DB_URL || 'https://information-fc4cf-default-rtdb.firebaseio.com').replace(/\/+$/, '');

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon'
};
// এই ফাইলগুলো কখনো ব্রাউজারে দেওয়া হবে না
const BLOCKED = new Set(['server.js', 'package.json', 'package-lock.json', 'extract-assets.js', 'readme.md']);

const esc = s => String(s ?? '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const tgTime = () => new Date().toLocaleString('bn-BD', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Dhaka' });

async function dbGet(p) {
  try { const r = await fetch(`${DB}/${p}.json`); return r.ok ? await r.json() : null; } catch (e) { return null; }
}
async function sendTG(text) {
  if (!TG_TOKEN || !TG_CHAT) return false;
  try {
    const r = await fetch(`https://api.telegram.org/bot${TG_TOKEN}/sendMessage`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: TG_CHAT, text, parse_mode: 'HTML', disable_web_page_preview: true })
    });
    return r.ok;
  } catch (e) { return false; }
}

// মেসেজ ক্লায়েন্টের কথায় নয়, ডাটাবেস থেকে পড়ে বানানো হয় (নকল মেসেজ ঠেকাতে)
async function buildMessage(kind, id) {
  const fresh = t => t && Date.now() - Number(t) < 15 * 60 * 1000;
  if (kind === 'register') {
    const r = await dbGet('registrations/' + id);
    if (!r || !fresh(r.timestamp)) return null;
    const fee = Number(r.amount) || 0;
    return `🆕 <b>নতুন একাউন্ট তৈরি হয়েছে</b>\n━━━━━━━━━━━━━━\n👤 <b>নাম</b>: ${esc(r.name)}\n📞 <b>ফোন</b>: ${esc(r.phone)}\n🆔 <b>ইউজার কী</b>: <code>${esc(r.userKey)}</code>\n💰 <b>ফি</b>: টাকা${fee}\n🏦 <b>মেথড</b>: ${esc(fee > 0 ? r.method : '—')}\n📱 <b>প্রেরক</b>: ${esc(r.senderNumber || '—')}\n🔖 <b>TrxID</b>: <code>${esc(r.trxId || '—')}</code>\n🕒 ${tgTime()}`;
  }
  if (kind === 'order') {
    const o = await dbGet('orders/' + id);
    if (!o || !fresh(o.timestamp)) return null;
    const u = (await dbGet('users/' + o.userKey)) || {};
    const fields = Object.entries(o.fieldsData || {}).map(([k, v]) => `• <b>${esc(k)}</b>: ${esc(v)}`).join('\n');
    return `🛒 <b>নতুন অর্ডার</b>\n━━━━━━━━━━━━━━\n👤 <b>ইউজার</b>: ${esc(o.userName || 'ইউজার')}\n🆔 <b>ইউজার কী</b>: <code>${esc(o.userKey)}</code>\n📞 <b>ফোন</b>: ${esc(u.phone || 'নেই')}\n🧾 <b>সার্ভিস</b>: ${esc(o.serviceTitle)}\n💰 <b>মূল্য</b>: টাকা${esc(o.price)}\n📝 <b>তথ্য</b>:\n${fields}\n🆔 <b>Order ID</b>: <code>${esc(id)}</code>\n🕒 ${tgTime()}`;
  }
  if (kind === 'deposit') {
    const d = await dbGet('money_requests/' + id);
    if (!d || !fresh(d.timestamp)) return null;
    const u = (await dbGet('users/' + d.userKey)) || {};
    return `💳 <b>নতুন ডিপোজিট রিকোয়েস্ট</b>\n━━━━━━━━━━━━━━\n👤 <b>ইউজার</b>: ${esc(d.userName || 'ইউজার')}\n🆔 <b>ইউজার কী</b>: <code>${esc(d.userKey)}</code>\n📞 <b>ফোন</b>: ${esc(u.phone || 'নেই')}\n💰 <b>পরিমাণ</b>: টাকা${esc(d.amount)}\n🏦 <b>মেথড</b>: ${esc(d.method)}\n📱 <b>প্রেরক</b>: ${esc(d.senderNumber)}\n🔖 <b>TrxID</b>: <code>${esc(d.trxId)}</code>\n🆔 <b>Request ID</b>: <code>${esc(id)}</code>\n🕒 ${tgTime()}`;
  }
  return null;
}

const sent = new Set();
const hits = new Map();
setInterval(() => hits.clear(), 5 * 60 * 1000);
function limited(ip) {
  const n = Date.now(), a = (hits.get(ip) || []).filter(t => n - t < 60000);
  a.push(n); hits.set(ip, a); return a.length > 20;
}
function json(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj));
}

async function handleNotify(req, res) {
  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  if (limited(ip)) return json(res, 429, { ok: false });
  let body = '';
  req.on('data', c => { body += c; if (body.length > 1024) req.destroy(); });
  req.on('end', async () => {
    let p; try { p = JSON.parse(body); } catch (e) { return json(res, 400, { ok: false }); }
    const kind = String(p.kind || ''), id = String(p.id || '');
    if (!['register', 'order', 'deposit'].includes(kind) || !/^[-\w]{10,40}$/.test(id)) return json(res, 400, { ok: false });
    const key = kind + ':' + id;
    if (sent.has(key)) return json(res, 200, { ok: true });
    const msg = await buildMessage(kind, id);
    if (!msg) return json(res, 404, { ok: false });
    sent.add(key);
    if (sent.size > 5000) sent.clear();
    json(res, 200, { ok: await sendTG(msg) });
  });
}

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (req.method === 'POST' && url.pathname === '/api/notify') return handleNotify(req, res);
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }

  let name = path.basename(decodeURIComponent(url.pathname));
  if (!name) name = 'index.html';
  const ext = path.extname(name).toLowerCase();
  if (BLOCKED.has(name.toLowerCase()) || !MIME[ext]) { res.writeHead(404); return res.end('Not found'); }

  fs.readFile(path.join(__dirname, name), (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, {
      'Content-Type': MIME[ext], 'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin'
    });
    res.end(req.method === 'HEAD' ? undefined : data);
  });
}).listen(PORT, () => console.log('Info-Uddokta running on port ' + PORT));
