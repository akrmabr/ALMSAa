/* ALMSA admin — تعريف الوحدات (الجداول) */
(function () {
'use strict';
const A = window.A;
A.BADGE = {
  pending: ['قيد المراجعة', 'warn'], approved: ['مقبول', 'ok'], rejected: ['مرفوض', 'bad'],
  unread: ['غير مقروءة', 'warn'], read: ['مقروءة', 'info'], replied: ['تم الرد', 'ok'], archived: ['مؤرشفة', 'mute'],
  active: ['نشط', 'ok'], inactive: ['غير نشط', 'mute'], alumni: ['خريج', 'info'], suspended: ['موقوف', 'bad'],
  confirmed: ['مؤكد', 'ok'], cancelled: ['ملغي', 'bad'],
  low: ['منخفضة', 'mute'], normal: ['عادية', 'info'], high: ['عالية', 'bad'],
  executive: ['مكتب تنفيذي', 'info'], secretary: ['أمين أمانة', 'mute']
};
const reqStatus = [['pending', 'قيد المراجعة'], ['approved', 'مقبول'], ['rejected', 'مرفوض']];
const setStatus = (table, status, label, icon, cls) => ({ label, icon, cls, show: r => r.status !== status, fn: async (r, c) => { const { error } = await A.sb.from(table).update({ status }).eq('id', r.id); if (error) throw error; A.toast('تم التحديث'); c.reload(); } });
const toggle = (table, col, yes, no) => ({ label: r => r[col] ? no : yes, icon: r => r[col] ? '⏸' : '▶', cls: '', fn: async (r, c) => { const { error } = await A.sb.from(table).update({ [col]: !r[col] }).eq('id', r.id); if (error) throw error; A.toast('تم التحديث'); c.reload(); } });
const ro = f => ({ ...f, ro: true });
const memberStatus = [['active', 'نشط'], ['inactive', 'غير نشط'], ['alumni', 'خريج'], ['suspended', 'موقوف']];
const msgStatus = [['unread', 'غير مقروءة'], ['read', 'مقروءة'], ['replied', 'تم الرد'], ['archived', 'مؤرشفة']];
const regStatus = [['confirmed', 'مؤكد'], ['cancelled', 'ملغي']];

A.M = {
  news: {
    title: 'الأخبار', single: 'خبر', icon: '📰', group: 'المحتوى', perm: 'content', table: 'news', sort: ['created_at', false],
    search: ['title', 'excerpt', 'category'],
    filters: [{ k: 'published', label: 'الحالة', bool: true, options: [['true', 'منشور'], ['false', 'مسودة']] }],
    cols: [{ k: 'cover_url', t: 'thumb' }, { k: 'title', label: 'العنوان', t: 'title', sub: 'category' }, { k: 'published', label: 'الحالة', t: 'bool', yes: 'منشور', no: 'مسودة' }, { k: 'featured', label: 'مميز', t: 'flag' }, { k: 'published_at', label: 'تاريخ النشر', t: 'date' }],
    form: [{ k: 'title', label: 'العنوان', t: 'text', req: 1, full: 1, max: 200 }, { k: 'category', label: 'التصنيف', t: 'text', list: ['إعلان', 'تغطية', 'أكاديمي', 'مجتمعي', 'ثقافي', 'رياضي'] }, { k: 'slug', label: 'المعرّف (اختياري)', t: 'text', hint: 'يُولَّد تلقائياً إن تُرك فارغاً', ltr: 1 }, { k: 'cover_url', label: 'صورة الغلاف', t: 'image', folder: 'news', full: 1 }, { k: 'excerpt', label: 'الملخص', t: 'textarea', rows: 2, max: 300, full: 1, hint: 'يظهر في بطاقة الخبر' }, { k: 'content', label: 'المحتوى', t: 'textarea', rows: 12, full: 1, hint: 'للتنسيق: ## عنوان فرعي — **نص غامق** — "- " لبداية قائمة — الروابط تتحول تلقائياً' }, { k: 'published', label: 'منشور', t: 'bool' }, { k: 'featured', label: 'خبر مميز', t: 'bool' }],
    defaults: { published: false, featured: false }, quick: () => [toggle('news', 'published', 'نشر', 'إلغاء النشر')]
  },
  events: {
    title: 'الفعاليات', single: 'فعالية', icon: '📅', group: 'المحتوى', perm: 'content', table: 'events', sort: ['starts_at', false],
    search: ['title', 'location', 'category'],
    filters: [{ k: 'published', label: 'النشر', bool: true, options: [['true', 'منشورة'], ['false', 'مخفية']] }, { k: 'registration_open', label: 'التسجيل', bool: true, options: [['true', 'مفتوح'], ['false', 'مغلق']] }],
    cols: [{ k: 'cover_url', t: 'thumb' }, { k: 'title', label: 'الفعالية', t: 'title', sub: 'location' }, { k: 'starts_at', label: 'الموعد', t: 'dt' }, { k: 'registration_open', label: 'التسجيل', t: 'bool', yes: 'مفتوح', no: 'مغلق' }, { k: 'capacity', label: 'المقاعد', t: 'num' }, { k: 'published', label: 'النشر', t: 'bool', yes: 'منشورة', no: 'مخفية' }],
    form: [{ k: 'title', label: 'اسم الفعالية', t: 'text', req: 1, full: 1, max: 200 }, { k: 'category', label: 'التصنيف', t: 'text', list: ['أكاديمي', 'ثقافي', 'مجتمعي', 'رياضي', 'صحي', 'ترفيهي'] }, { k: 'location', label: 'المكان', t: 'text' }, { k: 'starts_at', label: 'تاريخ ووقت البداية', t: 'datetime' }, { k: 'ends_at', label: 'تاريخ ووقت النهاية', t: 'datetime' }, { k: 'capacity', label: 'عدد المقاعد (اختياري)', t: 'number', min: 1 }, { k: 'cover_url', label: 'صورة الفعالية', t: 'image', folder: 'events', full: 1 }, { k: 'description', label: 'الوصف', t: 'textarea', rows: 7, full: 1 }, { k: 'registration_open', label: 'فتح التسجيل', t: 'bool' }, { k: 'published', label: 'منشورة في الموقع', t: 'bool' }],
    defaults: { published: true, registration_open: false },
    quick: () => [{ label: 'التسجيلات', icon: '🎟', fn: r => { location.hash = '#/event_registrations?event_id=' + r.id; } }, toggle('events', 'registration_open', 'فتح التسجيل', 'إغلاق التسجيل')]
  },
  announcements: {
    title: 'الإعلانات', single: 'إعلان', icon: '📢', group: 'المحتوى', perm: 'content', table: 'announcements', sort: ['created_at', false], search: ['title', 'content'],
    filters: [{ k: 'priority', label: 'الأولوية', options: [['high', 'عالية'], ['normal', 'عادية'], ['low', 'منخفضة']] }],
    cols: [{ k: 'title', label: 'العنوان', t: 'title' }, { k: 'priority', label: 'الأولوية', t: 'badge' }, { k: 'published', label: 'الحالة', t: 'bool', yes: 'منشور', no: 'مخفي' }, { k: 'expires_at', label: 'ينتهي', t: 'dt' }, { k: 'created_at', label: 'أُنشئ', t: 'date' }],
    form: [{ k: 'title', label: 'العنوان', t: 'text', req: 1, full: 1, max: 200 }, { k: 'content', label: 'النص', t: 'textarea', rows: 5, full: 1 }, { k: 'priority', label: 'الأولوية', t: 'select', options: [['normal', 'عادية'], ['high', 'عالية (شريط أعلى الموقع)'], ['low', 'منخفضة']] }, { k: 'expires_at', label: 'ينتهي في (اختياري)', t: 'datetime' }, { k: 'link_url', label: 'رابط التفاصيل (اختياري)', t: 'url', full: 1, ltr: 1 }, { k: 'published', label: 'منشور', t: 'bool' }],
    defaults: { priority: 'normal', published: true }, quick: () => [toggle('announcements', 'published', 'نشر', 'إخفاء')]
  },
  gallery: {
    title: 'معرض الصور', single: 'صورة', icon: '🖼', group: 'المحتوى', perm: 'content', table: 'gallery', sort: ['created_at', false], search: ['title', 'category'],
    filters: [{ k: 'published', label: 'الحالة', bool: true, options: [['true', 'ظاهرة'], ['false', 'مخفية']] }],
    cols: [{ k: 'image_url', t: 'thumb' }, { k: 'title', label: 'العنوان', t: 'title', sub: 'category' }, { k: 'event_id', label: 'الفعالية', t: 'rel', table: 'events', col: 'title' }, { k: 'sort_order', label: 'الترتيب', t: 'num' }, { k: 'published', label: 'الحالة', t: 'bool', yes: 'ظاهرة', no: 'مخفية' }],
    form: [{ k: 'image_url', label: 'الصورة', t: 'image', folder: 'gallery', req: 1, full: 1 }, { k: 'title', label: 'العنوان / الوصف', t: 'text', full: 1 }, { k: 'category', label: 'التصنيف', t: 'text' }, { k: 'event_id', label: 'الفعالية المرتبطة', t: 'rel', table: 'events', col: 'title' }, { k: 'sort_order', label: 'الترتيب', t: 'number' }, { k: 'published', label: 'ظاهرة في الموقع', t: 'bool' }],
    defaults: { published: true, sort_order: 100 }, multiUpload: true, quick: () => [toggle('gallery', 'published', 'إظهار', 'إخفاء')]
  },
  achievements: {
    title: 'الإنجازات والمبادرات', single: 'إنجاز', icon: '🏆', group: 'المحتوى', perm: 'content', table: 'achievements', sort: ['sort_order', true], search: ['title', 'description', 'year'],
    cols: [{ k: 'year', label: 'السنة', t: 'text' }, { k: 'title', label: 'العنوان', t: 'title', sub: 'description' }, { k: 'sort_order', label: 'الترتيب', t: 'num' }, { k: 'published', label: 'الحالة', t: 'bool', yes: 'منشور', no: 'مخفي' }],
    form: [{ k: 'year', label: 'السنة', t: 'text', req: 1, max: 10 }, { k: 'icon', label: 'رمز (إيموجي)', t: 'text', max: 4 }, { k: 'title', label: 'العنوان', t: 'text', req: 1, full: 1 }, { k: 'description', label: 'الوصف', t: 'textarea', rows: 4, full: 1 }, { k: 'sort_order', label: 'الترتيب', t: 'number' }, { k: 'published', label: 'منشور', t: 'bool' }],
    defaults: { published: true, sort_order: 100, year: String(new Date().getFullYear()) }, quick: () => [toggle('achievements', 'published', 'نشر', 'إخفاء')]
  },

  membership_requests: {
    title: 'طلبات العضوية', single: 'طلب', icon: '📝', group: 'الطلبات', perm: 'requests', table: 'membership_requests', sort: ['created_at', false], badge: 'pending_membership', canCreate: false,
    search: ['full_name', 'phone', 'email', 'university_id'],
    filters: [{ k: 'status', label: 'الحالة', options: reqStatus }],
    cols: [{ k: 'full_name', label: 'الاسم', t: 'title', sub: 'phone' }, { k: 'batch', label: 'الدفعة', t: 'text' }, { k: 'preferred_office_id', label: 'الأمانة المفضلة', t: 'rel', table: 'offices', col: 'name' }, { k: 'status', label: 'الحالة', t: 'badge' }, { k: 'created_at', label: 'التاريخ', t: 'date' }],
    form: [ro({ k: 'full_name', label: 'الاسم', t: 'text' }), ro({ k: 'university_id', label: 'الرقم الجامعي', t: 'text' }), ro({ k: 'phone', label: 'الهاتف', t: 'tel' }), ro({ k: 'email', label: 'البريد', t: 'email' }), ro({ k: 'batch', label: 'الدفعة', t: 'text' }), ro({ k: 'level', label: 'المستوى', t: 'text' }), ro({ k: 'preferred_office_id', label: 'الأمانة المفضلة', t: 'rel', table: 'offices', col: 'name' }), ro({ k: 'created_at', label: 'تاريخ الطلب', t: 'datetime' }), ro({ k: 'reason', label: 'سبب الانضمام', t: 'textarea', rows: 3, full: 1 }), { k: 'status', label: 'الحالة', t: 'select', options: reqStatus }, { k: 'admin_note', label: 'ملاحظة الإدارة (داخلية)', t: 'textarea', rows: 3, full: 1 }],
    bulkStatus: { field: 'status', options: reqStatus }, contactRow: true,
    quick: () => [
      { label: 'قبول وإضافة للأعضاء', icon: '✓', cls: 'ok', show: r => r.status !== 'approved', fn: async (r, c) => { const { error } = await A.sb.rpc('approve_membership_request', { p_id: r.id }); if (error) throw error; A.relReset(); A.toast('تم القبول وإضافة العضو إلى سجل الأعضاء'); c.reload(); } },
      setStatus('membership_requests', 'rejected', 'رفض', '✗', 'bad'), setStatus('membership_requests', 'pending', 'إرجاع للمراجعة', '↺', '')]
  },
  volunteer_requests: {
    title: 'طلبات التطوع', single: 'طلب', icon: '🙋', group: 'الطلبات', perm: 'requests', table: 'volunteer_requests', sort: ['created_at', false], badge: 'pending_volunteers', canCreate: false,
    search: ['full_name', 'phone', 'email', 'skills'], filters: [{ k: 'status', label: 'الحالة', options: reqStatus }],
    cols: [{ k: 'full_name', label: 'الاسم', t: 'title', sub: 'phone' }, { k: 'office_id', label: 'الأمانة', t: 'rel', table: 'offices', col: 'name' }, { k: 'skills', label: 'المهارات', t: 'text', clip: 40 }, { k: 'status', label: 'الحالة', t: 'badge' }, { k: 'created_at', label: 'التاريخ', t: 'date' }],
    form: [ro({ k: 'full_name', label: 'الاسم', t: 'text' }), ro({ k: 'phone', label: 'الهاتف', t: 'tel' }), ro({ k: 'email', label: 'البريد', t: 'email' }), ro({ k: 'batch', label: 'الدفعة', t: 'text' }), ro({ k: 'office_id', label: 'الأمانة', t: 'rel', table: 'offices', col: 'name' }), ro({ k: 'created_at', label: 'التاريخ', t: 'datetime' }), ro({ k: 'skills', label: 'المهارات', t: 'textarea', rows: 3, full: 1 }), ro({ k: 'message', label: 'الرسالة', t: 'textarea', rows: 3, full: 1 }), { k: 'status', label: 'الحالة', t: 'select', options: reqStatus }, { k: 'admin_note', label: 'ملاحظة الإدارة', t: 'textarea', rows: 2, full: 1 }],
    bulkStatus: { field: 'status', options: reqStatus }, contactRow: true,
    quick: () => [setStatus('volunteer_requests', 'approved', 'قبول', '✓', 'ok'), setStatus('volunteer_requests', 'rejected', 'رفض', '✗', 'bad'), setStatus('volunteer_requests', 'pending', 'إرجاع', '↺', '')]
  },
  suggestions: {
    title: 'المقترحات', single: 'مقترح', icon: '💡', group: 'الطلبات', perm: 'requests', table: 'suggestions', sort: ['created_at', false], badge: 'pending_suggestions', canCreate: false,
    search: ['title', 'content', 'name', 'email'], filters: [{ k: 'status', label: 'الحالة', options: reqStatus }],
    cols: [{ k: 'title', label: 'العنوان', t: 'title', sub: 'name' }, { k: 'content', label: 'التفاصيل', t: 'text', clip: 60 }, { k: 'status', label: 'الحالة', t: 'badge' }, { k: 'created_at', label: 'التاريخ', t: 'date' }],
    form: [ro({ k: 'name', label: 'الاسم', t: 'text' }), ro({ k: 'email', label: 'البريد', t: 'email' }), ro({ k: 'title', label: 'العنوان', t: 'text', full: 1 }), ro({ k: 'content', label: 'التفاصيل', t: 'textarea', rows: 5, full: 1 }), { k: 'status', label: 'الحالة', t: 'select', options: reqStatus }, { k: 'admin_reply', label: 'رد/ملاحظة الإدارة', t: 'textarea', rows: 3, full: 1 }],
    bulkStatus: { field: 'status', options: reqStatus }, contactRow: true,
    quick: () => [setStatus('suggestions', 'approved', 'اعتماد', '✓', 'ok'), setStatus('suggestions', 'rejected', 'رفض', '✗', 'bad'), setStatus('suggestions', 'pending', 'إرجاع', '↺', '')]
  },
  contact_messages: {
    title: 'رسائل التواصل', single: 'رسالة', icon: '✉️', group: 'الطلبات', perm: 'requests', table: 'contact_messages', sort: ['created_at', false], badge: 'unread_messages', canCreate: false,
    search: ['name', 'email', 'phone', 'message'],
    filters: [{ k: 'status', label: 'الحالة', options: msgStatus }, { k: 'message_type', label: 'النوع', options: [['استفسار', 'استفسار'], ['مقترح', 'مقترح'], ['شكوى', 'شكوى'], ['تعاون', 'تعاون'], ['أخرى', 'أخرى']] }],
    cols: [{ k: 'name', label: 'المرسل', t: 'title', sub: 'email' }, { k: 'message_type', label: 'النوع', t: 'text' }, { k: 'message', label: 'الرسالة', t: 'text', clip: 60 }, { k: 'status', label: 'الحالة', t: 'badge' }, { k: 'created_at', label: 'التاريخ', t: 'dt' }],
    form: [ro({ k: 'name', label: 'الاسم', t: 'text' }), ro({ k: 'email', label: 'البريد', t: 'email' }), ro({ k: 'phone', label: 'الهاتف', t: 'tel' }), ro({ k: 'message_type', label: 'النوع', t: 'text' }), ro({ k: 'message', label: 'الرسالة', t: 'textarea', rows: 6, full: 1 }), { k: 'status', label: 'الحالة', t: 'select', options: msgStatus }],
    bulkStatus: { field: 'status', options: msgStatus.slice(1) }, contactRow: true, openMarksRead: true,
    quick: () => [setStatus('contact_messages', 'read', 'تمت القراءة', '👁', ''), setStatus('contact_messages', 'replied', 'تم الرد', '✓', 'ok'), setStatus('contact_messages', 'archived', 'أرشفة', '🗄', '')]
  },
  event_registrations: {
    title: 'تسجيلات الفعاليات', single: 'تسجيل', icon: '🎟', group: 'الطلبات', perm: 'any', table: 'event_registrations', sort: ['created_at', false],
    search: ['full_name', 'phone', 'email', 'university_id'],
    filters: [{ k: 'event_id', label: 'الفعالية', rel: { table: 'events', col: 'title' } }, { k: 'status', label: 'الحالة', options: regStatus }],
    cols: [{ k: 'full_name', label: 'الاسم', t: 'title', sub: 'phone' }, { k: 'event_id', label: 'الفعالية', t: 'rel', table: 'events', col: 'title' }, { k: 'university_id', label: 'الرقم الجامعي', t: 'text' }, { k: 'status', label: 'الحالة', t: 'badge' }, { k: 'created_at', label: 'التاريخ', t: 'dt' }],
    form: [{ k: 'event_id', label: 'الفعالية', t: 'rel', table: 'events', col: 'title', req: 1, full: 1 }, { k: 'full_name', label: 'الاسم', t: 'text', req: 1 }, { k: 'phone', label: 'الهاتف', t: 'tel' }, { k: 'university_id', label: 'الرقم الجامعي', t: 'text' }, { k: 'email', label: 'البريد', t: 'email' }, { k: 'status', label: 'الحالة', t: 'select', options: regStatus }],
    defaults: { status: 'confirmed' }, bulkStatus: { field: 'status', options: regStatus }, contactRow: true
  },

  members: {
    title: 'سجل الأعضاء', single: 'عضو', icon: '👥', group: 'الرابطة', perm: 'requests', table: 'members', sort: ['created_at', false],
    search: ['full_name', 'phone', 'email', 'university_id', 'batch'],
    filters: [{ k: 'status', label: 'الحالة', options: memberStatus }, { k: 'office_id', label: 'الأمانة', rel: { table: 'offices', col: 'name' } }],
    cols: [{ k: 'photo_url', t: 'thumb', round: 1 }, { k: 'full_name', label: 'الاسم', t: 'title', sub: 'university_id' }, { k: 'batch', label: 'الدفعة', t: 'text' }, { k: 'office_id', label: 'الأمانة', t: 'rel', table: 'offices', col: 'name' }, { k: 'phone', label: 'الهاتف', t: 'text', ltr: 1 }, { k: 'status', label: 'الحالة', t: 'badge' }],
    form: [{ k: 'full_name', label: 'الاسم الكامل', t: 'text', req: 1, full: 1 }, { k: 'university_id', label: 'الرقم الجامعي', t: 'text', ltr: 1 }, { k: 'phone', label: 'الهاتف', t: 'tel' }, { k: 'email', label: 'البريد', t: 'email' }, { k: 'batch', label: 'الدفعة', t: 'text' }, { k: 'level', label: 'المستوى', t: 'text' }, { k: 'office_id', label: 'الأمانة', t: 'rel', table: 'offices', col: 'name' }, { k: 'status', label: 'الحالة', t: 'select', options: memberStatus }, { k: 'joined_at', label: 'تاريخ الانضمام', t: 'date' }, { k: 'photo_url', label: 'الصورة', t: 'image', folder: 'members' }, { k: 'notes', label: 'ملاحظات', t: 'textarea', rows: 3, full: 1 }],
    defaults: { status: 'active' }, importer: true, contactRow: true,
    bulkStatus: { field: 'status', options: memberStatus }
  },
  leaders: {
    title: 'القيادة (تظهر بالموقع)', single: 'قائد', icon: '🎖', group: 'الرابطة', perm: 'leadership', table: 'leaders', sort: ['sort_order', true], search: ['name', 'position', 'batch'],
    filters: [{ k: 'category', label: 'الفئة', options: [['executive', 'مكتب تنفيذي'], ['secretary', 'أمين أمانة']] }],
    cols: [{ k: 'photo_url', t: 'thumb', round: 1 }, { k: 'name', label: 'الاسم', t: 'title', sub: 'batch' }, { k: 'position', label: 'المنصب', t: 'text' }, { k: 'category', label: 'الفئة', t: 'badge' }, { k: 'sort_order', label: 'الترتيب', t: 'num' }, { k: 'status', label: 'الظهور', t: 'bool', yes: 'ظاهر', no: 'مخفي' }],
    form: [{ k: 'name', label: 'الاسم', t: 'text', req: 1, full: 1 }, { k: 'position', label: 'المنصب', t: 'text', req: 1 }, { k: 'batch', label: 'الدفعة', t: 'text' }, { k: 'category', label: 'الفئة', t: 'select', options: [['executive', 'المكتب التنفيذي (الرئيس/النائب/الأمين العام)'], ['secretary', 'أمين أمانة']] }, { k: 'office_id', label: 'الأمانة التي يقودها', t: 'rel', table: 'offices', col: 'name' }, { k: 'icon', label: 'رمز (إيموجي)', t: 'text', max: 4 }, { k: 'photo_url', label: 'الصورة الشخصية', t: 'image', folder: 'leaders', full: 1 }, { k: 'bio', label: 'نبذة (اختياري)', t: 'textarea', rows: 3, full: 1 }, { k: 'sort_order', label: 'الترتيب (الأصغر أولاً)', t: 'number' }, { k: 'status', label: 'ظاهر في الموقع', t: 'bool' }],
    defaults: { category: 'secretary', sort_order: 100, status: true }, quick: () => [toggle('leaders', 'status', 'إظهار', 'إخفاء')]
  },
  offices: {
    title: 'الأمانات والمكاتب', single: 'أمانة', icon: '🏛', group: 'الرابطة', perm: 'leadership', table: 'offices', sort: ['sort_order', true], search: ['name', 'description'],
    cols: [{ k: 'icon', label: '', t: 'text' }, { k: 'name', label: 'الاسم', t: 'title', sub: 'description' }, { k: 'sort_order', label: 'الترتيب', t: 'num' }, { k: 'show_on_site', label: 'بالموقع', t: 'bool', yes: 'ظاهرة', no: 'مخفية' }, { k: 'status', label: 'الحالة', t: 'bool', yes: 'نشطة', no: 'معطلة' }],
    form: [{ k: 'name', label: 'اسم الأمانة', t: 'text', req: 1, full: 1 }, { k: 'icon', label: 'رمز (إيموجي)', t: 'text', max: 4 }, { k: 'sort_order', label: 'الترتيب', t: 'number' }, { k: 'description', label: 'الوصف', t: 'textarea', rows: 3, full: 1 }, { k: 'contact_email', label: 'بريد الأمانة', t: 'email' }, { k: 'show_on_site', label: 'تظهر في الموقع', t: 'bool' }, { k: 'status', label: 'نشطة', t: 'bool' }],
    defaults: { status: true, show_on_site: true, sort_order: 100 }
  },
  office_members: {
    title: 'أعضاء الأمانات', single: 'تعيين', icon: '🧩', group: 'الرابطة', perm: 'requests', table: 'office_members', sort: ['created_at', false], noSearch: true,
    filters: [{ k: 'office_id', label: 'الأمانة', rel: { table: 'offices', col: 'name' } }],
    cols: [{ k: 'member_id', label: 'العضو', t: 'rel', table: 'members', col: 'full_name' }, { k: 'office_id', label: 'الأمانة', t: 'rel', table: 'offices', col: 'name' }, { k: 'position', label: 'المنصب', t: 'text' }, { k: 'start_date', label: 'من', t: 'date' }, { k: 'status', label: 'الحالة', t: 'bool', yes: 'نشط', no: 'منتهٍ' }],
    form: [{ k: 'office_id', label: 'الأمانة', t: 'rel', table: 'offices', col: 'name', req: 1 }, { k: 'member_id', label: 'العضو', t: 'rel', table: 'members', col: 'full_name', req: 1 }, { k: 'position', label: 'المنصب', t: 'text', req: 1 }, { k: 'start_date', label: 'من', t: 'date' }, { k: 'end_date', label: 'إلى', t: 'date' }, { k: 'status', label: 'نشط', t: 'bool' }],
    defaults: { status: true, position: 'عضو المكتب' }
  }
};
A.NAV_ORDER = ['المحتوى', 'الطلبات', 'الرابطة'];
})();
