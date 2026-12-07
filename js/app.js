/* ALMSA public site — يقرأ المحتوى من Supabase ويعرض نسخة احتياطية إذا تعذر الاتصال */
(() => {
'use strict';
const cfg = window.ALMSA_CONFIG || {};
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const TZ = 'Africa/Khartoum';
const fDate = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric', timeZone: TZ });
const fDay = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', timeZone: TZ });
const fMon = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { month: 'short', timeZone: TZ });
const fTime = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { hour: 'numeric', minute: '2-digit', timeZone: TZ });

/* ---------- النسخة الاحتياطية (تظهر فقط إذا فشل تحميل القاعدة) ---------- */
const L = (name, position, batch, category, icon, n, sort) => ({ id: 'd' + n, name, position, batch, category, icon, photo_url: `assets/leaders/leader-${String(n).padStart(2, '0')}.jpg`, sort_order: sort, office_id: category === 'secretary' ? 'o:' + position : null });
const DEFAULTS = {
  settings: {
    hero: { eyebrow: 'معاً نحو مستقبل صحي أفضل', title: 'رابطة طلاب كلية الطب', title_accent: 'جامعة السلام', description: 'نحو مجتمع طلابي متميز، نعمل بروح الفريق لتعزيز المعرفة، خدمة المجتمع، وصناعة أطباء المستقبل.', cta_primary: 'انضم إلينا', cta_secondary: 'تواصل معنا' },
    about: { vision: 'بناء مجتمع طلابي طبي متعاون، واعٍ، مؤثر وقادر على صناعة المبادرات والتميز الأكاديمي والمجتمعي.', mission: 'تمثيل الطلاب، دعمهم، تنظيم الأنشطة، وتوفير بيئة تساعد على التعلم والمشاركة والتطوير.', values: 'خدمة ومسؤولية، التميز والمعرفة، والعمل بروح الفريق.', goals: [{ icon: '📚', title: 'الدعم الأكاديمي', text: 'مراجعات، موارد، مجموعات دراسة وبرامج مساعدة.' }, { icon: '🧑‍🤝‍🧑', title: 'خدمة الطلاب', text: 'الاستماع لقضايا الطلاب ورفعها ومتابعتها.' }, { icon: '🌱', title: 'المبادرات', text: 'مشاريع تطوعية وصحية ومجتمعية مستدامة.' }, { icon: '🏅', title: 'التميز', text: 'اكتشاف المواهب وتشجيع الإنجازات الطلابية.' }] },
    home_stats: [{ label: 'طالب وطالبة', value: 500, suffix: '+', source: 'manual' }, { label: 'فعالية سنوياً', value: 25, suffix: '+', source: 'manual' }, { label: 'إنجاز ومبادرة', value: 40, suffix: '+', source: 'manual' }, { label: 'مكتب ولجنة', value: 12, suffix: '', source: 'manual' }, { label: 'شراكة وتعاون', value: 100, suffix: '+', source: 'manual' }],
    contact_info: {}, social_links: {}, forms: { membership_open: true, volunteer_open: true, suggestions_open: true }
  },
  leaders: [L('جعفر إبراهيم جبريل أحمد', 'الرئيس', 'السادسة طب', 'executive', '👑', 7, 1), L('مصطفى إسحاق إدريس ابكر', 'نائب الرئيس', 'الخامسة طب', 'executive', '👤', 2, 2), L('أحمد سامي قسم الله الطيب', 'الأمين العام', 'العاشرة طب', 'executive', '📋', 3, 3),
    L('أكرم إبراهيم رحمة الله نعيم الله', 'الإعلام', 'الرابعة طب', 'secretary', '📣', 4, 10), L('عزام جمعة عبدالكريم جبريل', 'الشؤون الأكاديمية', 'الثامنة طب', 'secretary', '📚', 9, 20), L('أحمد السماني', 'شؤون التثقيف الصحي', 'الثامنة', 'secretary', '🩺', 10, 30), L('عاصم الرضي عبدالله عبيد', 'الشؤون الثقافية', 'السابعة طب', 'secretary', '🎭', 11, 40), L('ابو الفتح النور الغالي حامد', 'الأمانة الرياضية', 'السادسة طب', 'secretary', '⚽', 6, 50), L('مالك السرالختم مالك محمد', 'الشؤون الاجتماعية', 'السادسة طب', 'secretary', '❤️', 5, 60), L('منذر محمد أحمد محمد', 'الشؤون الخارجية', 'التاسعة طب', 'secretary', '🌍', 1, 70), L('آمنة حماد سلمان إسماعيل', 'شؤون العضوية', 'التاسعة طب', 'secretary', '🪪', 8, 80), L('أمجد ايمن محمد عبدالرحمن', 'الشؤون المالية', 'الخامسة طب', 'secretary', '💰', 12, 90)],
  offices: [['الإعلام', '📣', 'الإعلام، التغطيات، التصميم، الأخبار، التصوير وإدارة المنصات.'], ['الشؤون الأكاديمية', '📚', 'الأنشطة والمراجعات والموارد الأكاديمية ودعم الطلاب.'], ['شؤون التثقيف الصحي', '🩺', 'التثقيف الصحي، الحملات الصحية والأنشطة التوعوية.'], ['الشؤون الثقافية', '🎭', 'البرامج الثقافية والمسابقات والمواهب والأنشطة الفكرية.'], ['الأمانة الرياضية', '⚽', 'الأنشطة الرياضية والبطولات والفعاليات الترفيهية.'], ['الشؤون الاجتماعية', '❤️', 'الخدمة الاجتماعية والمبادرات ودعم الطلاب.'], ['الشؤون الخارجية', '🌍', 'العلاقات والشراكات والتواصل مع الجهات الخارجية.'], ['شؤون العضوية', '🪪', 'العضوية، بيانات الأعضاء، المتطوعين وتنظيم المشاركة.'], ['الشؤون المالية', '💰', 'المتابعة المالية وتنظيم الموارد والتقارير المالية.']].map(([name, icon, description], i) => ({ id: 'o:' + name, name, icon, description, sort_order: (i + 1) * 10 }))
};

