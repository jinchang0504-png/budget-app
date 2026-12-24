// Budget app backend (Google Apps Script).
// Paste this into Extensions > Apps Script of the budget Sheet.
// Before deploying, add a Script Property named TOKEN (Project Settings > Script Properties).
// Every request must send the same token, or it is rejected.
// After changing this code: Deploy > Manage deployments > edit the existing deployment > New version.
// (A "New deployment" gets a new URL and disconnects every device.)

const HEAD = {
  tx: ['id', 'date', 'type', 'amount', 'category', 'memo', 'createdAt'],
  fav: ['id', 'label', 'type', 'amount', 'category', 'memo', 'day'],
  config: ['key', 'value'],
  pending: ['id', 'date', 'type', 'amount', 'memo', 'source', 'status', 'createdAt'],
  push: ['endpoint', 'p256dh', 'auth', 'ua', 'createdAt'],
};
const EXPENSE_CATS = ['식비', '교통', '쇼핑', '주거', '공과금', '건강', '여가', '헌금', '기타'];
const APP_URL = 'https://jinchang0504-png.github.io/budget-app/';

// The app only uses POST (Content-Type: text/plain, so browsers skip the CORS preflight).
// Body: {token, action, ...}.
// Actions: list, pendingCount, add, update, delete, favAdd, favUpdate, favDelete, setConfig,
//          scan, pendingDismiss, pushSubscribe, pushTest, ocr, tap.
function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    if (!authorized(body.token)) return json({ error: 'unauthorized' });
    if (body.action === 'list') return json({ tx: readAll('tx'), fav: readAll('fav'), config: readConfig(), pending: openPending() });
    if (body.action === 'pendingCount') return json({ count: openPending().length });
    if (body.action === 'ocr') return json({ text: ocrImage(body.image) });

    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      switch (body.action) {
        case 'add': return json({ ok: true, existed: !addRow('tx', body.tx) });
        case 'update': if (!replace('tx', body.tx)) return json({ error: 'not found' }); break;
        case 'delete': remove('tx', body.id); break;
        case 'favAdd': return json({ ok: true, existed: !addRow('fav', body.fav) });
        case 'favUpdate': if (!replace('fav', body.fav)) return json({ error: 'not found' }); break;
        case 'favDelete': remove('fav', body.id); break;
        case 'setConfig': setConfig(body.key, body.value); break;
        case 'scan': return json({ ok: true, found: scanPayments(), pending: openPending() });
        case 'tap': addTap(body); break;
        case 'pendingDismiss': setPendingStatus(body.id, 'dismissed'); break;
        case 'pushSubscribe': savePushSubscription(body.sub, body.ua); break;
        case 'pushTest': return json({ ok: true, results: sendPushAll() });
        default: return json({ error: 'unknown action' });
      }
    } finally {
      lock.releaseLock();
    }
    return json({ ok: true });
  } catch (err) {
    return json({ error: String(err.message || err) });
  }
}

// Opening the web app URL in a browser shows this instead of an error page.
function doGet() {
  return json({ ok: true, hint: 'Budget API is running. The app talks to it with POST.' });
}

function authorized(token) {
  const expected = PropertiesService.getScriptProperties().getProperty('TOKEN');
  return !!expected && token === expected;
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// Gets a tab, creating it with a header row on first use.
// Every column is plain text except amount, so dates and memos are never auto-converted.
// An existing tab whose header is shorter than HEAD (a column was added later) gets the new header.
function sheet(name) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const head = HEAD[name];
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.setFrozenRows(1);
    sh.getRange('A:Z').setNumberFormat('@');
    if (head.includes('amount')) sh.getRange(1, head.indexOf('amount') + 1, sh.getMaxRows(), 1).setNumberFormat('0.00');
  }
  if (sh.getLastColumn() < head.length) sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold');
  return sh;
}

