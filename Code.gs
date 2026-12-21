// Budget app backend (Google Apps Script).
// Paste this into Extensions > Apps Script of the budget Sheet.
// Before deploying, add a Script Property named TOKEN (Project Settings > Script Properties).
// Every request must send the same token, or it is rejected.

const HEAD = {
  tx: ['id', 'date', 'type', 'amount', 'category', 'memo', 'createdAt'],
  fav: ['id', 'label', 'type', 'amount', 'category', 'memo'],
};

// The app only uses POST (Content-Type: text/plain, so browsers skip the CORS preflight).
// Body: {token, action, ...}. Actions: list, add, update, delete, favAdd, favDelete.
function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    if (!authorized(body.token)) return json({ error: 'unauthorized' });
    if (body.action === 'list') return json({ tx: readAll('tx'), fav: readAll('fav') });

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      switch (body.action) {
        case 'add': sheet('tx').appendRow(toRow('tx', body.tx)); break;
        case 'update': if (!replace('tx', body.tx)) return json({ error: 'not found' }); break;
        case 'delete': remove('tx', body.id); break;
        case 'favAdd': sheet('fav').appendRow(toRow('fav', body.fav)); break;
        case 'favDelete': remove('fav', body.id); break;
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
function sheet(name) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    const head = HEAD[name];
    sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold');
    sh.setFrozenRows(1);
    sh.getRange('A:Z').setNumberFormat('@');
    sh.getRange(1, head.indexOf('amount') + 1, sh.getMaxRows(), 1).setNumberFormat('0.00');
  }
  return sh;
}

function readAll(name) {
  const head = HEAD[name];
  const values = sheet(name).getDataRange().getValues().slice(1);
  const tz = Session.getScriptTimeZone();
  return values.filter(r => r[0] !== '').map(r => {
    const o = {};
    head.forEach((k, i) => {
      let v = r[i];
      // A date typed by hand in the Sheet comes back as a Date object.
      if (v instanceof Date) v = Utilities.formatDate(v, tz, 'yyyy-MM-dd');
      o[k] = k === 'amount' ? Number(v) : String(v);
    });
    return o;
  });
}

// Validates an incoming object and turns it into a Sheet row.
function toRow(name, o) {
  if (!o || !o.id) throw new Error('missing id');
  if (o.type !== 'expense' && o.type !== 'income') throw new Error('bad type');
  const amount = Number(o.amount);
  if (!isFinite(amount) || amount <= 0) throw new Error('bad amount');
  if (name === 'tx' && !/^\d{4}-\d{2}-\d{2}$/.test(o.date)) throw new Error('bad date');
  return HEAD[name].map(k => {
    if (k === 'amount') return amount;
    const s = String(o[k] == null ? '' : o[k]).slice(0, 200);
    return /^[=+@]/.test(s) ? "'" + s : s; // never let user text run as a formula
  });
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
