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
};
const EXPENSE_CATS = ['식비', '교통', '쇼핑', '주거', '공과금', '건강', '여가', '헌금', '기타'];

// The app only uses POST (Content-Type: text/plain, so browsers skip the CORS preflight).
// Body: {token, action, ...}.
// Actions: list, add, update, delete, favAdd, favUpdate, favDelete, setConfig.
function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    if (!authorized(body.token)) return json({ error: 'unauthorized' });
    if (body.action === 'list') return json({ tx: readAll('tx'), fav: readAll('fav'), config: readConfig() });

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      switch (body.action) {
        case 'add': return json({ ok: true, existed: !addRow('tx', body.tx) });
        case 'update': if (!replace('tx', body.tx)) return json({ error: 'not found' }); break;
        case 'delete': remove('tx', body.id); break;
        case 'favAdd': return json({ ok: true, existed: !addRow('fav', body.fav) });
        case 'favUpdate': if (!replace('fav', body.fav)) return json({ error: 'not found' }); break;
        case 'favDelete': remove('fav', body.id); break;
        case 'setConfig': setConfig(body.key, body.value); break;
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

// Only the total budget and per-category budgets can be stored.
function setConfig(key, value) {
  const ok = key === 'budget' || (typeof key === 'string' && key.startsWith('cat:') && EXPENSE_CATS.includes(key.slice(4)));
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
    return /^[=+@]/.test(s) ? "'" + s : s; // never let user text run as a formula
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