function readAll(name) {
  const head = HEAD[name];
  const values = sheet(name).getDataRange().getValues().slice(1);
  const tz = Session.getScriptTimeZone();
  return values.filter(r => r[0] !== '').map(r => {
    const o = {};
    head.forEach((k, i) => {
      let v = r[i] === undefined ? '' : r[i];
      // A date typed by hand in the Sheet comes back as a Date object.
      if (v instanceof Date) v = Utilities.formatDate(v, tz, 'yyyy-MM-dd');
      o[k] = k === 'amount' ? Number(v) : String(v);
    });
    return o;
  });
}

function readConfig() {
  const out = {};
  for (const r of sheet('config').getDataRange().getValues().slice(1)) {
    if (r[0] !== '') out[String(r[0])] = Number(r[1]);
  }
  return out;
}

// Only the total budget, per-category budgets and "skip:auto-…" marks (a deleted automatic entry,
// so the other device doesn't add it back) can be stored.
function setConfig(key, value) {
  const ok = key === 'budget' || (typeof key === 'string' && key.startsWith('cat:') && EXPENSE_CATS.includes(key.slice(4)))
    || (typeof key === 'string' && /^skip:auto-[\w-]{1,100}$/.test(key) && Number(value) === 1);
  const v = Number(value);
  if (!ok || value === '' || value === null || !isFinite(v) || v < 0 || v > 10000000) throw new Error('bad config');
  const sh = sheet('config');
  const row = findRow('config', key);
  if (row) sh.getRange(row, 2).setValue(v);
  else sh.appendRow([key, v]);
}

// Validates an incoming object and turns it into a Sheet row.
function toRow(name, o) {
  if (!o || !o.id) throw new Error('missing id');
  if (o.type !== 'expense' && o.type !== 'income') throw new Error('bad type');
  const amount = Number(o.amount);
  if (!isFinite(amount) || amount <= 0) throw new Error('bad amount');
  if (name === 'tx' && !/^\d{4}-\d{2}-\d{2}$/.test(o.date)) throw new Error('bad date');
  if (name === 'fav' && o.day != null && o.day !== '' && !/^([1-9]|[12]\d|3[01])$/.test(String(o.day))) throw new Error('bad day');
  return HEAD[name].map(k => {
    if (k === 'amount') return amount;
    const s = String(o[k] == null ? '' : o[k]).slice(0, 200);
    return /^[=+\-@\t\r]/.test(s) ? "'" + s : s; // never let user text run as a formula
  });
}

// Appends unless a row with the same id exists (so the same entry sent twice is stored once).
function addRow(name, o) {
  const values = toRow(name, o);
  if (findRow(name, o.id)) return false;
  sheet(name).appendRow(values);
  return true;
}

function findRow(name, id) {
  const ids = sheet(name).getRange('A:A').getValues();
  for (let i = 1; i < ids.length; i++) if (String(ids[i][0]) === String(id)) return i + 1;
  return 0;
}

function replace(name, o) {
  const row = findRow(name, o && o.id);
  if (!row) return false;
  const values = toRow(name, o);
  sheet(name).getRange(row, 1, 1, values.length).setValues([values]);
  return true;
}

function remove(name, id) {
  const row = findRow(name, id);
  if (row) sheet(name).deleteRow(row);
}

// ---------------------------------------------------------------------------
// Payment emails -> "확인 대기" (pending) list.
// Reads Gmail read-only through the Gmail REST API (scope gmail.readonly, see appsscript.json).
// Each email becomes one pending row with id "gm-<gmail message id>"; when the user confirms it,
// the app saves an entry with the same id, so nothing is ever imported twice.
// ---------------------------------------------------------------------------

const MAIL_QUERY = 'from:(HSBC@notification.hsbc.com.hk OR noreply@uber.com)';
const SCOPES = [
  'https://www.googleapis.com/auth/spreadsheets.currentonly',
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/script.external_request',
  'https://www.googleapis.com/auth/script.scriptapp',
];

// Google's consent screen lets you untick single permissions. A Gmail REST call made without the
// Gmail permission just fails with 403, so Apps Script never asks again. This makes it ask:
// run checkScopes from the editor, and Google shows the permission screen for whatever is missing.
// (getAuthorizationStatus() can say REQUIRED even when every scope is granted, so compare the lists.)
function checkScopes() {
  const granted = ScriptApp.getAuthorizationInfo(ScriptApp.AuthMode.FULL, SCOPES).getAuthorizedScopes() || [];
  const missing = SCOPES.filter(s => !granted.includes(s));
  if (missing.length) ScriptApp.requireScopes(ScriptApp.AuthMode.FULL, missing);
}

