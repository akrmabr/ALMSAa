/* ALMSA admin — core: اتصال، أدوات، واجهة */
(function () {
'use strict';
const A = window.A = {};
A.cfg = window.ALMSA_CONFIG || {};
A.$ = (s, r = document) => r.querySelector(s);
A.$$ = (s, r = document) => [...r.querySelectorAll(s)];
A.esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const { $, esc } = A;
A.sb = (window.supabase && A.cfg.SUPABASE_URL)
  ? window.supabase.createClient(A.cfg.SUPABASE_URL, A.cfg.SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }) : null;

/* ---------- الأدوار ---------- */
A.ROLE_LABEL = { super_admin: 'مدير أعلى', president: 'الرئيس', secretary_general: 'الأمين العام', media_secretary: 'أمين الإعلام', office_secretary: 'أمين العضوية / الأمانة', member: 'عضو (بلا صلاحيات)' };
const LEAD = ['super_admin', 'president', 'secretary_general'];
A.GROUPS = { any: [...LEAD, 'media_secretary', 'office_secretary'], leadership: LEAD, content: [...LEAD, 'media_secretary'], requests: [...LEAD, 'office_secretary'], super: ['super_admin'] };
A.can = perm => A.GROUPS[perm || 'any'].includes(A.state.role);
A.state = { user: null, profile: null, role: null };

/* ---------- أخطاء ---------- */
A.errMsg = e => {
  const m = String((e && (e.message || e.error_description || e.error)) || e || ''), c = e && e.code;
  if (/row-level security|permission denied|forbidden|42501/i.test(m + c)) return 'ليست لديك صلاحية لتنفيذ هذا الإجراء.';
  if (c === '23505' || /duplicate key/i.test(m)) return 'هذه القيمة مكررة (موجودة مسبقاً).';
  if (c === '23503' || /foreign key/i.test(m)) return 'لا يمكن تنفيذ العملية لأن السجل مرتبط ببيانات أخرى.';
  if (c === '23502') return 'حقل مطلوب فارغ.';
  if (c === '23514') return 'قيمة غير مسموح بها.';
  if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return 'تعذّر الاتصال بالخادم. تحقق من الإنترنت.';
  if (/Invalid login credentials/i.test(m)) return 'البريد الإلكتروني أو كلمة المرور غير صحيحة.';
  if (/Email not confirmed/i.test(m)) return 'البريد غير مؤكد بعد.';
  if (/Failed to send a request to the Edge Function|FunctionsFetchError|FunctionsRelayError/i.test(m + (e && e.name))) return 'الدالة (admin-users) غير منشورة بعد على Supabase — راجع دليل الإعداد.';
  return m || 'حدث خطأ غير متوقع.';
};

/* ---------- تواريخ (توقيت السودان UTC+2) ---------- */
const TZ = 'Africa/Khartoum', OFF = 2 * 3600e3;
const f1 = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'short', year: 'numeric', timeZone: TZ });
const f2 = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: TZ });
A.fmtDate = v => v ? f1.format(new Date(v)) : '—';
A.fmtDT = v => v ? f2.format(new Date(v)) : '—';
A.toLocalInput = iso => iso ? new Date(new Date(iso).getTime() + OFF).toISOString().slice(0, 16) : '';
A.fromLocalInput = v => v ? new Date(v + ':00+02:00').toISOString() : null;
A.slugify = t => (String(t || '').trim().toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, '').replace(/\s+/g, '-').slice(0, 60).replace(/-+$/, '') || 'item') + '-' + Math.random().toString(36).slice(2, 6);
A.debounce = (fn, ms = 300) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
A.assetUrl = u => {
  u = String(u || ''); if (!u) return '';
  if (/^(https?:|data:|blob:)/i.test(u)) return u;
  const base = A.cfg.SITE_URL ? A.cfg.SITE_URL.replace(/\/$/, '') + '/' : '../';
  return base + u.replace(/^\.?\//, '');
};

/* ---------- واجهة: إشعارات / نوافذ / تأكيد ---------- */
A.toast = (msg, type = 'ok', ms = 3600) => {
  let host = $('#toasts'); if (!host) { host = document.createElement('div'); host.id = 'toasts'; host.setAttribute('aria-live', 'polite'); document.body.appendChild(host); }
  const t = document.createElement('div'); t.className = 'toast ' + type; t.textContent = msg; host.appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, ms);
};
let modalStack = [];
A.modal = ({ title, body, wide, onClose, foot } = {}) => {
  const el = document.createElement('div'); el.className = 'overlay';
  el.innerHTML = `<div class="dlg${wide ? ' wide' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title || '')}"><header><h3>${esc(title || '')}</h3><button class="x" type="button" aria-label="إغلاق">×</button></header><div class="dlg-body"></div>${foot ? '<footer class="dlg-foot"></footer>' : ''}</div>`;
  const b = $('.dlg-body', el); if (typeof body === 'string') b.innerHTML = body; else if (body) b.appendChild(body);
  if (foot) { const f = $('.dlg-foot', el); if (typeof foot === 'string') f.innerHTML = foot; else f.appendChild(foot); }
  const prev = document.activeElement;
  const api = { el, body: b, close() { el.remove(); modalStack = modalStack.filter(x => x !== api); if (!modalStack.length) document.body.classList.remove('noscroll'); prev?.focus?.(); onClose && onClose(); } };
  $('.x', el).onclick = api.close;
  el.addEventListener('mousedown', e => { if (e.target === el && !el.dataset.sticky) api.close(); });
  document.body.appendChild(el); document.body.classList.add('noscroll'); modalStack.push(api);
  setTimeout(() => (A.$$('input:not([type=hidden]):not([readonly]):not([disabled]),textarea,select', b)[0] || $('.x', el)).focus(), 40);
  return api;
};
document.addEventListener('keydown', e => { if (e.key === 'Escape' && modalStack.length) modalStack[modalStack.length - 1].close(); });
A.confirm = ({ title = 'تأكيد', text = '', ok = 'تأكيد', danger = false } = {}) => new Promise(res => {
  let done = false; const fin = v => { if (!done) { done = true; res(v); } };
  const m = A.modal({ title, body: `<p class="confirm-text">${esc(text)}</p>`, foot: `<button class="btn ${danger ? 'danger' : 'primary'}" data-ok>${esc(ok)}</button><button class="btn ghost" data-no>إلغاء</button>`, onClose: () => fin(false) });
  $('[data-ok]', m.el).onclick = () => { fin(true); m.close(); }; $('[data-no]', m.el).onclick = () => m.close();
  $('[data-ok]', m.el).focus();
});
A.busy = async (btn, fn) => { if (!btn) return fn(); const t = btn.innerHTML; btn.disabled = true; btn.classList.add('loading'); try { return await fn(); } finally { btn.disabled = false; btn.classList.remove('loading'); btn.innerHTML = t; } };

