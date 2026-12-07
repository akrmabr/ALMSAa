/* ALMSA admin — التوجيه، تسجيل الدخول، الهيكل */
(function () {
'use strict';
const A = window.A, { $, $$, esc } = A;
const NAV_EXTRA = [
  { key: 'settings', title: 'إعدادات الموقع', icon: '⚙️', perm: 'leadership' },
  { key: 'accounts', title: 'الحسابات', icon: '🔐', perm: 'super' },
  { key: 'audit', title: 'سجل العمليات', icon: '🧾', perm: 'leadership' },
  { key: 'profile', title: 'حسابي', icon: '👤', perm: 'any' }
];
let counts = {};

const show = id => { ['loginScreen', 'appShell', 'resetScreen'].forEach(x => $('#' + x).classList.toggle('hidden', x !== id)); };

/* ---------- الشارات (أعداد معلّقة) ---------- */
A.refreshBadges = async () => {
  if (!A.state.role || !A.can('any')) return;
  const { data } = await A.sb.rpc('admin_dashboard'); if (!data) return; counts = data;
  $$('[data-badge]').forEach(el => { const n = counts[el.dataset.badge] || 0; el.textContent = n; el.classList.toggle('hidden', !n); });
  const tot = (counts.pending_membership || 0) + (counts.pending_volunteers || 0) + (counts.unread_messages || 0) + (counts.pending_suggestions || 0);
  document.title = (tot ? `(${tot}) ` : '') + 'ALMSA | لوحة الإدارة';
};

/* ---------- القائمة الجانبية ---------- */
function buildNav() {
  const item = (key, icon, title, badge) => `<a href="#/${key}" data-nav="${key}"><span class="ni">${icon}</span><span>${esc(title)}</span>${badge ? `<b class="nb hidden" data-badge="${badge}"></b>` : ''}</a>`;
  let h = item('dashboard', '📊', 'لوحة التحكم');
  A.NAV_ORDER.forEach(g => {
    const mods = Object.entries(A.M).filter(([, m]) => m.group === g && (m.perm === 'any' ? A.can('any') : A.can(m.perm)));
    if (mods.length) h += `<div class="ngrp">${esc(g)}</div>` + mods.map(([k, m]) => item(k, m.icon, m.title, m.badge)).join('');
  });
  const ex = NAV_EXTRA.filter(x => A.can(x.perm));
  if (ex.length) h += '<div class="ngrp">النظام</div>' + ex.map(x => item(x.key, x.icon, x.title)).join('');
  $('#nav').innerHTML = h;
}

/* ---------- التوجيه ---------- */
async function route() {
  if (!A.state.role) return;
  const raw = location.hash.replace(/^#\/?/, '') || 'dashboard', [path, qs] = raw.split('?'), params = new URLSearchParams(qs || '');
  const key = path.split('/')[0];
  $$('[data-nav]').forEach(a => a.classList.toggle('active', a.dataset.nav === key));
  $('#side').classList.remove('open');
  const V = A.views;
  try {
    if (key === 'dashboard') await V.dashboard();
    else if (key === 'settings' && A.can('leadership')) await V.settingsView();
    else if (key === 'accounts' && A.can('super')) await V.accountsView();
    else if (key === 'audit' && A.can('leadership')) await V.auditView();
    else if (key === 'profile') V.profileView();
    else if (A.M[key] && (A.M[key].perm === 'any' ? A.can('any') : A.can(A.M[key].perm))) {
      await V.listView(key, params);
      if (params.get('new')) { history.replaceState(null, '', '#/' + key); V.openForm(key, null, { reload: () => route() }); }
    } else $('#view').innerHTML = '<div class="card empty">ليست لديك صلاحية الوصول إلى هذه الصفحة.</div>';
  } catch (e) { console.error(e); $('#view').innerHTML = `<div class="card empty err">حدث خطأ: ${esc(A.errMsg(e))}</div>`; }
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);

/* ---------- الدخول ---------- */
async function enter(user) {
  const { data: p, error } = await A.sb.from('profiles').select('*').eq('id', user.id).maybeSingle();
  if (error || !p || p.member_status !== 'active' || !A.GROUPS.any.includes(p.role)) {
    await A.sb.auth.signOut(); show('loginScreen');
    $('#loginMsg').textContent = error ? 'تعذر التحقق من الصلاحيات: ' + A.errMsg(error) : 'هذا الحساب لا يملك صلاحية الدخول إلى لوحة الإدارة.'; return;
  }
  A.state.user = user; A.state.profile = p; A.state.role = p.role;
  $('#who').innerHTML = `<b>${esc(p.full_name)}</b><small>${esc(A.ROLE_LABEL[p.role])}</small>`;
  buildNav(); show('appShell'); A.armIdle(); A.refreshBadges(); setInterval(A.refreshBadges, 60000);
  const siteUrl = A.cfg.SITE_URL || '../'; $('#siteLink').href = siteUrl;
  route();
}

function bindAuth() {
  $('#loginForm').addEventListener('submit', async e => {
    e.preventDefault(); const m = $('#loginMsg'); m.textContent = '';
    const email = $('#email').value.trim(), password = $('#password').value;
    if (!email || !password) { m.textContent = 'أدخل البريد وكلمة المرور.'; return; }
    await A.busy($('#loginBtn'), async () => { const { data, error } = await A.sb.auth.signInWithPassword({ email, password }); if (error) { m.textContent = A.errMsg(error); return; } await enter(data.user); });
  });
  $('#togglePw').onclick = () => { const i = $('#password'); i.type = i.type === 'password' ? 'text' : 'password'; };
  $('#forgot').onclick = async e => {
    e.preventDefault(); const email = $('#email').value.trim(), m = $('#loginMsg');
    if (!email) { m.textContent = 'اكتب بريدك أولاً ثم اضغط «نسيت كلمة المرور».'; return; }
    const { error } = await A.sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
    m.textContent = error ? A.errMsg(error) : 'إن كان البريد مسجلاً فسيصلك رابط إعادة التعيين.';
  };
  $('#resetForm').addEventListener('submit', async e => {
    e.preventDefault(); const a = $('#rp1').value, b = $('#rp2').value, m = $('#resetMsg');
    if (a.length < 8) { m.textContent = 'كلمة المرور 8 أحرف على الأقل.'; return; } if (a !== b) { m.textContent = 'كلمتا المرور غير متطابقتين.'; return; }
    const { error } = await A.sb.auth.updateUser({ password: a }); if (error) { m.textContent = A.errMsg(error); return; }
    A.toast('تم تعيين كلمة المرور'); const { data } = await A.sb.auth.getSession(); history.replaceState(null, '', location.pathname); if (data.session) enter(data.session.user); else show('loginScreen');
  });
  $('#logout').onclick = async () => { await A.sb.auth.signOut(); location.hash = ''; location.reload(); };
  $('#menuBtn').onclick = () => $('#side').classList.toggle('open');
  $('#scrim').onclick = () => $('#side').classList.remove('open');
  $('#themeBtn').onclick = () => { const d = document.documentElement.dataset.theme === 'dark'; document.documentElement.dataset.theme = d ? 'light' : 'dark'; try { localStorage.setItem('almsa-theme', d ? 'light' : 'dark'); } catch {} };
}

async function boot() {
  try { const t = localStorage.getItem('almsa-theme'); if (t) document.documentElement.dataset.theme = t; } catch {}
  if (!A.sb) { show('loginScreen'); $('#loginMsg').textContent = 'تعذر تحميل مكتبة Supabase. تحقق من الإنترنت وملف config.js.'; return; }
  bindAuth();
  let recovery = /type=recovery/.test(location.hash);
  A.sb.auth.onAuthStateChange((ev) => { if (ev === 'PASSWORD_RECOVERY') { recovery = true; show('resetScreen'); } });
  const { data } = await A.sb.auth.getSession();
  if (recovery) { show('resetScreen'); return; }
  if (data.session) await enter(data.session.user); else show('loginScreen');
}
boot();
})();