// Run from the editor to see what Google has actually granted.
function authStatus() {
  const info = ScriptApp.getAuthorizationInfo(ScriptApp.AuthMode.FULL, SCOPES);
  console.log('status: ' + info.getAuthorizationStatus());
  console.log('granted: ' + JSON.stringify(info.getAuthorizedScopes()));
}

// Pending rows the user hasn't confirmed (no entry with that id yet) or dismissed.
function openPending() {
  const txIds = new Set(readAll('tx').map(t => t.id));
  return readAll('pending').filter(p => p.status !== 'dismissed' && !txIds.has(p.id));
}

function setPendingStatus(id, status) {
  const row = findRow('pending', id);
  if (row) sheet('pending').getRange(row, HEAD.pending.indexOf('status') + 1).setValue(status);
}

// Looks at payment emails from the last 3 days (never before the first scan) and adds new ones.
function scanPayments() {
  checkScopes();
  const props = PropertiesService.getScriptProperties();
  let since = Number(props.getProperty('SCAN_SINCE'));
  if (!since) {
    // First run: start from midnight today in Hong Kong, so old months aren't imported.
    const today = Utilities.formatDate(new Date(), 'Asia/Hong_Kong', 'yyyy-MM-dd');
    since = Math.floor(new Date(today + 'T00:00:00+08:00').getTime() / 1000);
    props.setProperty('SCAN_SINCE', String(since));
  }
  const after = Math.max(since, Math.floor(Date.now() / 1000) - 3 * 86400);
  const known = new Set(readAll('pending').map(p => p.id).concat(readAll('tx').map(t => t.id)));
  const ids = gmailList(MAIL_QUERY + ' after:' + after);
  const found = [];
  for (const id of ids) {
    if (known.has('gm-' + id)) continue;
    const m = gmailGet(id);
    const p = parsePayment(m.subject, m.from, m.text, m.internalDate);
    if (!p) continue;
    const row = { id: 'gm-' + id, date: p.date, type: p.type, amount: p.amount, memo: p.memo, source: p.source, status: '', createdAt: new Date().toISOString() };
    appendPending(row);
    found.push(row);
  }
  return found;
}

function appendPending(row) {
  sheet('pending').appendRow(HEAD.pending.map(k => k === 'amount' ? row.amount : String(row[k]).replace(/^([=+\-@\t\r])/, "'$1")));
}

// A card tap sent by the iPhone Shortcuts "Transaction" automation: {card, merchant, amount}.
// Octopus sends no amount or merchant, so amount 0 means "ask in the app".
function addTap(b) {
  const amount = Number(String(b.amount || '').replace(/[^\d.]/g, '')) || 0;
  const date = Utilities.formatDate(new Date(), 'Asia/Hong_Kong', 'yyyy-MM-dd');
  appendPending({ id: 'tp-' + Utilities.getUuid(), date, type: 'expense', amount, memo: String(b.merchant || '').slice(0, 80),
    source: String(b.card || 'Octopus').slice(0, 40), status: '', createdAt: new Date().toISOString() });
}

