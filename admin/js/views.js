/* ALMSA admin — العروض: قائمة/نموذج CRUD، لوحة المعلومات، الإعدادات، الحسابات، السجل */
(function () {
'use strict';
const A = window.A, { $, $$, esc } = A;
const root = () => $('#view');
const isTrue = v => v === true || v === 'true';

/* ============ مساعدات عرض الخلايا ============ */
const relMaps = {};
async function loadRels(fields) {
  const need = new Map();
  fields.forEach(f => { if (f.t === 'rel' || f.rel) { const r = f.rel || f; need.set(r.table + ':' + r.col, r); } });
  await Promise.all([...need.entries()].map(async ([k, r]) => { const rows = await A.rel(r.table, r.col); relMaps[k] = Object.fromEntries(rows.map(x => [x.id, x.label])); relMaps[k + ':list'] = rows; }));
}
const relLabel = (f, id) => id ? (relMaps[f.table + ':' + f.col]?.[id] || '—') : '—';
function badge(v) { const b = A.BADGE[v]; return b ? `<span class="badge ${b[1]}">${b[0]}</span>` : esc(v ?? '—'); }
function cell(f, r) {
  const v = r[f.k];
  switch (f.t) {
    case 'thumb': { const u = A.assetUrl(v); return u ? `<img class="thumb${f.round ? ' round' : ''}" src="${esc(u)}" alt="" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'thumb ph',textContent:'🖼'}))">` : '<span class="thumb ph">🖼</span>'; }
    case 'title': return `<strong>${esc(v || '—')}</strong>${f.sub && r[f.sub] ? `<div class="sub">${esc(String(r[f.sub]).slice(0, 70))}</div>` : ''}`;
    case 'badge': return badge(v);
    case 'bool': return `<span class="badge ${v ? 'ok' : 'mute'}">${v ? f.yes : f.no}</span>`;
    case 'flag': return v ? '<span class="badge info">★ مميز</span>' : '<span class="muted">—</span>';
    case 'date': return A.fmtDate(v);
    case 'dt': return A.fmtDT(v);
    case 'rel': return esc(relLabel(f, v));
    case 'num': return v == null ? '—' : esc(v);
    default: { const s = v == null || v === '' ? '—' : String(v); return `<span${f.ltr ? ' dir="ltr"' : ''}>${esc(f.clip && s.length > f.clip ? s.slice(0, f.clip) + '…' : s)}</span>`; }
  }
}
const plain = (m, f, r) => {
  const v = r[f.k];
  if (f.t === 'rel') return relLabel(f, v) === '—' ? '' : relLabel(f, v);
  if (f.t === 'bool') return v ? 'نعم' : 'لا';
  if (f.t === 'datetime') return v ? A.fmtDT(v) : '';
  if (f.t === 'select') return (f.options.find(o => o[0] === v) || [, v])[1] ?? '';
  return v ?? '';
};

/* ============ عرض القائمة ============ */
async function listView(key, params) {
  const m = A.M[key], R = root();
  const S = { page: 0, size: 20, q: '', filters: {}, sel: new Set(), total: 0, rows: [] };
  (m.filters || []).forEach(f => { if (params.get(f.k)) S.filters[f.k] = params.get(f.k); });
  R.innerHTML = `<div class="page-head"><div><h1>${m.icon} ${esc(m.title)}</h1><p class="muted" id="count">…</p></div><div class="head-actions" id="headActs"></div></div>
   <div class="card"><div class="toolbar" id="tb"></div><div id="bulk" class="bulk hidden"></div><div class="tablewrap" id="tw"><div class="skeleton-rows"></div></div><div class="pager" id="pager"></div></div>`;
  const canWrite = A.can(m.perm) && m.perm !== 'any' || (m.perm === 'any' && A.can('any'));
  const writable = m.perm === 'any' ? A.can('content') || A.can('requests') : A.can(m.perm);
  await loadRels([...m.cols, ...(m.filters || [])]);

  // أزرار الرأس
  const ha = $('#headActs');
  if (writable && m.canCreate !== false) ha.insertAdjacentHTML('beforeend', `<button class="btn primary" id="addBtn">＋ ${esc(m.single)} جديد</button>`);
  if (writable && m.multiUpload) ha.insertAdjacentHTML('beforeend', `<button class="btn" id="multiBtn">⬆ رفع عدة صور</button><input type="file" id="multiFile" accept="image/*" multiple hidden>`);
  if (writable && m.importer) ha.insertAdjacentHTML('beforeend', `<button class="btn" id="impBtn">⬇ استيراد CSV</button>`);
  ha.insertAdjacentHTML('beforeend', `<button class="btn" id="expBtn">⇩ تصدير CSV</button><button class="btn ghost" id="rfBtn" title="تحديث">↻</button>`);

  // شريط الفلاتر
  const tb = $('#tb');
  tb.innerHTML = (m.noSearch ? '' : `<input type="search" id="q" placeholder="بحث…" aria-label="بحث">`) +
    (m.filters || []).map(f => {
      const opts = f.rel ? (relMaps[f.rel.table + ':' + f.rel.col + ':list'] || []).map(x => [x.id, x.label]) : f.options;
      return `<select data-f="${f.k}" aria-label="${esc(f.label)}"><option value="">${esc(f.label)}: الكل</option>${opts.map(o => `<option value="${esc(o[0])}" ${S.filters[f.k] === String(o[0]) ? 'selected' : ''}>${esc(o[1])}</option>`).join('')}</select>`;
    }).join('') + '<span class="spacer"></span><select id="size" aria-label="عدد الصفوف"><option>20</option><option>50</option><option>100</option></select>';

  const ctx = { reload: () => load(), key, m };

  function applyFilters(qy) {
    for (const f of m.filters || []) { const v = S.filters[f.k]; if (v) qy = f.bool ? qy.eq(f.k, v === 'true') : qy.eq(f.k, v); }
    if (S.q && m.search) { const t = S.q.replace(/[%*,()\\]/g, ' ').trim(); if (t) qy = qy.or(m.search.map(c => `${c}.ilike.%${t}%`).join(',')); }
    return qy;
  }
  async function load() {
    $('#tw').classList.add('busy');
    let qy = applyFilters(A.sb.from(m.table).select('*', { count: 'exact' })).order(m.sort[0], { ascending: m.sort[1] });
    if (m.sort[0] !== 'created_at') qy = qy.order('created_at', { ascending: false });
    const { data, error, count } = await qy.range(S.page * S.size, S.page * S.size + S.size - 1);
    $('#tw').classList.remove('busy');
    if (error) { $('#tw').innerHTML = `<div class="empty err">تعذر تحميل البيانات: ${esc(A.errMsg(error))}</div>`; return; }
    S.rows = data; S.total = count || 0; S.sel.clear(); draw();
  }
  function draw() {
    $('#count').textContent = S.total + ' سجل';
    const hasAct = writable || (m.quick);
    $('#tw').innerHTML = S.rows.length ? `<table class="tbl"><thead><tr>${writable ? '<th class="chk"><input type="checkbox" id="all" aria-label="تحديد الكل"></th>' : ''}${m.cols.map(c => `<th>${esc(c.label || '')}</th>`).join('')}<th class="act">الإجراءات</th></tr></thead><tbody>
      ${S.rows.map(r => `<tr data-id="${esc(r.id)}" class="${r.status === 'unread' ? 'unread' : ''}">${writable ? `<td class="chk"><input type="checkbox" data-sel="${esc(r.id)}" aria-label="تحديد"></td>` : ''}${m.cols.map(c => `<td>${cell(c, r)}</td>`).join('')}<td class="act">${rowActs(r)}</td></tr>`).join('')}</tbody></table>`
      : `<div class="empty">لا توجد سجلات ${S.q || Object.keys(S.filters).length ? 'مطابقة للبحث' : 'بعد'}.${writable && m.canCreate !== false && !S.q ? `<br><button class="btn primary" id="emptyAdd">＋ ${esc(m.single)} جديد</button>` : ''}</div>`;
    $('#emptyAdd')?.addEventListener('click', () => openForm(key, null, ctx));
    const pages = Math.max(1, Math.ceil(S.total / S.size));
    $('#pager').innerHTML = pages > 1 ? `<button class="btn sm" id="pp" ${S.page === 0 ? 'disabled' : ''}>السابق ›</button><span>صفحة ${S.page + 1} من ${pages}</span><button class="btn sm" id="pn" ${S.page >= pages - 1 ? 'disabled' : ''}>‹ التالي</button>` : '';
    $('#pp')?.addEventListener('click', () => { S.page--; load(); }); $('#pn')?.addEventListener('click', () => { S.page++; load(); });
    drawBulk();
  }
  function rowActs(r) {
    const qs = (m.quick ? m.quick() : []).filter(q => !q.show || q.show(r));
    return `<div class="acts">${qs.map((q, i) => `<button class="ib ${q.cls || ''}" data-q="${i}" title="${esc(typeof q.label === 'function' ? q.label(r) : q.label)}">${typeof q.icon === 'function' ? q.icon(r) : q.icon}</button>`).join('')}<button class="ib" data-e title="${writable ? 'تعديل' : 'عرض'}">${writable ? '✏️' : '👁'}</button>${writable && m.canDelete !== false ? '<button class="ib bad" data-d title="حذف">🗑</button>' : ''}</div>`;
  }
  function drawBulk() {
    const b = $('#bulk'), n = S.sel.size; b.classList.toggle('hidden', !n); if (!n) return;
    b.innerHTML = `<strong>${n} محدد</strong>${m.bulkStatus ? `<select id="bulkSel"><option value="">تغيير الحالة إلى…</option>${m.bulkStatus.options.map(o => `<option value="${o[0]}">${o[1]}</option>`).join('')}</select>` : ''}<button class="btn danger sm" id="bulkDel">حذف المحدد</button><button class="btn ghost sm" id="bulkClr">إلغاء التحديد</button>`;
    $('#bulkSel')?.addEventListener('change', async e => { const v = e.target.value; if (!v) return; if (!await A.confirm({ title: 'تغيير الحالة', text: `تغيير حالة ${n} سجل؟` })) { e.target.value = ''; return; } const { error } = await A.sb.from(m.table).update({ [m.bulkStatus.field]: v }).in('id', [...S.sel]); if (error) A.toast(A.errMsg(error), 'err'); else { A.toast('تم التحديث'); load(); A.refreshBadges(); } });
    $('#bulkDel').onclick = async () => { if (!await A.confirm({ title: 'حذف نهائي', text: `سيتم حذف ${n} سجل نهائياً ولا يمكن التراجع.`, ok: 'حذف', danger: true })) return; const { error } = await A.sb.from(m.table).delete().in('id', [...S.sel]); if (error) A.toast(A.errMsg(error), 'err'); else { A.toast('تم الحذف'); A.relReset(); load(); A.refreshBadges(); } };
    $('#bulkClr').onclick = () => { S.sel.clear(); $$('[data-sel],#all').forEach(c => c.checked = false); drawBulk(); };
  }
  // أحداث
  $('#tw').addEventListener('click', async e => {
    const tr = e.target.closest('tr[data-id]'); if (!tr) return; const row = S.rows.find(r => String(r.id) === tr.dataset.id); if (!row) return;
    const qb = e.target.closest('[data-q]');
    if (qb) { e.stopPropagation(); const q = m.quick().filter(x => !x.show || x.show(row))[+qb.dataset.q]; try { await A.busy(qb, () => q.fn(row, ctx)); A.refreshBadges(); } catch (er) { A.toast(A.errMsg(er), 'err'); } return; }
    if (e.target.closest('[data-d]')) { if (!await A.confirm({ title: 'حذف السجل', text: 'سيتم حذف هذا السجل نهائياً. هل أنت متأكد؟', ok: 'حذف', danger: true })) return; const { error } = await A.sb.from(m.table).delete().eq('id', row.id); if (error) A.toast(A.errMsg(error), 'err'); else { A.toast('تم الحذف'); A.relReset(); load(); A.refreshBadges(); } return; }
    if (e.target.closest('.chk')) return;
    openForm(key, row, ctx);
  });
  $('#tw').addEventListener('change', e => {
    if (e.target.id === 'all') { $$('[data-sel]').forEach(c => { c.checked = e.target.checked; e.target.checked ? S.sel.add(c.dataset.sel) : S.sel.delete(c.dataset.sel); }); drawBulk(); }
    else if (e.target.dataset.sel) { e.target.checked ? S.sel.add(e.target.dataset.sel) : S.sel.delete(e.target.dataset.sel); drawBulk(); }
  });
  $('#q')?.addEventListener('input', A.debounce(e => { S.q = e.target.value; S.page = 0; load(); }, 350));
  $$('[data-f]', tb).forEach(s => s.addEventListener('change', () => { S.filters[s.dataset.f] = s.value; if (!s.value) delete S.filters[s.dataset.f]; S.page = 0; load(); }));
  $('#size').addEventListener('change', e => { S.size = +e.target.value; S.page = 0; load(); });
  $('#addBtn')?.addEventListener('click', () => openForm(key, null, ctx));
  $('#rfBtn').onclick = () => { A.relReset(); load(); A.refreshBadges(); };
  $('#expBtn').onclick = e => A.busy(e.currentTarget, () => exportCSV(m, applyFilters, relMaps));
  $('#impBtn')?.addEventListener('click', () => importMembers(ctx));
  if (m.multiUpload) {
    $('#multiBtn')?.addEventListener('click', () => $('#multiFile').click());
    $('#multiFile')?.addEventListener('change', async e => {
      const files = [...e.target.files]; if (!files.length) return; let ok = 0;
      for (const [i, f] of files.entries()) { A.toast(`رفع ${i + 1} من ${files.length}…`, 'info', 1500); try { const url = await A.uploadImage(f, 'gallery'); const { error } = await A.sb.from('gallery').insert({ image_url: url, published: true, sort_order: 100 }); if (error) throw error; ok++; } catch (er) { A.toast(f.name + ': ' + A.errMsg(er), 'err'); } }
      A.toast(`تم رفع ${ok} صورة`); e.target.value = ''; load();
    });
  }
  await load();
}

async function exportCSV(m, applyFilters) {
  const fields = m.form.filter(f => f.t !== 'image' || true);
  const head = ['المعرّف', ...fields.map(f => f.label), 'تاريخ الإنشاء'];
  const out = []; let from = 0;
  for (;;) {
    const { data, error } = await applyFilters(A.sb.from(m.table).select('*')).order(m.sort[0], { ascending: m.sort[1] }).range(from, from + 999);
    if (error) { A.toast(A.errMsg(error), 'err'); return; }
    data.forEach(r => out.push([r.id, ...fields.map(f => plain(m, f, r)), r.created_at || '']));
    if (data.length < 1000 || out.length >= 20000) break; from += 1000;
  }
  if (!out.length) { A.toast('لا توجد بيانات للتصدير', 'warn'); return; }
  A.downloadCSV(`almsa-${m.table}-${new Date().toISOString().slice(0, 10)}.csv`, head, out); A.toast(`تم تصدير ${out.length} سجل`);
}

/* ============ استيراد الأعضاء ============ */
const IMPORT_MAP = { 'الاسم': 'full_name', 'الاسم الكامل': 'full_name', name: 'full_name', full_name: 'full_name', 'الرقم الجامعي': 'university_id', university_id: 'university_id', 'الهاتف': 'phone', 'رقم الهاتف': 'phone', phone: 'phone', 'البريد': 'email', 'البريد الإلكتروني': 'email', email: 'email', 'الدفعة': 'batch', batch: 'batch', 'المستوى': 'level', level: 'level', 'ملاحظات': 'notes', notes: 'notes' };
function importMembers(ctx) {
  const body = document.createElement('div');
  body.innerHTML = `<p>ارفع ملف CSV (بترميز UTF-8). الصف الأول عناوين الأعمدة. الأعمدة المدعومة: <b>الاسم، الرقم الجامعي، الهاتف، البريد، الدفعة، المستوى، ملاحظات</b>.</p>
   <p><a href="#" id="tpl">⇩ تنزيل قالب جاهز</a></p><input type="file" id="f" accept=".csv,text/csv"><div id="prev" class="muted" style="margin-top:12px"></div>`;
  const m = A.modal({ title: 'استيراد الأعضاء من CSV', body, foot: '<button class="btn primary" id="go" disabled>استيراد</button><button class="btn ghost" id="cl">إغلاق</button>' });
  let rows = [];
  $('#tpl', body).onclick = e => { e.preventDefault(); A.downloadCSV('members-template.csv', ['الاسم', 'الرقم الجامعي', 'الهاتف', 'البريد', 'الدفعة', 'المستوى', 'ملاحظات'], [['اسم نموذجي', '2024001', '+249912345678', 'name@example.com', 'الخامسة طب', 'المستوى الخامس', '']]); };
  $('#cl', m.el).onclick = m.close;
  $('#f', body).onchange = async e => {
    const f = e.target.files[0]; if (!f) return; const t = await f.text(); const parsed = A.parseCSV(t);
    if (parsed.length < 2) { $('#prev', body).textContent = 'الملف فارغ أو بلا بيانات.'; return; }
    const map = parsed[0].map(h => IMPORT_MAP[h.trim().toLowerCase()] || IMPORT_MAP[h.trim()]);
    if (!map.includes('full_name')) { $('#prev', body).innerHTML = '<span class="err">لم يتم العثور على عمود "الاسم".</span>'; return; }
    rows = parsed.slice(1).map(r => { const o = {}; map.forEach((k, i) => { if (k && String(r[i] ?? '').trim()) o[k] = String(r[i]).trim(); }); return o; }).filter(o => o.full_name);
    $('#prev', body).innerHTML = `✔ جاهز لاستيراد <b>${rows.length}</b> عضو. معاينة: ${rows.slice(0, 3).map(r => esc(r.full_name)).join('، ')}…`; $('#go', m.el).disabled = !rows.length;
  };
  $('#go', m.el).onclick = e => A.busy(e.currentTarget, async () => {
    let done = 0; for (let i = 0; i < rows.length; i += 200) { const { error } = await A.sb.from('members').insert(rows.slice(i, i + 200).map(r => ({ ...r, status: 'active' }))); if (error) { A.toast(A.errMsg(error), 'err'); break; } done += Math.min(200, rows.length - i); }
    A.toast(`تم استيراد ${done} عضو`); A.relReset(); m.close(); ctx.reload();
  });
}

/* ============ نموذج الإضافة/التعديل ============ */
async function openForm(key, row, ctx) {
  const m = A.M[key], isNew = !row;
  const writable = m.perm === 'any' ? (A.can('content') || A.can('requests')) : A.can(m.perm);
  await loadRels(m.form);
  const form = document.createElement('form'); form.className = 'fgrid'; form.noValidate = true;
  const getters = [];
  const val = f => isNew ? (m.defaults?.[f.k] ?? null) : row[f.k];
  m.form.forEach(f => {
    const w = document.createElement('div'); w.className = 'fld' + (f.full || f.t === 'textarea' || f.t === 'image' ? ' full' : ''); const id = 'f_' + f.k, v = val(f);
    let inner = '';
    if (f.ro || !writable) {
      let disp = f.t === 'rel' ? relLabel(f, v) : f.t === 'datetime' ? A.fmtDT(v) : f.t === 'date' ? A.fmtDate(v) : f.t === 'bool' ? (v ? 'نعم' : 'لا') : f.t === 'select' ? ((f.options.find(o => o[0] === v) || [, v])[1] ?? '—') : (v ?? '—');
      if (f.t === 'image' && v) disp = `<img class="prev" src="${esc(A.assetUrl(v))}" alt="">`; else disp = esc(disp || '—');
      w.innerHTML = `<label>${esc(f.label)}</label><div class="ro${f.t === 'textarea' ? ' pre' : ''}"${f.ltr || f.t === 'tel' || f.t === 'email' ? ' dir="ltr"' : ''}>${disp}</div>`; form.appendChild(w); return;
    }
    const lab = `<label for="${id}">${esc(f.label)}${f.req ? ' <span class="req">*</span>' : ''}</label>`, hint = f.hint ? `<small class="hint">${esc(f.hint)}</small>` : '';
    const attrs = `id="${id}" name="${f.k}"${f.max ? ` maxlength="${f.max}"` : ''}${f.ltr || f.t === 'tel' || f.t === 'email' || f.t === 'url' ? ' dir="ltr"' : ''}`;
    if (f.t === 'bool') {
      w.className = 'fld switch'; w.innerHTML = `<label class="sw"><input type="checkbox" id="${id}" ${v ? 'checked' : ''}><span class="track"></span><span>${esc(f.label)}</span></label>`;
      getters.push(() => [f.k, $('#' + id, w).checked]);
    } else if (f.t === 'textarea') {
      w.innerHTML = lab + `<textarea ${attrs} rows="${f.rows || 4}">${esc(v ?? '')}</textarea>` + hint; getters.push(() => [f.k, $('#' + id, w).value.trim() || null]);
    } else if (f.t === 'select') {
      w.innerHTML = lab + `<select ${attrs}>${f.options.map(o => `<option value="${esc(o[0])}" ${String(v) === String(o[0]) ? 'selected' : ''}>${esc(o[1])}</option>`).join('')}</select>`; getters.push(() => [f.k, $('#' + id, w).value]);
    } else if (f.t === 'rel') {
      const list = relMaps[f.table + ':' + f.col + ':list'] || [];
      w.innerHTML = lab + `<select ${attrs}>${f.req ? '' : '<option value="">— بدون —</option>'}${list.map(o => `<option value="${esc(o.id)}" ${v === o.id ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select>`; getters.push(() => [f.k, $('#' + id, w).value || null]);
    } else if (f.t === 'image') {
      w.innerHTML = `${lab}<div class="imgfld"><div class="prevbox">${v ? `<img src="${esc(A.assetUrl(v))}" alt="">` : '<span>لا توجد صورة</span>'}</div><div class="imgctl"><input type="url" ${attrs} dir="ltr" placeholder="رابط الصورة أو ارفع ملفاً" value="${esc(v ?? '')}"><div class="row"><label class="btn sm">⬆ رفع صورة<input type="file" accept="image/*" hidden></label><button type="button" class="btn sm ghost" data-clear>إزالة</button><span class="up-s muted"></span></div></div></div>`;
      const inp = $('input[type=url]', w), box = $('.prevbox', w), st = $('.up-s', w);
      const setPrev = u => { box.innerHTML = u ? `<img src="${esc(A.assetUrl(u))}" alt="">` : '<span>لا توجد صورة</span>'; };
      inp.addEventListener('input', () => setPrev(inp.value.trim()));
      $('[data-clear]', w).onclick = () => { inp.value = ''; setPrev(''); };
      $('input[type=file]', w).addEventListener('change', async e => { const file = e.target.files[0]; if (!file) return; st.textContent = 'جارٍ الرفع…'; try { const u = await A.uploadImage(file, f.folder || 'misc'); inp.value = u; setPrev(u); st.textContent = '✔ تم الرفع'; } catch (er) { st.textContent = ''; A.toast(A.errMsg(er), 'err'); } e.target.value = ''; });
      getters.push(() => [f.k, inp.value.trim() || null]);
    } else {
      const type = f.t === 'datetime' ? 'datetime-local' : f.t === 'number' ? 'number' : f.t === 'date' ? 'date' : f.t === 'email' ? 'email' : f.t === 'url' ? 'url' : f.t === 'tel' ? 'tel' : 'text';
      const shown = f.t === 'datetime' ? A.toLocalInput(v) : (v ?? '');
      w.innerHTML = lab + `<input type="${type}" ${attrs}${f.min != null ? ` min="${f.min}"` : ''} value="${esc(shown)}"${f.list ? ` list="dl_${f.k}"` : ''}>` + (f.list ? `<datalist id="dl_${f.k}">${f.list.map(x => `<option value="${esc(x)}">`).join('')}</datalist>` : '') + hint;
      getters.push(() => { let x = $('#' + id, w).value.trim(); if (f.t === 'datetime') x = A.fromLocalInput(x); else if (f.t === 'number') x = x === '' ? (m.defaults?.[f.k] ?? null) : Number(x); else if (x === '') x = null; return [f.k, x]; });
    }
    form.appendChild(w);
  });

  // مساعد التواصل (رد سريع)
  const body = document.createElement('div'); body.appendChild(form);
  if (!isNew && m.contactRow) {
    const ph = String(row.phone || '').replace(/[^\d+]/g, '').replace(/^\+/, ''), em = row.email;
    const links = [ph && `<a class="btn sm" target="_blank" rel="noopener" href="https://wa.me/${ph}">💬 واتساب</a>`, ph && `<a class="btn sm" href="tel:+${ph}">📞 اتصال</a>`, em && `<a class="btn sm" href="mailto:${esc(em)}">✉ بريد</a>`].filter(Boolean);
    if (links.length) body.insertAdjacentHTML('afterbegin', `<div class="contactbar">${links.join('')}</div>`);
  }
  const foot = document.createElement('div'); foot.className = 'fgrp';
  foot.innerHTML = writable ? '<button type="button" class="btn primary" data-save>حفظ</button><button type="button" class="btn ghost" data-cancel>إلغاء</button>' : '<button type="button" class="btn ghost" data-cancel>إغلاق</button>';
  const dlg = A.modal({ title: (isNew ? 'إضافة ' : (writable ? 'تعديل ' : 'عرض ')) + m.single, body, foot, wide: m.form.length > 7 });
  $('[data-cancel]', foot).onclick = dlg.close;
  if (!isNew && m.openMarksRead && row.status === 'unread' && writable) { A.sb.from(m.table).update({ status: 'read' }).eq('id', row.id).then(() => { ctx.reload(); A.refreshBadges(); }); }

  const save = async () => {
    const o = {}; getters.forEach(g => { const [k, v] = g(); o[k] = v; });
    for (const f of m.form) {
      if (f.ro) continue; const v = o[f.k];
      if (f.req && (v == null || v === '')) { A.toast(`الحقل «${f.label}» مطلوب`, 'warn'); $('#f_' + f.k, form)?.focus(); return; }
      if (f.t === 'email' && v && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) { A.toast('البريد الإلكتروني غير صالح', 'warn'); return; }
      if (f.t === 'url' && v && !/^https?:\/\//i.test(v)) { A.toast('الرابط يجب أن يبدأ بـ https://', 'warn'); return; }
    }
    if (key === 'news' && !o.slug && o.title) o.slug = A.slugify(o.title);
    if (key === 'events' && o.starts_at && o.ends_at && o.ends_at < o.starts_at) { A.toast('تاريخ النهاية قبل البداية', 'warn'); return; }
    const q = isNew ? A.sb.from(m.table).insert(o) : A.sb.from(m.table).update(o).eq('id', row.id);
    const { error } = await q; if (error) { A.toast(A.errMsg(error), 'err'); return; }
    A.toast(isNew ? 'تمت الإضافة بنجاح' : 'تم حفظ التعديلات'); A.relReset(); dlg.close(); ctx.reload(); A.refreshBadges();
  };
  $('[data-save]', foot)?.addEventListener('click', e => A.busy(e.currentTarget, save));
  form.addEventListener('submit', e => { e.preventDefault(); save(); });
}

/* ============ لوحة المعلومات ============ */
async function dashboard() {
  const R = root(); R.innerHTML = '<div class="page-head"><div><h1>📊 لوحة التحكم</h1><p class="muted">نظرة عامة على نشاط الرابطة</p></div></div><div class="skeleton-rows"></div>';
  const { data: d, error } = await A.sb.rpc('admin_dashboard');
  if (error) { R.innerHTML += `<div class="card empty err">تعذر تحميل الإحصاءات: ${esc(A.errMsg(error))}<br><small>تأكد من تشغيل ملف schema.sql كاملاً في Supabase.</small></div>`; return; }
  const kp = [
    ['members', 'الأعضاء النشطون', d.members_active, '👥', ''], ['membership_requests', 'طلبات عضوية معلّقة', d.pending_membership, '📝', d.pending_membership ? 'warn' : ''],
    ['volunteer_requests', 'طلبات تطوع معلّقة', d.pending_volunteers, '🙋', d.pending_volunteers ? 'warn' : ''], ['contact_messages', 'رسائل غير مقروءة', d.unread_messages, '✉️', d.unread_messages ? 'warn' : ''],
    ['suggestions', 'مقترحات معلّقة', d.pending_suggestions, '💡', d.pending_suggestions ? 'warn' : ''], ['events', 'فعاليات قادمة', d.events_upcoming, '📅', ''],
    ['news', 'أخبار منشورة', d.news_published, '📰', ''], ['event_registrations', 'تسجيلات الفعاليات', d.registrations_total, '🎟', '']
  ].filter(k => A.can(A.M[k[0]].perm));
  const series = d.series || [], keys = [['membership', 'عضوية', '#f04f83'], ['volunteers', 'تطوع', '#8b67ff'], ['messages', 'رسائل', '#42d7ee'], ['registrations', 'تسجيلات', '#f6a93b']];
  const max = Math.max(1, ...series.map(s => keys.reduce((a, [k]) => a + s[k], 0)));
  const W = 700, H = 220, bw = W / series.length;
  const bars = series.map((s, i) => { let y = H - 28; const x = i * bw + bw * .18, w = bw * .64; const tip = `${s.d}: ` + keys.map(([k, l]) => `${l} ${s[k]}`).join('، '); const segs = keys.map(([k, , c]) => { const h = s[k] / max * (H - 50); y -= h; return h > 0 ? `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${c}"/>` : ''; }).join(''); return `<g><title>${esc(tip)}</title>${segs}<text x="${x + w / 2}" y="${H - 10}" text-anchor="middle" font-size="10" fill="currentColor" opacity=".6">${s.d.slice(8)}</text></g>`; }).join('');
  const total14 = series.reduce((a, s) => a + keys.reduce((b, [k]) => b + s[k], 0), 0);
  const maxO = Math.max(1, ...(d.by_office || []).map(o => o.n));
  R.innerHTML = `<div class="page-head"><div><h1>📊 لوحة التحكم</h1><p class="muted">مرحباً ${esc(A.state.profile.full_name)} — ${esc(A.ROLE_LABEL[A.state.role])}</p></div><div class="head-actions">${A.can('content') ? '<a class="btn primary" href="#/news?new=1">＋ خبر</a><a class="btn" href="#/events?new=1">＋ فعالية</a><a class="btn" href="#/announcements?new=1">＋ إعلان</a>' : ''}</div></div>
   <div class="kpis">${kp.map(([k, l, v, i, c]) => `<a class="kpi ${c}" href="#/${k}"><span class="ki">${i}</span><div><strong>${v}</strong><span>${l}</span></div></a>`).join('')}</div>
   <div class="grid2">
    <div class="card"><h3>النشاط خلال 14 يوماً <small class="muted">(${total14} عملية)</small></h3>
      ${total14 ? `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="رسم بياني للنشاط">${[0, .5, 1].map(t => `<line x1="0" x2="${W}" y1="${H - 28 - t * (H - 50)}" y2="${H - 28 - t * (H - 50)}" stroke="currentColor" opacity=".08"/>`).join('')}${bars}</svg><div class="legend">${keys.map(([, l, c]) => `<span><i style="background:${c}"></i>${l}</span>`).join('')}</div>` : '<div class="empty">لا توجد أنشطة خلال آخر 14 يوماً.</div>'}</div>
    <div class="card"><h3>الأعضاء حسب الأمانة</h3>${(d.by_office || []).some(o => o.n) ? (d.by_office || []).map(o => `<div class="hbar"><span>${esc(o.name)}</span><div><i style="width:${o.n / maxO * 100}%"></i></div><b>${o.n}</b></div>`).join('') : '<div class="empty">لم يتم إسناد أعضاء إلى الأمانات بعد.</div>'}</div>
   </div>
   <div class="grid2">
    <div class="card"><h3>يحتاج انتباهك</h3><div id="todo"></div></div>
    <div class="card"><h3>آخر العمليات</h3><div id="recent"><div class="skeleton-rows"></div></div></div>
   </div>`;
  const todo = [[d.pending_membership, 'طلب عضوية بانتظار المراجعة', 'membership_requests'], [d.pending_volunteers, 'طلب تطوع بانتظار المراجعة', 'volunteer_requests'], [d.unread_messages, 'رسالة تواصل غير مقروءة', 'contact_messages'], [d.pending_suggestions, 'مقترح بانتظار المراجعة', 'suggestions'], [d.news_draft, 'خبر في المسودات', 'news']].filter(t => t[0] > 0 && A.can(A.M[t[2]].perm));
  $('#todo').innerHTML = todo.length ? todo.map(([n, t, k]) => `<a class="todo" href="#/${k}"><b>${n}</b><span>${t}</span><i>‹</i></a>`).join('') : '<div class="empty ok">✔ كل شيء مُعالَج. لا توجد مهام معلّقة.</div>';
  if (A.can('leadership')) {
    const r = await A.sb.from('audit_log').select('at,actor_email,table_name,action,new_data,old_data').order('at', { ascending: false }).limit(8);
    $('#recent').innerHTML = r.error || !r.data.length ? '<div class="empty">لا توجد عمليات مسجلة بعد.</div>' : r.data.map(a => `<div class="log"><span class="badge ${a.action === 'DELETE' ? 'bad' : a.action === 'INSERT' ? 'ok' : 'info'}">${ACT[a.action] || a.action}</span><div><b>${esc(TBL[a.table_name] || a.table_name)}</b> <span class="muted">${esc(shortName(a))}</span><div class="sub">${esc(a.actor_email || '—')} • ${A.fmtDT(a.at)}</div></div></div>`).join('');
  } else $('#recent').closest('.card').classList.add('hidden');
}
const ACT = { INSERT: 'إضافة', UPDATE: 'تعديل', DELETE: 'حذف' };
const TBL = { news: 'الأخبار', events: 'الفعاليات', announcements: 'الإعلانات', gallery: 'المعرض', achievements: 'الإنجازات', leaders: 'القيادة', offices: 'الأمانات', office_members: 'أعضاء الأمانات', members: 'الأعضاء', membership_requests: 'طلبات العضوية', volunteer_requests: 'طلبات التطوع', suggestions: 'المقترحات', contact_messages: 'الرسائل', site_settings: 'الإعدادات', profiles: 'الحسابات' };
const shortName = a => { const d = a.new_data || a.old_data || {}; return d.title || d.full_name || d.name || d.key || ''; };

/* ============ إعدادات الموقع ============ */
const SETTINGS = [
  { id: 'general', title: 'معلومات الموقع', icon: '🌐', keys: { site_title: { label: 'عنوان الموقع (تبويب المتصفح)', str: 1 }, site_description: { label: 'وصف الموقع لمحركات البحث', str: 1, area: 1 } } },
  { id: 'hero', title: 'الواجهة الرئيسية', icon: '🏠', key: 'hero', obj: [['eyebrow', 'العبارة العلوية'], ['title', 'العنوان'], ['title_accent', 'العنوان الملوّن'], ['description', 'الوصف', 'area'], ['cta_primary', 'نص الزر الأول'], ['cta_secondary', 'نص الزر الثاني']] },
  { id: 'about', title: 'عن الرابطة (الرؤية والرسالة والأهداف)', icon: '🎯', key: 'about', obj: [['vision', 'الرؤية', 'area'], ['mission', 'الرسالة', 'area'], ['values', 'القيم', 'area']], list: { field: 'goals', label: 'الأهداف', item: [['icon', 'رمز'], ['title', 'العنوان'], ['text', 'الوصف']] } },
  { id: 'stats', title: 'شريط الأرقام (الصفحة الرئيسية)', icon: '🔢', key: 'home_stats', isList: true, hint: 'اختر «المصدر» لتُحسب القيمة تلقائياً من قاعدة البيانات، أو «يدوي» لكتابتها بنفسك. تحقّق من دقة الأرقام اليدوية.', item: [['value', 'القيمة', 'number'], ['suffix', 'لاحقة (مثل +)'], ['label', 'النص'], ['source', 'المصدر', ['manual|يدوي', 'members|الأعضاء النشطون', 'events|الفعاليات', 'offices|الأمانات', 'leaders|القيادة', 'news|الأخبار', 'achievements|الإنجازات', 'photos|الصور']]] },
  { id: 'contact', title: 'معلومات التواصل', icon: '☎', key: 'contact_info', obj: [['email', 'البريد الإلكتروني'], ['phone', 'الهاتف'], ['whatsapp', 'واتساب (بالرمز الدولي بدون +)'], ['address', 'العنوان'], ['hours', 'أوقات العمل']] },
  { id: 'social', title: 'حسابات التواصل الاجتماعي', icon: '🔗', key: 'social_links', obj: [['facebook', 'فيسبوك (رابط)'], ['instagram', 'إنستغرام (رابط)'], ['telegram', 'تيليغرام (رابط)'], ['whatsapp', 'مجموعة/قناة واتساب (رابط)'], ['youtube', 'يوتيوب (رابط)'], ['x', 'X (رابط)'], ['tiktok', 'تيك توك (رابط)']] },
  { id: 'forms', title: 'النماذج في الموقع', icon: '📋', key: 'forms', obj: [['membership_open', 'فتح باب العضوية', 'bool'], ['volunteer_open', 'فتح باب التطوع', 'bool'], ['suggestions_open', 'استقبال المقترحات', 'bool'], ['membership_notice', 'ملاحظة أعلى نموذج العضوية', 'area']] }
];
async function settingsView() {
  const R = root(); R.innerHTML = '<div class="page-head"><div><h1>⚙️ إعدادات الموقع</h1><p class="muted">كل ما هنا يظهر مباشرة في الموقع العام بعد الحفظ</p></div></div><div class="skeleton-rows"></div>';
  const { data, error } = await A.sb.from('site_settings').select('key,value');
  if (error) { R.innerHTML += `<div class="card empty err">${esc(A.errMsg(error))}</div>`; return; }
  const V = Object.fromEntries(data.map(x => [x.key, x.value]));
  const canEdit = A.can('leadership');
  const fieldHTML = (id, label, v, kind, opts) => kind === 'bool'
    ? `<label class="sw"><input type="checkbox" data-k="${id}" ${v !== false ? 'checked' : ''} ${canEdit ? '' : 'disabled'}><span class="track"></span><span>${esc(label)}</span></label>`
    : kind === 'select' ? `<div class="fld"><label>${esc(label)}</label><select data-k="${id}">${opts.map(o => { const [a, b] = o.split('|'); return `<option value="${a}" ${v === a ? 'selected' : ''}>${b}</option>`; }).join('')}</select></div>`
    : kind === 'area' ? `<div class="fld full"><label>${esc(label)}</label><textarea data-k="${id}" rows="3">${esc(v ?? '')}</textarea></div>`
    : `<div class="fld"><label>${esc(label)}</label><input data-k="${id}" type="${kind === 'number' ? 'number' : 'text'}" value="${esc(v ?? '')}"></div>`;
  const repeater = (arr, item, name) => `<div class="rep" data-rep="${name}">${(arr || []).map((it, i) => repRow(it, item, i)).join('')}</div><button type="button" class="btn sm" data-add="${name}">＋ إضافة</button>`;
  const repRow = (it, item) => `<div class="reprow">${item.map(([k, l, t]) => `<div class="fld"><label>${esc(l)}</label>${Array.isArray(t) ? `<select data-rk="${k}">${t.map(o => { const [a, b] = o.split('|'); return `<option value="${a}" ${(it[k] || 'manual') === a ? 'selected' : ''}>${b}</option>`; }).join('')}</select>` : `<input data-rk="${k}" type="${t === 'number' ? 'number' : 'text'}" value="${esc(it[k] ?? '')}">`}</div>`).join('')}<div class="rctl"><button type="button" class="ib" data-up title="أعلى">↑</button><button type="button" class="ib" data-dn title="أسفل">↓</button><button type="button" class="ib bad" data-rm title="حذف">✕</button></div></div>`;
  R.innerHTML = `<div class="page-head"><div><h1>⚙️ إعدادات الموقع</h1><p class="muted">كل ما هنا يظهر مباشرة في الموقع العام بعد الحفظ${canEdit ? '' : ' — (عرض فقط لصلاحيتك)'}</p></div></div>
   <div class="setgrid">${SETTINGS.map(s => {
    let inner = '';
    if (s.keys) inner = Object.entries(s.keys).map(([k, d]) => fieldHTML('k:' + k, d.label, V[k], d.area ? 'area' : 'text')).join('');
    else if (s.isList) inner = (s.hint ? `<p class="muted full">${esc(s.hint)}</p>` : '') + repeater(V[s.key] || [], s.item, s.id);
    else { inner = s.obj.map(([k, l, t]) => fieldHTML('o:' + k, l, (V[s.key] || {})[k], t)).join(''); if (s.list) inner += `<div class="full"><h4>${esc(s.list.label)}</h4>${repeater((V[s.key] || {})[s.list.field] || [], s.list.item, s.id + '_l')}</div>`; }
    return `<section class="card setcard" data-s="${s.id}"><h3>${s.icon} ${esc(s.title)}</h3><div class="fgrid">${inner}</div>${canEdit ? '<div class="fgrp"><button class="btn primary" data-save>حفظ</button></div>' : ''}</section>`;
  }).join('')}</div>`;
  if (!canEdit) $$('.setcard input,.setcard textarea,.setcard select').forEach(e => e.disabled = true);
  R.addEventListener('click', e => {
    const card = e.target.closest('.setcard'); if (!card) return; const s = SETTINGS.find(x => x.id === card.dataset.s);
    const add = e.target.closest('[data-add]'); if (add) { const item = s.isList ? s.item : s.list.item; const rep = $(`[data-rep="${add.dataset.add}"]`, card); rep.insertAdjacentHTML('beforeend', repRow({}, item)); return; }
    const row = e.target.closest('.reprow'); if (!row) return;
    if (e.target.closest('[data-rm]')) row.remove(); else if (e.target.closest('[data-up]') && row.previousElementSibling) row.parentNode.insertBefore(row, row.previousElementSibling); else if (e.target.closest('[data-dn]') && row.nextElementSibling) row.parentNode.insertBefore(row.nextElementSibling, row);
  });
  $$('.setcard [data-save]').forEach(b => b.addEventListener('click', () => A.busy(b, async () => {
    const card = b.closest('.setcard'), s = SETTINGS.find(x => x.id === card.dataset.s), rows = [];
    const readRep = rep => $$('.reprow', rep).map(r => Object.fromEntries($$('[data-rk]', r).map(i => [i.dataset.rk, i.type === 'number' ? (i.value === '' ? 0 : Number(i.value)) : i.value.trim()])));
    const rd = el => el.type === 'checkbox' ? el.checked : el.type === 'number' ? Number(el.value || 0) : el.value.trim();
    if (s.keys) $$('[data-k^="k:"]', card).forEach(i => rows.push({ key: i.dataset.k.slice(2), value: rd(i) }));
    else if (s.isList) rows.push({ key: s.key, value: readRep($('[data-rep]', card)) });
    else { const o = {}; $$('[data-k^="o:"]', card).forEach(i => { o[i.dataset.k.slice(2)] = rd(i); }); if (s.list) o[s.list.field] = readRep($(`[data-rep="${s.id}_l"]`, card)); rows.push({ key: s.key, value: o }); }
    const { error } = await A.sb.from('site_settings').upsert(rows, { onConflict: 'key' });
    if (error) A.toast(A.errMsg(error), 'err'); else A.toast('تم حفظ الإعدادات ✔');
  })));
}

/* ============ الحسابات (مدير أعلى) ============ */
async function accountsView() {
  const R = root(); R.innerHTML = '<div class="page-head"><div><h1>🔐 حسابات فريق الإدارة</h1><p class="muted">من يستطيع الدخول إلى هذه اللوحة وبأي صلاحية</p></div><div class="head-actions"><button class="btn primary" id="newAcc">＋ حساب جديد</button></div></div><div class="card"><div class="tablewrap" id="tw"><div class="skeleton-rows"></div></div></div>' +
    `<div class="card"><h3>مصفوفة الصلاحيات</h3><div class="tablewrap"><table class="tbl small"><thead><tr><th>الدور</th><th>المحتوى</th><th>الطلبات والأعضاء</th><th>القيادة والأمانات والإعدادات</th><th>الحسابات</th></tr></thead><tbody>
    <tr><td>مدير أعلى</td><td>✔</td><td>✔</td><td>✔</td><td>✔</td></tr><tr><td>الرئيس / الأمين العام</td><td>✔</td><td>✔</td><td>✔</td><td>—</td></tr><tr><td>أمين الإعلام</td><td>✔</td><td>عرض التسجيلات</td><td>—</td><td>—</td></tr><tr><td>أمين العضوية / الأمانة</td><td>—</td><td>✔</td><td>—</td><td>—</td></tr></tbody></table></div></div>`;
  async function load() {
    const { data, error } = await A.sb.from('profiles').select('*').order('created_at');
    if (error) { $('#tw').innerHTML = `<div class="empty err">${esc(A.errMsg(error))}</div>`; return; }
    $('#tw').innerHTML = `<table class="tbl"><thead><tr><th>الاسم</th><th>البريد</th><th>الدور</th><th>الحالة</th><th>أُنشئ</th><th class="act">إجراءات</th></tr></thead><tbody>${data.map(p => `<tr data-id="${p.id}"><td><strong>${esc(p.full_name)}</strong>${p.id === A.state.user.id ? ' <span class="badge info">أنت</span>' : ''}</td><td dir="ltr">${esc(p.email || '')}</td>
      <td><select data-role ${p.id === A.state.user.id ? 'disabled' : ''}>${Object.entries(A.ROLE_LABEL).map(([k, l]) => `<option value="${k}" ${p.role === k ? 'selected' : ''}>${l}</option>`).join('')}</select></td>
      <td><select data-st ${p.id === A.state.user.id ? 'disabled' : ''}><option value="active" ${p.member_status === 'active' ? 'selected' : ''}>نشط</option><option value="inactive" ${p.member_status === 'inactive' ? 'selected' : ''}>غير نشط</option><option value="suspended" ${p.member_status === 'suspended' ? 'selected' : ''}>موقوف</option></select></td>
      <td>${A.fmtDate(p.created_at)}</td><td class="act"><div class="acts"><button class="ib" data-pw title="تعيين كلمة مرور جديدة">🔑</button>${p.id === A.state.user.id ? '' : '<button class="ib bad" data-del title="حذف الحساب">🗑</button>'}</div></td></tr>`).join('')}</tbody></table>`;
  }
  const call = async body => { const { data, error } = await A.sb.functions.invoke('admin-users', { body }); if (error) { let msg = error; try { const j = await error.context?.json?.(); if (j?.error) msg = new Error(j.error); } catch {} throw msg; } if (data?.error) throw new Error(data.error); return data; };
  R.addEventListener('change', async e => {
    const tr = e.target.closest('tr[data-id]'); if (!tr) return; const id = tr.dataset.id; const patch = e.target.matches('[data-role]') ? { role: e.target.value } : e.target.matches('[data-st]') ? { member_status: e.target.value } : null; if (!patch) return;
    const { error } = await A.sb.from('profiles').update(patch).eq('id', id); if (error) A.toast(A.errMsg(error), 'err'); else A.toast('تم تحديث الحساب'); load();
  });
  R.addEventListener('click', async e => {
    const tr = e.target.closest('tr[data-id]'); if (!tr) return; const id = tr.dataset.id;
    if (e.target.closest('[data-pw]')) {
      const body = document.createElement('div'); body.innerHTML = '<div class="fld"><label>كلمة المرور الجديدة (8 أحرف على الأقل)</label><input type="text" id="np" dir="ltr" autocomplete="off"></div>';
      const m = A.modal({ title: 'تعيين كلمة مرور', body, foot: '<button class="btn primary" id="ok">حفظ</button><button class="btn ghost" id="no">إلغاء</button>' }); $('#no', m.el).onclick = m.close;
      $('#ok', m.el).onclick = ev => A.busy(ev.currentTarget, async () => { try { await call({ action: 'set_password', user_id: id, password: $('#np', body).value }); A.toast('تم تغيير كلمة المرور'); m.close(); } catch (er) { A.toast(A.errMsg(er), 'err'); } });
    }
    if (e.target.closest('[data-del]')) { if (!await A.confirm({ title: 'حذف الحساب', text: 'سيتم حذف الحساب نهائياً ولن يستطيع صاحبه الدخول.', ok: 'حذف', danger: true })) return; try { await call({ action: 'delete', user_id: id }); A.toast('تم حذف الحساب'); load(); } catch (er) { A.toast(A.errMsg(er), 'err'); } }
  });
  $('#newAcc').onclick = () => {
    const body = document.createElement('form'); body.className = 'fgrid'; body.noValidate = true;
    body.innerHTML = `<div class="fld full"><label>الاسم الكامل *</label><input name="full_name"></div><div class="fld"><label>البريد الإلكتروني *</label><input name="email" type="email" dir="ltr"></div><div class="fld"><label>كلمة المرور *</label><input name="password" type="text" dir="ltr" autocomplete="off" placeholder="8 أحرف على الأقل"></div>
     <div class="fld"><label>الدور</label><select name="role">${Object.entries(A.ROLE_LABEL).filter(([k]) => k !== 'member').map(([k, l]) => `<option value="${k}" ${k === 'office_secretary' ? 'selected' : ''}>${l}</option>`).join('')}</select></div><div class="fld"><label>الهاتف</label><input name="phone" dir="ltr"></div>`;
    const m = A.modal({ title: 'حساب إدارة جديد', body, foot: '<button class="btn primary" id="ok">إنشاء الحساب</button><button class="btn ghost" id="no">إلغاء</button>' }); $('#no', m.el).onclick = m.close;
    $('#ok', m.el).onclick = ev => A.busy(ev.currentTarget, async () => { const o = Object.fromEntries(new FormData(body)); try { await call({ action: 'create', ...o }); A.toast('تم إنشاء الحساب. أبلغ صاحبه ببيانات الدخول.'); m.close(); load(); } catch (er) { A.toast(A.errMsg(er), 'err', 6000); } });
  };
  await load();
}

/* ============ سجل التدقيق ============ */
async function auditView() {
  const R = root(); const S = { page: 0, size: 30, table: '', action: '' };
  R.innerHTML = `<div class="page-head"><div><h1>🧾 سجل العمليات</h1><p class="muted">كل إضافة وتعديل وحذف يقوم بها فريق الإدارة (غير قابل للتعديل)</p></div></div><div class="card"><div class="toolbar"><select id="ft"><option value="">كل الأقسام</option>${Object.entries(TBL).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select><select id="fa"><option value="">كل الإجراءات</option><option value="INSERT">إضافة</option><option value="UPDATE">تعديل</option><option value="DELETE">حذف</option></select></div><div class="tablewrap" id="tw"></div><div class="pager" id="pager"></div></div>`;
  let rows = [];
  async function load() {
    let q = A.sb.from('audit_log').select('*', { count: 'exact' }).order('at', { ascending: false }); if (S.table) q = q.eq('table_name', S.table); if (S.action) q = q.eq('action', S.action);
    const { data, error, count } = await q.range(S.page * S.size, S.page * S.size + S.size - 1);
    if (error) { $('#tw').innerHTML = `<div class="empty err">${esc(A.errMsg(error))}</div>`; return; }
    rows = data; $('#tw').innerHTML = data.length ? `<table class="tbl"><thead><tr><th>الوقت</th><th>المستخدم</th><th>الإجراء</th><th>القسم</th><th>السجل</th><th></th></tr></thead><tbody>${data.map((a, i) => `<tr><td>${A.fmtDT(a.at)}</td><td dir="ltr">${esc(a.actor_email || '—')}</td><td><span class="badge ${a.action === 'DELETE' ? 'bad' : a.action === 'INSERT' ? 'ok' : 'info'}">${ACT[a.action]}</span></td><td>${esc(TBL[a.table_name] || a.table_name)}</td><td>${esc(shortName(a)) || '<span class="muted">—</span>'}</td><td><button class="ib" data-i="${i}" title="التفاصيل">🔍</button></td></tr>`).join('')}</tbody></table>` : '<div class="empty">لا توجد عمليات.</div>';
    const pages = Math.max(1, Math.ceil((count || 0) / S.size)); $('#pager').innerHTML = pages > 1 ? `<button class="btn sm" id="pp" ${S.page === 0 ? 'disabled' : ''}>السابق ›</button><span>صفحة ${S.page + 1} من ${pages}</span><button class="btn sm" id="pn" ${S.page >= pages - 1 ? 'disabled' : ''}>‹ التالي</button>` : '';
    $('#pp')?.addEventListener('click', () => { S.page--; load(); }); $('#pn')?.addEventListener('click', () => { S.page++; load(); });
  }
  R.addEventListener('click', e => {
    const b = e.target.closest('[data-i]'); if (!b) return; const a = rows[+b.dataset.i], o = a.old_data || {}, n = a.new_data || {};
    const keys = [...new Set([...Object.keys(o), ...Object.keys(n)])].filter(k => a.action !== 'UPDATE' || JSON.stringify(o[k]) !== JSON.stringify(n[k]));
    const f = v => v == null ? '—' : typeof v === 'object' ? JSON.stringify(v) : String(v);
    A.modal({ title: `${ACT[a.action]} — ${TBL[a.table_name] || a.table_name}`, wide: true, body: `<table class="tbl small"><thead><tr><th>الحقل</th><th>قبل</th><th>بعد</th></tr></thead><tbody>${keys.map(k => `<tr><td dir="ltr">${esc(k)}</td><td class="diff-old">${esc(f(o[k]).slice(0, 400))}</td><td class="diff-new">${esc(f(n[k]).slice(0, 400))}</td></tr>`).join('')}</tbody></table>` });
  });
  $('#ft').onchange = e => { S.table = e.target.value; S.page = 0; load(); }; $('#fa').onchange = e => { S.action = e.target.value; S.page = 0; load(); };
  await load();
}

/* ============ حسابي ============ */
function profileView() {
  const p = A.state.profile, R = root();
  R.innerHTML = `<div class="page-head"><div><h1>👤 حسابي</h1></div></div><div class="grid2"><div class="card"><h3>معلوماتي</h3><dl class="dl"><dt>الاسم</dt><dd>${esc(p.full_name)}</dd><dt>البريد</dt><dd dir="ltr">${esc(A.state.user.email)}</dd><dt>الدور</dt><dd>${esc(A.ROLE_LABEL[A.state.role])}</dd></dl></div>
   <form class="card fgrid" id="pw" novalidate><h3 class="full">تغيير كلمة المرور</h3><div class="fld full"><label>كلمة المرور الجديدة</label><input type="password" name="a" autocomplete="new-password" minlength="8"></div><div class="fld full"><label>تأكيد كلمة المرور</label><input type="password" name="b" autocomplete="new-password"></div><div class="fgrp full"><button class="btn primary" type="submit">تحديث كلمة المرور</button></div></form></div>`;
  $('#pw').onsubmit = async e => { e.preventDefault(); const f = new FormData(e.target), a = f.get('a'), b = f.get('b'); if (String(a).length < 8) return A.toast('كلمة المرور 8 أحرف على الأقل', 'warn'); if (a !== b) return A.toast('كلمتا المرور غير متطابقتين', 'warn'); const { error } = await A.sb.auth.updateUser({ password: a }); if (error) A.toast(A.errMsg(error), 'err'); else { A.toast('تم تغيير كلمة المرور ✔'); e.target.reset(); } };
}

A.views = { listView, dashboard, settingsView, accountsView, auditView, profileView, openForm };
})();