/* ---------- الحالة والاتصال ---------- */
const sb = (window.supabase && cfg.SUPABASE_URL && cfg.SUPABASE_PUBLISHABLE_KEY)
  ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } }) : null;
const S = { settings: {}, leaders: [], offices: [], news: [], events: [], gallery: [], announcements: [], achievements: [], counts: null, evTab: 'up', db: false };
const st = (k, d = {}) => ({ ...(DEFAULTS.settings[k] || d), ...(S.settings[k] || {}) });

/* ---------- أدوات ---------- */
const safeUrl = u => { u = String(u || '').trim(); return /^(https?:\/\/|\/|\.\/|\.\.\/|assets\/|data:image\/)/i.test(u) ? u : ''; };
const extUrl = u => { u = String(u || '').trim(); return /^(https?:\/\/|mailto:|tel:)/i.test(u) ? u : ''; };
const initial = n => (String(n || '؟').trim().replace(/^(د\.|م\.)\s*/, '')[0] || '؟');
function fmt(text) { // نص بسيط آمن: ## عنوان، - قائمة، **غامق**، روابط تلقائية
  const inline = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>');
  return String(text || '').split(/\n{2,}/).map(b => {
    const lines = b.split('\n');
    if (lines.every(l => /^\s*[-•]\s+/.test(l))) return '<ul>' + lines.map(l => '<li>' + inline(l.replace(/^\s*[-•]\s+/, '')) + '</li>').join('') + '</ul>';
    if (/^##\s+/.test(b)) return '<h3>' + inline(b.replace(/^##\s+/, '')) + '</h3>';
    return '<p>' + lines.map(inline).join('<br>') + '</p>';
  }).join('');
}
const toast = (m, ms = 3200) => { const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), ms); };
const shareUrl = hash => (cfg.SITE_URL || (location.origin + location.pathname)).replace(/#.*$/, '') + hash;

/* ---------- نوافذ منبثقة ---------- */
let lastFocus = null;
function openModal(id) {
  const m = document.getElementById(id); if (!m) return;
  lastFocus = document.activeElement; m.classList.add('on'); document.body.style.overflow = 'hidden';
  setTimeout(() => (m.querySelector('input:not([tabindex="-1"]),textarea,select,button:not(.modal-x)') || m.querySelector('.modal-x'))?.focus(), 60);
}
function closeModal(id) {
  const m = id ? document.getElementById(id) : $('.modal.on'); if (!m) return;
  m.classList.remove('on'); if (!$('.modal.on')) document.body.style.overflow = '';
  if (/^#(news|event)-/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
  lastFocus?.focus?.();
}
document.addEventListener('click', e => {
  const o = e.target.closest('[data-open]'); if (o) { e.preventDefault(); openForm(o.dataset.open); return; }
  if (e.target.closest('[data-close]')) closeModal(e.target.closest('.modal').id);
  else if (e.target.classList?.contains('modal')) closeModal(e.target.id);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if ($('#lightbox').classList.contains('on')) lbClose(); else closeModal(); }
  if ($('#lightbox').classList.contains('on')) { if (e.key === 'ArrowLeft') lbStep(1); if (e.key === 'ArrowRight') lbStep(-1); }
  if (e.key === 'Tab') { const m = $('.modal.on'); if (!m) return; const f = $$('a[href],button:not([disabled]),input:not([tabindex="-1"]),select,textarea', m).filter(x => x.offsetParent); if (!f.length) return; const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
});
const FORM_FLAGS = { joinModal: ['membership_open', 'joinClosed', 'joinForm'], volModal: ['volunteer_open', 'volClosed', 'volForm'], sugModal: ['suggestions_open', 'sugClosed', 'sugForm'] };
function openForm(id) {
  const f = FORM_FLAGS[id];
  if (f) { const f0 = st('forms'); const open = f0[f[0]] !== false; $('#' + f[1]).classList.toggle('hidden', open); $('#' + f[2]).classList.toggle('hidden', !open); const n = f0.membership_notice; if (id === 'joinModal' && n) { $('#joinModal .sub').textContent = n; } }
  openModal(id);
}

/* ---------- تحميل البيانات ---------- */
async function load() {
  if (!sb) { S.settings = {}; S.leaders = DEFAULTS.leaders; S.offices = DEFAULTS.offices; return; }
  const q = (p) => p.then(r => { if (r.error) throw r.error; return r.data; });
  const now = new Date().toISOString();
  const jobs = {
    settings: q(sb.from('site_settings').select('key,value')),
    leaders: q(sb.from('leaders').select('*').eq('status', true).order('sort_order')),
    offices: q(sb.from('offices').select('*').eq('status', true).eq('show_on_site', true).order('sort_order')),
    news: q(sb.from('news').select('id,title,excerpt,cover_url,category,featured,published_at,created_at').eq('published', true).order('published_at', { ascending: false }).limit(60)),
    events: q(sb.from('events').select('*').eq('published', true).order('starts_at', { ascending: true, nullsFirst: false }).limit(100)),
    gallery: q(sb.from('gallery').select('*').eq('published', true).order('sort_order').order('created_at', { ascending: false }).limit(80)),
    announcements: q(sb.from('announcements').select('*').eq('published', true).order('created_at', { ascending: false }).limit(10)),
    achievements: q(sb.from('achievements').select('*').eq('published', true).order('sort_order').order('year', { ascending: false })),
    counts: q(sb.rpc('public_counts'))
  };
  const keys = Object.keys(jobs);
  const res = await Promise.allSettled(Object.values(jobs));
  res.forEach((r, i) => {
    const k = keys[i];
    if (r.status !== 'fulfilled') { if (k === 'leaders') S.leaders = DEFAULTS.leaders; if (k === 'offices') S.offices = DEFAULTS.offices; return; }
    S.db = true;
    if (k === 'settings') S.settings = Object.fromEntries(r.value.map(x => [x.key, x.value])); else S[k] = r.value;
  });
  if (!S.leaders.length && !S.db) S.leaders = DEFAULTS.leaders;
}

/* ---------- العرض ---------- */
function renderAll() {
  renderHero(); renderStats(); renderAbout(); renderLeaders(); renderOffices(); renderEvents(); renderNews();
  renderAnnouncements(); renderAchievements(); renderGallery(); renderContact(); renderFooter(); fillOfficeSelects(); observeReveal(); route();
}
function renderHero() {
  const h = st('hero');
  $('#heroEyebrow').textContent = h.eyebrow; $('#heroTitle').textContent = h.title; $('#heroAccent').textContent = h.title_accent;
  $('#heroDesc').textContent = h.description; $('#heroCta1').textContent = h.cta_primary; $('#heroCta2').textContent = h.cta_secondary;
  const t = S.settings.site_title; if (typeof t === 'string' && t) document.title = t;
  const d = S.settings.site_description; if (typeof d === 'string' && d) $('meta[name=description]').content = d;
}
function renderStats() {
  const list = (S.settings.home_stats && Array.isArray(S.settings.home_stats)) ? S.settings.home_stats : DEFAULTS.settings.home_stats;
  $('#stats').innerHTML = list.map(s => {
    const src = s.source && s.source !== 'manual' && S.counts && S.counts[s.source] != null;
    const v = src ? S.counts[s.source] : Number(s.value) || 0;
    return `<div class="stat"><strong data-n="${v}" data-suf="${esc(s.suffix || '')}">0${esc(s.suffix || '')}</strong><span>${esc(s.label)}</span></div>`;
  }).join('');
  const io = new IntersectionObserver((en, o) => en.forEach(e => { if (e.isIntersecting) { o.unobserve(e.target); countUp(e.target); } }), { threshold: .4 });
  $$('#stats strong').forEach(el => io.observe(el));
}
function countUp(el) {
  const to = +el.dataset.n, suf = el.dataset.suf; if (matchMedia('(prefers-reduced-motion:reduce)').matches || to < 2) { el.textContent = to + suf; return; }
  const t0 = performance.now(), dur = 1200;
  const tick = t => { const p = Math.min(1, (t - t0) / dur); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))) + suf; if (p < 1) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}