// Receipt photo (base64 JPEG) -> text, using Google Drive's OCR: upload it as a Google Doc,
// export the text, then delete the temporary file. Needs the drive.file scope (files this script creates).
function ocrImage(b64) {
  if (typeof b64 !== 'string' || !b64 || b64.length > 8000000) throw new Error('bad image');
  const auth = { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() };
  const boundary = 'b' + Utilities.getUuid();
  const head = '--' + boundary + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' +
    JSON.stringify({ name: 'receipt-ocr-tmp', mimeType: 'application/vnd.google-apps.document' }) +
    '\r\n--' + boundary + '\r\nContent-Type: image/jpeg\r\n\r\n';
  const payload = Utilities.newBlob(head).getBytes()
    .concat(Utilities.base64Decode(b64))
    .concat(Utilities.newBlob('\r\n--' + boundary + '--').getBytes());
  const up = UrlFetchApp.fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id', {
    method: 'post', contentType: 'multipart/related; boundary=' + boundary, payload: payload, headers: auth, muteHttpExceptions: true,
  });
  if (up.getResponseCode() !== 200) throw new Error('ocr ' + up.getResponseCode() + ': ' + up.getContentText().slice(0, 200));
  const id = JSON.parse(up.getContentText()).id;
  try {
    const out = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + id + '/export?mimeType=text/plain', { headers: auth, muteHttpExceptions: true });
    if (out.getResponseCode() !== 200) throw new Error('ocr export ' + out.getResponseCode());
    // Drive sends no charset with the text, so decode the bytes as UTF-8 ourselves (Chinese came out garbled).
    return Utilities.newBlob(out.getContent()).getDataAsString('UTF-8').replace(/^﻿/, '');
  } finally {
    UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + id, { method: 'delete', headers: auth, muteHttpExceptions: true });
  }
}

function gmailFetch(path) {
  const res = UrlFetchApp.fetch('https://gmail.googleapis.com/gmail/v1/users/me/' + path, {
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true,
  });
  if (res.getResponseCode() !== 200) throw new Error('gmail ' + res.getResponseCode() + ': ' + res.getContentText().slice(0, 300));
  return JSON.parse(res.getContentText());
}
function gmailList(q) {
  return (gmailFetch('messages?maxResults=50&q=' + encodeURIComponent(q)).messages || []).map(m => m.id);
}
function gmailGet(id) {
  const m = gmailFetch('messages/' + id + '?format=full');
  const header = n => ((m.payload.headers || []).find(h => h.name.toLowerCase() === n) || {}).value || '';
  let plain = '', html = '';
  (function walk(part) {
    if (part.body && part.body.data) {
      const s = Utilities.newBlob(Utilities.base64DecodeWebSafe(part.body.data)).getDataAsString('UTF-8');
      if (part.mimeType === 'text/plain' && !plain) plain = s;
      if (part.mimeType === 'text/html' && !html) html = s;
    }
    (part.parts || []).forEach(walk);
  })(m.payload);
  return { subject: header('subject'), from: header('from'), text: plain || htmlToText(html), internalDate: Number(m.internalDate) };
}
function htmlToText(h) {
  return h.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<br\s*\/?>|<\/(p|div|tr|td|li|h\d)>/gi, '\n').replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
}