/* ---------- علاقات (قوائم الربط) مع تخزين مؤقت ---------- */
const relCache = {};
A.rel = (table, label = 'name', extra = '') => {
  const k = table + ':' + label;
  if (!relCache[k]) relCache[k] = A.sb.from(table).select('id,' + label + extra).order(label).limit(2000).then(r => { if (r.error) { delete relCache[k]; return []; } return r.data.map(x => ({ id: x.id, label: x[label] })); });
  return relCache[k];
};
A.relReset = () => Object.keys(relCache).forEach(k => delete relCache[k]);

/* ---------- صور: ضغط + رفع إلى Storage ---------- */
async function shrink(file, max = 1600, q = .86) {
  const bmp = await createImageBitmap(file); const r = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * r); c.height = Math.round(bmp.height * r);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise(ok => c.toBlob(ok, 'image/webp', q));
  return blob && blob.type === 'image/webp' ? blob : await new Promise(ok => c.toBlob(ok, 'image/jpeg', q));
}
A.uploadImage = async (file, folder = 'misc') => {
  if (!file.type.startsWith('image/')) throw new Error('الملف المختار ليس صورة.');
  if (file.size > 15 * 1024 * 1024) throw new Error('حجم الصورة كبير (الحد 15MB).');
  let blob = file;
  if (!/gif|svg/.test(file.type)) { try { blob = await shrink(file); } catch { blob = file; } }
  const ext = ({ 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif', 'image/avif': 'avif' })[blob.type] || 'jpg';
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await A.sb.storage.from('media').upload(path, blob, { contentType: blob.type, cacheControl: '31536000', upsert: false });
  if (error) throw error;
  return A.sb.storage.from('media').getPublicUrl(path).data.publicUrl;
};

/* ---------- CSV ---------- */
A.csvEscape = v => { v = v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v); return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
A.downloadCSV = (name, head, rows) => {
  const text = '﻿' + [head, ...rows].map(r => r.map(A.csvEscape).join(',')).join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
};
A.parseCSV = text => {
  text = text.replace(/^﻿/, ''); const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true;
    else if (c === ',' || c === ';') { row.push(cur); cur = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; }
    else cur += c;
  }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
  return rows.filter(r => r.some(x => String(x).trim() !== ''));
};

/* ---------- الجلسة: خمول ---------- */
let idleT; A.armIdle = () => {
  const reset = () => { clearTimeout(idleT); idleT = setTimeout(async () => { await A.sb.auth.signOut(); location.reload(); }, (A.cfg.IDLE_MINUTES || 60) * 60e3); };
  ['click', 'keydown', 'mousemove', 'touchstart'].forEach(ev => document.addEventListener(ev, A.debounce(reset, 1000), { passive: true })); reset();
};
})();