function renderAbout() {
  const a = st('about');
  $('#aVision').textContent = a.vision; $('#aMission').textContent = a.mission; $('#aValues').textContent = a.values;
  $('#goals').innerHTML = (a.goals || []).map(g => `<div class="card reveal"><div class="ico">${esc(g.icon || '⭐')}</div><h3>${esc(g.title)}</h3><p class="muted">${esc(g.text)}</p></div>`).join('');
}
const leaderCard = l => {
  const img = safeUrl(l.photo_url);
  return `<article class="card leader lift reveal"><div class="ph"><div class="initial" aria-hidden="true">${esc(initial(l.name))}</div>${img ? `<img src="${esc(img)}" alt="${esc(l.name)}" loading="lazy" decoding="async">` : ''}</div>
  <div class="info"><span class="tag">${esc(l.icon || '')} ${esc(l.position)}</span><h3>${esc(l.name)}</h3><small>${esc(l.batch || '')}</small></div></article>`;
};
function renderLeaders() {
  const ex = S.leaders.filter(l => l.category === 'executive'), se = S.leaders.filter(l => l.category !== 'executive');
  $('#execGrid').innerHTML = ex.map(leaderCard).join(''); $('#execGrid').classList.toggle('hidden', !ex.length);
  $('#secGrid').innerHTML = se.map(leaderCard).join('');
  if (!ex.length && !se.length) $('#secGrid').innerHTML = '<div class="empty" style="grid-column:1/-1">سيتم نشر بيانات القيادة قريباً.</div>';
}
function renderOffices() {
  $('#officeGrid').innerHTML = S.offices.map(o => {
    const sec = S.leaders.find(l => l.office_id === o.id && l.category !== 'executive');
    return `<div class="card office lift reveal"><div class="ico">${esc(o.icon || '🏛️')}</div><h3>${esc(o.name)}</h3><p>${esc(o.description || '')}</p>${sec ? `<div class="sec"><i>أمين الأمانة:</i> ${esc(sec.name)}</div>` : ''}</div>`;
  }).join('') || '<div class="empty" style="grid-column:1/-1">لا توجد أمانات منشورة.</div>';
}
const evEnd = e => e.ends_at ? new Date(e.ends_at) : e.starts_at ? new Date(new Date(e.starts_at).getTime() + 6 * 3600e3) : null;
const isPast = e => { const d = evEnd(e); return d ? d < new Date() : false; };
function eventCard(e) {
  const d = e.starts_at ? new Date(e.starts_at) : null, past = isPast(e);
  return `<article class="card event lift reveal" data-event="${esc(e.id)}" tabindex="0" role="button" aria-label="${esc(e.title)}">
    <div class="datebox">${d ? `<strong>${fDay.format(d)}</strong><span>${fMon.format(d)}</span>` : '<strong>—</strong><span>قريباً</span>'}</div>
    <div style="flex:1;min-width:0">${e.category ? `<span class="tag">${esc(e.category)}</span>` : ''}<h3>${esc(e.title)}</h3>
    <div class="meta">${d ? `<span>🕒 ${fTime.format(d)}</span>` : ''}${e.location ? `<span>📍 ${esc(e.location)}</span>` : ''}</div>
    ${!past && e.registration_open ? '<span class="btn btn-grad btn-sm">سجّل الآن</span>' : ''}</div></article>`;
}
function renderEvents() {
  const up = S.events.filter(e => !isPast(e)), past = S.events.filter(isPast).reverse();
  const list = S.evTab === 'up' ? up : past;
  $('#eventGrid').innerHTML = list.map(eventCard).join('') || `<div class="empty" style="grid-column:1/-1">${S.evTab === 'up' ? 'لا توجد فعاليات قادمة حالياً — تابعنا قريباً.' : 'لا توجد فعاليات سابقة.'}</div>`;
}
const newsDate = n => fDate.format(new Date(n.published_at || n.created_at));
function newsCard(n, featured) {
  const img = safeUrl(n.cover_url);
  return `<article class="card news-card lift reveal${featured ? ' featured-news' : ''}" data-news="${esc(n.id)}" tabindex="0" role="button" aria-label="${esc(n.title)}">
    <div class="cover"><span aria-hidden="true">📰</span>${img ? `<img src="${esc(img)}" alt="" loading="lazy" decoding="async">` : ''}</div>
    <div class="body">${n.category ? `<span class="tag" style="align-self:flex-start">${esc(n.category)}</span>` : ''}<h3>${esc(n.title)}</h3><p>${esc(n.excerpt || '')}</p><div class="meta">${newsDate(n)}</div></div></article>`;
}
function renderNews() {
  const list = S.news.slice(0, 6);
  if (!list.length) { $('#newsGrid').innerHTML = '<div class="empty" style="grid-column:1/-1">لا توجد أخبار منشورة بعد — ترقّبوا الجديد.</div>'; $('#allNewsBtn').classList.add('hidden'); return; }
  const fi = list.findIndex(n => n.featured); const ordered = fi > 0 ? [list[fi], ...list.filter((_, i) => i !== fi)] : list;
  $('#newsGrid').innerHTML = ordered.map((n, i) => newsCard(n, i === 0 && n.featured && ordered.length > 1)).join('');
  $('#allNewsBtn').classList.toggle('hidden', S.news.length <= 3);
}
function renderAnnouncements() {
  const sec = $('#announcements'); sec.classList.toggle('hidden', !S.announcements.length);
  $('#annGrid').innerHTML = S.announcements.map(a => `<article class="card ann ${a.priority === 'high' ? 'high' : ''} reveal"><h3>${a.priority === 'high' ? '🔴' : '🔔'} ${esc(a.title)}</h3><div class="muted">${fmt(a.content)}</div>${extUrl(a.link_url) ? `<p style="margin-top:10px"><a class="btn btn-line btn-sm" href="${esc(extUrl(a.link_url))}" target="_blank" rel="noopener noreferrer">التفاصيل</a></p>` : ''}<div class="meta" style="margin-top:8px">${fDate.format(new Date(a.created_at))}</div></article>`).join('');
  const hi = S.announcements.find(a => a.priority === 'high'); const bar = $('#annbar');
  if (hi && sessionStorage.getItem('annx') !== hi.id) { $('#annText').textContent = '📢 ' + hi.title; if (extUrl(hi.link_url)) $('#annText').insertAdjacentHTML('beforeend', ` <a href="${esc(extUrl(hi.link_url))}" target="_blank" rel="noopener">التفاصيل</a>`); bar.classList.remove('hidden'); bar.dataset.id = hi.id; }
}
function renderAchievements() {
  $('#achievements').classList.toggle('hidden', !S.achievements.length);
  $('#timeline').innerHTML = S.achievements.map(a => `<div class="tl reveal"><div class="yr">${esc(a.year)}</div><h3>${esc(a.icon || '')} ${esc(a.title)}</h3><p class="muted">${esc(a.description || '')}</p></div>`).join('');
}
function renderGallery() {
  $('#gallery').classList.toggle('hidden', !S.gallery.length);
  $('#galGrid').innerHTML = S.gallery.filter(g => safeUrl(g.image_url)).map((g, i) => `<button type="button" data-lb="${i}" aria-label="${esc(g.title || 'صورة')}"><img src="${esc(safeUrl(g.image_url))}" alt="${esc(g.title || '')}" loading="lazy" decoding="async">${g.title ? `<span>${esc(g.title)}</span>` : ''}</button>`).join('');
}
function socialList() {
  const s = { ...DEFAULTS.settings.social_links, ...(S.settings.social_links || {}) }, c = S.settings.contact_info || {};
  const out = [];
  const add = (label, href) => { href = extUrl(href); if (href) out.push([label, href]); };
  add('Facebook', s.facebook); add('Instagram', s.instagram); add('Telegram', s.telegram); add('YouTube', s.youtube); add('X', s.x); add('TikTok', s.tiktok);
  const wa = String(s.whatsapp || c.whatsapp || '').replace(/[^\d]/g, ''); if (wa) out.push(['WhatsApp', 'https://wa.me/' + wa]);
  return out;
}
function renderContact() {
  const c = S.settings.contact_info || {}, rows = [];
  if (c.email) rows.push(`<a href="mailto:${esc(c.email)}"><i>✉</i><span dir="ltr">${esc(c.email)}</span></a>`);
  if (c.phone) rows.push(`<a href="tel:${esc(String(c.phone).replace(/\s/g, ''))}"><i>☎</i><span dir="ltr">${esc(c.phone)}</span></a>`);
  if (c.address) rows.push(`<div><i>📍</i><span>${esc(c.address)}</span></div>`);
  if (c.hours) rows.push(`<div><i>🕒</i><span>${esc(c.hours)}</span></div>`);
  $('#cinfo').innerHTML = rows.join('');
  $('#socials').innerHTML = socialList().map(([l, h]) => `<a href="${esc(h)}" target="_blank" rel="noopener noreferrer">${l}</a>`).join('');
}
function renderFooter() {
  $('#year').textContent = new Date().getFullYear();
  $('#fOffices').innerHTML = S.offices.slice(0, 6).map(o => `<li>${esc(o.name)}</li>`).join('');
  const s = socialList(); $('#fSocial').innerHTML = s.length ? s.map(([l, h]) => `<li><a href="${esc(h)}" target="_blank" rel="noopener noreferrer">${l}</a></li>`).join('') : '<li><a href="#contact">راسلنا</a></li>';
}
function fillOfficeSelects() {
  $$('select[data-offices]').forEach(sel => {
    const keep = sel.options[0]; sel.innerHTML = ''; sel.appendChild(keep);
    S.offices.filter(o => !String(o.id).startsWith('o:')).forEach(o => sel.add(new Option(o.name, o.id)));   // معرفات القاعدة فقط
  });
}
function observeReveal() {
  const io = new IntersectionObserver((en, o) => en.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); o.unobserve(e.target); } }), { threshold: .08 });
  $$('.reveal:not(.in)').forEach(el => io.observe(el));
}