// One email -> {date, type, amount, memo, source}, or null if it isn't a payment we understand.
// Pure function (no Apps Script services), so it can be tested outside Google.
function parsePayment(subject, from, text, internalDateMs) {
  const t = String(text).replace(/[|\u00a0]/g, ' ').replace(/\s+/g, ' ');
  const hkDate = new Date(internalDateMs + 8 * 3600 * 1000).toISOString().slice(0, 10);
  const num = s => Number(String(s).replace(/,/g, ''));
  const date = (t.match(/(?:Payment date|Withdrawal date)\s*:?[^0-9]{0,20}(\d{4}-\d{2}-\d{2})/i) || t.match(/ on (\d{4}-\d{2}-\d{2})/) || [])[1] || hkDate;
  const amt = re => { const m = t.match(re); return m ? num(m[1]) : 0; };
  const hkd = amt(/(?:Payment amount|Returned amount|Amount)\s*:?[^0-9]{0,30}?HKD\s*([\d,]+(?:\.\d+)?)/i);
  const clean = s => String(s || '').trim().replace(/\s+/g, ' ').slice(0, 60);
  let out = null;
  if (/uber/i.test(from)) {
    const total = amt(/(?:합계|Total)\s*:?\s*HK\$\s*([\d,]+(?:\.\d+)?)/i);
    if (total) out = { type: 'expense', amount: total, memo: 'Uber', source: 'Uber 영수증' };
  } else if (/Direct debit authorisation payment advice/i.test(subject)) {
    if (hkd) out = { type: 'expense', amount: hkd, memo: '', source: 'HSBC 자동결제' };
  } else if (/Successful payment transfer|Payment instruction advice/i.test(subject)) {
    const payee = (t.match(/Payee name\s*:?\s*(.+?)\s+(?:Payment amount|Debit account)/i) || [])[1];
    if (hkd) out = { type: 'expense', amount: hkd, memo: clean(payee), source: 'HSBC 송금' };
  } else if (/Payment Notification/i.test(subject)) {
    const m = t.match(/transfer of HKD\s*([\d,]+(?:\.\d+)?) was made to [^"]*"([^"]+)"/i);
    if (m) out = { type: 'expense', amount: num(m[1]), memo: clean(m[2]), source: 'HSBC 송금' };
  } else if (/Fund transfer credit advice/i.test(subject)) {
    const payer = (t.match(/Payer\s*:\s*(?:付款人\s*：)?\s*(.+?)\s+Payer bank/i) || [])[1];
    if (hkd) out = { type: 'income', amount: hkd, memo: clean(payer), source: 'HSBC 입금' };
  } else if (/Payment return advice/i.test(subject)) {
    const payee = (t.match(/Original payee\s*:\s*(?:原受款人\s*：)?\s*(.+?)\s+Original beneficiary/i) || [])[1];
    if (hkd) out = { type: 'income', amount: hkd, memo: clean('환불 ' + (payee || '')), source: 'HSBC 환불' };
  } else if (/cash withdrawal/i.test(subject)) {
    if (hkd) out = { type: 'expense', amount: hkd, memo: '현금 인출', source: 'HSBC 현금' };
  }
  return out && out.amount > 0 ? Object.assign({ date }, out) : null;
}

// ---------------------------------------------------------------------------
// Web Push: the nightly reminder that shows up on the 가계부 icon.
// Pushes carry no payload (so no payload encryption is needed); the app's service worker asks this
// script how many payments are waiting and writes the notification text itself.
// Only the VAPID signature (ES256 = ECDSA P-256 + SHA-256) is needed. Apps Script has no ECDSA, so it is
// implemented below with BigInt; the private key lives in Script Properties (VAPID_PRIVATE), never in code.
// ---------------------------------------------------------------------------

function savePushSubscription(sub, ua) {
  if (!sub || !/^https:\/\//.test(sub.endpoint) || !sub.keys) throw new Error('bad subscription');
  const row = [sub.endpoint, sub.keys.p256dh || '', sub.keys.auth || '', String(ua || '').slice(0, 120), new Date().toISOString()];
  const r = findRow('push', sub.endpoint);
  if (r) sheet('push').getRange(r, 1, 1, row.length).setValues([row]);
  else sheet('push').appendRow(row);
}

function sendPushAll() {
  const props = PropertiesService.getScriptProperties();
  const priv = props.getProperty('VAPID_PRIVATE'), pub = props.getProperty('VAPID_PUBLIC');
  if (!priv || !pub) throw new Error('VAPID keys missing');
  const subs = readAll('push'), results = [];
  for (const s of subs) {
    const u = s.endpoint.match(/^(https:\/\/[^/]+)/)[1];
    const jwt = vapidJwt(u, priv);
    const res = UrlFetchApp.fetch(s.endpoint, {
      method: 'post', payload: '', muteHttpExceptions: true,
      headers: { TTL: '86400', Urgency: 'normal', Authorization: 'vapid t=' + jwt + ', k=' + pub },
    });
    const code = res.getResponseCode();
    results.push({ host: u, code });
    if (code === 404 || code === 410) remove('push', s.endpoint); // the phone unsubscribed
  }
  return results;
}

// Runs every evening at 21:00 Hong Kong time (see setupNightly).
function nightly() {
  scanPayments();
  if (openPending().length) sendPushAll();
}

// Run once from the editor (select setupNightly, press Run). Safe to run again.
function setupNightly() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'nightly').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('nightly').timeBased().everyDays(1).atHour(21).inTimezone('Asia/Hong_Kong').create();
}

// --- ES256 (ECDSA over P-256 with SHA-256), RFC 6979 deterministic nonces ---
const B = x => BigInt(x);
const EC = {
  p: B('0xffffffff00000001000000000000000000000000ffffffffffffffffffffffff'),
  n: B('0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551'),
  G: [B('0x6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296'), B('0x4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5')],
};
const ecMod = (a, m) => ((a % m) + m) % m;
function ecInv(a, m) {
  let [r0, r1, s0, s1] = [ecMod(a, m), m, B(1), B(0)];
  while (r1 !== B(0)) { const q = r0 / r1; [r0, r1] = [r1, r0 - q * r1]; [s0, s1] = [s1, s0 - q * s1]; }
  return ecMod(s0, m);
}
function ecAdd(P, Q) {
  if (!P) return Q; if (!Q) return P;
  const p = EC.p;
  let l;
  if (P[0] === Q[0]) {
    if (ecMod(P[1] + Q[1], p) === B(0)) return null;
    l = ecMod((B(3) * P[0] * P[0] - B(3)) * ecInv(B(2) * P[1], p), p);
  } else {
    l = ecMod((Q[1] - P[1]) * ecInv(Q[0] - P[0], p), p);
  }
  const x = ecMod(l * l - P[0] - Q[0], p);
  return [x, ecMod(l * (P[0] - x) - P[1], p)];
}
function ecMul(k, P) {
  let R = null, A = P;
  while (k > B(0)) { if (k & B(1)) R = ecAdd(R, A); A = ecAdd(A, A); k >>= B(1); }
  return R;
}
const toUnsigned = a => Array.from(a, b => b & 255);
const toSigned = a => a.map(b => (b > 127 ? b - 256 : b));
const bytesToBig = a => a.reduce((acc, b) => (acc << B(8)) + B(b), B(0));
const bigToBytes = (x, len) => { const out = []; for (let i = 0; i < len; i++) { out.unshift(Number(x & B(255))); x >>= B(8); } return out; };
const sha256 = bytes => toUnsigned(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, toSigned(bytes)));
const hmac = (key, msg) => toUnsigned(Utilities.computeHmacSha256Signature(toSigned(msg), toSigned(key)));
const utf8 = s => toUnsigned(Utilities.newBlob(s).getBytes());
const b64url = bytes => Utilities.base64EncodeWebSafe(toSigned(bytes)).replace(/=+$/, '');
const fromB64url = s => toUnsigned(Utilities.base64DecodeWebSafe(s + '==='.slice((s.length + 3) % 4)));

function ecdsaSign(hashBytes, dBytes) {
  const n = EC.n, d = bytesToBig(dBytes), z = bytesToBig(hashBytes);
  // RFC 6979 section 3.2 (HMAC-SHA256 DRBG)
  const x = bigToBytes(d, 32), h = bigToBytes(ecMod(z, n), 32);
  let V = new Array(32).fill(1), K = new Array(32).fill(0);
  K = hmac(K, V.concat([0], x, h)); V = hmac(K, V);
  K = hmac(K, V.concat([1], x, h)); V = hmac(K, V);
  for (;;) {
    V = hmac(K, V);
    const k = bytesToBig(V);
    if (k > B(0) && k < n) {
      const R = ecMul(k, EC.G), r = ecMod(R[0], n);
      const s = ecMod(ecInv(k, n) * (z + r * d), n);
      if (r !== B(0) && s !== B(0)) return bigToBytes(r, 32).concat(bigToBytes(s, 32));
    }
    K = hmac(K, V.concat([0])); V = hmac(K, V);
  }
}

// VAPID token for one push service origin, valid 12 hours.
function vapidJwt(aud, privB64url, nowSec) {
  const now = nowSec || Math.floor(Date.now() / 1000);
  const enc = o => b64url(utf8(JSON.stringify(o)));
  const unsigned = enc({ typ: 'JWT', alg: 'ES256' }) + '.' + enc({ aud, exp: now + 12 * 3600, sub: APP_URL });
  return unsigned + '.' + b64url(ecdsaSign(sha256(utf8(unsigned)), fromB64url(privB64url)));
}