/* ---------- التفاعل: أخبار وفعاليات ومعرض ---------- */
async function openNews(id) {
  const body = $('#articleBody'); body.innerHTML = '<div class="skeleton"></div>'; openModal('articleModal');
  let n = null;
  if (sb) { const r = await sb.from('news').select('*').eq('id', id).eq('published', true).maybeSingle(); n = r.data; }
  if (!n) n = S.news.find(x => x.id === id);
  if (!n) { body.innerHTML = '<div class="empty">تعذر تحميل الخبر.</div>'; return; }
  const img = safeUrl(n.cover_url), url = shareUrl('#news-' + n.id), t = encodeURIComponent(n.title);
  body.innerHTML = `${n.category ? `<span class="tag">${esc(n.category)}</span>` : ''}<h2 id="arT" style="padding-inline-start:46px;margin-top:8px">${esc(n.title)}</h2>
   <div class="meta">${newsDate(n)}</div>${img ? `<div class="cover"><img src="${esc(img)}" alt=""></div>` : ''}
   <div class="body">${fmt(n.content || n.excerpt)}</div>
   <div class="share"><a class="btn btn-line btn-sm" target="_blank" rel="noopener" href="https://wa.me/?text=${t}%20${encodeURIComponent(url)}">واتساب</a><a class="btn btn-line btn-sm" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}">فيسبوك</a><button class="btn btn-line btn-sm" type="button" id="copyLink">نسخ الرابط</button></div>`;
  $('#copyLink').onclick = () => navigator.clipboard?.writeText(url).then(() => toast('تم نسخ الرابط'));
  if (location.hash !== '#news-' + id) history.replaceState(null, '', '#news-' + id);
}
function openEvent(id) {
  const e = S.events.find(x => x.id === id); if (!e) return;
  const d = e.starts_at ? new Date(e.starts_at) : null, past = isPast(e), img = safeUrl(e.cover_url);
  $('#eventBody').innerHTML = `${e.category ? `<span class="tag">${esc(e.category)}</span>` : ''}<h2 id="evT" style="padding-inline-start:46px;margin-top:8px">${esc(e.title)}</h2>
   <div class="meta" style="margin:8px 0 14px;gap:16px">${d ? `<span>📅 ${fDate.format(d)} — ${fTime.format(d)}</span>` : ''}${e.location ? `<span>📍 ${esc(e.location)}</span>` : ''}${e.capacity ? `<span>👥 ${e.capacity} مقعد</span>` : ''}</div>
   ${img ? `<div class="article"><div class="cover"><img src="${esc(img)}" alt=""></div></div>` : ''}
   <div class="article"><div class="body">${fmt(e.description)}</div></div>
   ${past ? '<div class="msg err" style="margin-top:14px">انتهت هذه الفعالية.</div>' : e.registration_open ? `<h3 style="margin:22px 0 10px">التسجيل في الفعالية</h3>
   <form class="form" id="regForm" novalidate>
    <div class="field full"><label>الاسم الكامل <span class="req">*</span></label><input name="full_name" required maxlength="120"></div>
    <div class="field"><label>رقم الهاتف <span class="req">*</span></label><input name="phone" type="tel" required maxlength="20" dir="ltr"></div>
    <div class="field"><label>الرقم الجامعي</label><input name="university_id" maxlength="40" dir="ltr"></div>
    <div class="field full"><label>البريد الإلكتروني</label><input name="email" type="email" maxlength="160" dir="ltr"></div>
    <div class="hp" aria-hidden="true"><input name="website" tabindex="-1" autocomplete="off"></div>
    <div class="field full"><button class="btn btn-grad" type="submit">تأكيد التسجيل</button></div></form>` : '<div class="msg" style="margin-top:14px;background:#eef2ff;color:#34408f">التسجيل غير مفتوح لهذه الفعالية.</div>'}`;
  const f = $('#regForm'); if (f) bindForm(f, 'event_registrations', fd => ({ event_id: e.id, full_name: fd.full_name, phone: fd.phone, university_id: fd.university_id, email: fd.email }), 'تم تسجيلك بنجاح. نراك في الفعالية! 🎉');
  openModal('eventModal'); if (location.hash !== '#event-' + id) history.replaceState(null, '', '#event-' + id);
}
function newsArchive() {
  const q = $('#newsQ').value.trim().toLowerCase(), c = $('#newsCat').value;
  const list = S.news.filter(n => (!c || n.category === c) && (!q || (n.title + ' ' + (n.excerpt || '')).toLowerCase().includes(q)));
  $('#newsList').innerHTML = list.map(n => `<button class="res" type="button" data-news="${esc(n.id)}"><strong>${esc(n.title)}</strong><br><small>${newsDate(n)}${n.category ? ' • ' + esc(n.category) : ''}</small></button>`).join('') || '<div class="empty">لا توجد نتائج.</div>';
}
function siteSearch() {
  const q = $('#siteQ').value.trim().toLowerCase(), out = $('#siteRes'); if (q.length < 2) { out.innerHTML = '<div class="empty">اكتب كلمتين على الأقل للبحث.</div>'; return; }
  const m = (...v) => v.join(' ').toLowerCase().includes(q), res = [];
  S.news.filter(n => m(n.title, n.excerpt)).forEach(n => res.push(`<button class="res" type="button" data-news="${esc(n.id)}">📰 <strong>${esc(n.title)}</strong><br><small>خبر • ${newsDate(n)}</small></button>`));
  S.events.filter(e => m(e.title, e.description, e.location)).forEach(e => res.push(`<button class="res" type="button" data-event="${esc(e.id)}">📅 <strong>${esc(e.title)}</strong><br><small>فعالية${e.starts_at ? ' • ' + fDate.format(new Date(e.starts_at)) : ''}</small></button>`));
  S.leaders.filter(l => m(l.name, l.position)).forEach(l => res.push(`<a class="res" href="#leadership" data-close-search>👤 <strong>${esc(l.name)}</strong><br><small>${esc(l.position)}</small></a>`));
  S.offices.filter(o => m(o.name, o.description)).forEach(o => res.push(`<a class="res" href="#offices" data-close-search>🏛️ <strong>${esc(o.name)}</strong><br><small>أمانة</small></a>`));
  out.innerHTML = res.join('') || '<div class="empty">لا توجد نتائج مطابقة.</div>';
}
let lbI = 0, lbList = [];
function lbOpen(i) { lbList = S.gallery.filter(g => safeUrl(g.image_url)); lbI = i; lbShow(); $('#lightbox').classList.add('on'); $('#lightbox').setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden'; $('#lbClose').focus(); }
function lbShow() { const g = lbList[lbI]; $('#lbImg').src = safeUrl(g.image_url); $('#lbImg').alt = g.title || ''; $('#lbCap').textContent = g.title || ''; }
function lbStep(d) { lbI = (lbI + d + lbList.length) % lbList.length; lbShow(); }
function lbClose() { $('#lightbox').classList.remove('on'); $('#lightbox').setAttribute('aria-hidden', 'true'); if (!$('.modal.on')) document.body.style.overflow = ''; }

document.addEventListener('click', e => {
  const n = e.target.closest('[data-news]'); if (n) { if (n.closest('.modal')) closeModal(n.closest('.modal').id); openNews(n.dataset.news); return; }
  const ev = e.target.closest('[data-event]'); if (ev) { if (ev.closest('.modal')) closeModal(ev.closest('.modal').id); openEvent(ev.dataset.event); return; }
  const g = e.target.closest('[data-lb]'); if (g) { lbOpen(+g.dataset.lb); return; }
  if (e.target.closest('[data-close-search]')) closeModal('searchModal');
});
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-news],[data-event]')) { e.preventDefault(); e.target.click(); } });
$('#lbPrev').onclick = () => lbStep(-1); $('#lbNext').onclick = () => lbStep(1); $('#lbClose').onclick = lbClose;
$('#lightbox').addEventListener('click', e => { if (e.target.id === 'lightbox') lbClose(); });
$('#allNewsBtn').onclick = () => { const cats = [...new Set(S.news.map(n => n.category).filter(Boolean))]; $('#newsCat').innerHTML = '<option value="">كل التصنيفات</option>' + cats.map(c => `<option>${esc(c)}</option>`).join(''); newsArchive(); openModal('newsModal'); };
$('#newsQ').oninput = newsArchive; $('#newsCat').onchange = newsArchive;
$('#searchBtn').onclick = () => { $('#siteQ').value = ''; siteSearch(); openModal('searchModal'); };
$('#siteQ').oninput = siteSearch;
$$('.tabs button').forEach(b => b.onclick = () => { S.evTab = b.dataset.ev; $$('.tabs button').forEach(x => x.classList.toggle('on', x === b)); renderEvents(); observeReveal(); });
$('#menuBtn').onclick = () => { const o = $('#navLinks').classList.toggle('open'); $('#menuBtn').setAttribute('aria-expanded', o); };
$$('#navLinks a').forEach(a => a.addEventListener('click', () => { $('#navLinks').classList.remove('open'); $('#menuBtn').setAttribute('aria-expanded', 'false'); }));
$('#annClose').onclick = () => { $('#annbar').classList.add('hidden'); try { sessionStorage.setItem('annx', $('#annbar').dataset.id); } catch {} };
window.addEventListener('scroll', () => { $('#backtop').style.display = scrollY > 600 ? 'block' : 'none'; }, { passive: true });
$('#backtop').onclick = () => scrollTo({ top: 0, behavior: 'smooth' });
document.addEventListener('error', e => { if (e.target.tagName === 'IMG' && !e.target.closest('.lightbox')) e.target.remove(); }, true);
window.addEventListener('hashchange', route);
function route() {
  const h = location.hash; let m;
  if ((m = h.match(/^#news-(.+)$/))) openNews(decodeURIComponent(m[1]));
  else if ((m = h.match(/^#event-(.+)$/))) openEvent(decodeURIComponent(m[1]));
}
(function spy() {
  const links = $$('#navLinks a'), map = new Map(links.map(a => [a.getAttribute('href').slice(1), a]));
  const io = new IntersectionObserver(en => en.forEach(e => { if (e.isIntersecting && map.has(e.target.id)) { links.forEach(a => a.classList.remove('active')); map.get(e.target.id).classList.add('active'); } }), { rootMargin: '-45% 0px -50% 0px' });
  map.forEach((_, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
})();

/* ---------- النماذج ---------- */
const ERRS = { rate_limited: 'أرسلت عدداً كبيراً من الطلبات. يرجى المحاولة بعد قليل.', invalid_email: 'البريد الإلكتروني غير صالح.', invalid_phone: 'رقم الهاتف غير صالح.', input_too_long: 'النص المدخل طويل جداً.', registration_closed: 'التسجيل في هذه الفعالية مغلق.', event_full: 'اكتملت المقاعد المتاحة لهذه الفعالية.', already_registered: 'أنت مسجّل بالفعل في هذه الفعالية.', event_not_found: 'الفعالية غير متاحة.' };
const errText = e => { const m = (e && (e.message || e.details)) || ''; for (const k in ERRS) if (m.includes(k)) return ERRS[k]; return 'تعذّر الإرسال حالياً. تحقق من اتصالك وحاول مجدداً.'; };
function bindForm(form, table, build, okText, after) {
  form.addEventListener('submit', async ev => {
    ev.preventDefault();
    let box = $('.msg.live', form); if (!box) { box = document.createElement('div'); box.className = 'msg live hidden'; box.setAttribute('role', 'alert'); form.appendChild(box); }
    const show = (ok, t) => { box.className = 'msg live ' + (ok ? 'ok' : 'err'); box.textContent = t; };
    const fd = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v]));
    for (const el of $$('[required]', form)) if (!String(fd[el.name] || '').trim()) { show(false, 'يرجى تعبئة الحقول المطلوبة.'); el.focus(); return; }
    if (fd.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(fd.email)) { show(false, 'البريد الإلكتروني غير صالح.'); return; }
    if (fd.phone && !/^[0-9٠-٩+\-() ]{6,20}$/.test(fd.phone)) { show(false, 'رقم الهاتف غير صالح.'); return; }
    if (fd.website) { form.reset(); show(true, okText); return; }          // فخ البوتات
    if (!sb) { show(false, 'الخدمة غير متاحة حالياً.'); return; }
    const btn = $('button[type=submit]', form), label = btn.textContent; btn.disabled = true; btn.textContent = 'جارٍ الإرسال…';
    const payload = build(fd); Object.keys(payload).forEach(k => { if (payload[k] === '' || payload[k] == null) delete payload[k]; });
    const { error } = await sb.from(table).insert(payload);
    btn.disabled = false; btn.textContent = label;
    if (error) { show(false, errText(error)); return; }
    form.reset(); show(true, okText); if (after) after();
  });
}
bindForm($('#contactForm'), 'contact_messages', fd => ({ name: fd.name, email: fd.email, phone: fd.phone, message_type: fd.message_type, message: fd.message }), 'تم إرسال رسالتك بنجاح، شكراً لتواصلك.');
bindForm($('#joinForm'), 'membership_requests', fd => ({ full_name: fd.full_name, university_id: fd.university_id, phone: fd.phone, batch: fd.batch, level: fd.level, email: fd.email, preferred_office_id: fd.preferred_office_id, reason: fd.reason }), 'تم استلام طلب العضوية. سنتواصل معك قريباً. 🎉', () => setTimeout(() => closeModal('joinModal'), 2500));
bindForm($('#volForm'), 'volunteer_requests', fd => ({ full_name: fd.full_name, phone: fd.phone, email: fd.email, batch: fd.batch, office_id: fd.office_id, skills: fd.skills, message: fd.message }), 'شكراً لتطوعك! سيتواصل معك فريق الرابطة. 💙', () => setTimeout(() => closeModal('volModal'), 2500));
bindForm($('#sugForm'), 'suggestions', fd => ({ name: fd.name, email: fd.email, title: fd.title, content: fd.content }), 'تم استلام مقترحك، شكراً لمساهمتك. 💡', () => setTimeout(() => closeModal('sugModal'), 2500));

/* ---------- تشغيل ---------- */
$('#year').textContent = new Date().getFullYear();
['#newsGrid', '#eventGrid'].forEach(s => { $(s).innerHTML = '<div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div>'; });
load().catch(() => { S.leaders = DEFAULTS.leaders; S.offices = DEFAULTS.offices; }).finally(renderAll);
})();
