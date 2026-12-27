/**
 * لوحة تحكم المتجر — إدارة كاملة للمنتجات والأسعار والإعدادات
 * تُحفظ التعديلات تلقائياً كمسودة في المتصفح، ويتم تنزيل store-data.js للنشر.
 */
(() => {
  'use strict';

  const DRAFT_KEY = 'appstore_admin_draft_v1';
  const DEFAULT_SETTINGS = {
    storeName: 'متجر التطبيقات',
    tagline: 'متجرك الرقمي الموثوق',
    currency: 'ر.س',
    couponCode: 'SMART10',
    couponRate: 10,
    email: 'support@appstore.example',
    whatsapp: ''
  };
  const BADGE_TYPES = ['hot', 'sale', 'new', 'top'];
  const EMOJIS = ['👻', '💜', '🎯', '🎮', '🪖', '🛡️', '👑', '📱', '🤖', '🪟', '💳', '🎁', '✨', '🎧', '🔥', '⭐', '📺', '🎬', '☁️', '🎵', '🚀', '📦'];

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const clone = (obj) => JSON.parse(JSON.stringify(obj));
  const fmtNumber = (n) => Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 });
  const escapeHTML = (str) => String(str ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  // ----------------------------
  // الحالة
  // ----------------------------
  const state = {
    base: null,
    data: null,
    editingId: null,
    search: '',
    visibilityFilter: 'all'
  };

  const isHiddenFlag = (val) => val === true || val === 'true' || val === 1;

  // ----------------------------
  // تطبيع البيانات
  // ----------------------------
  function normalizeStoreData(raw) {
    const data = raw && typeof raw === 'object' ? raw : {};
    const srcSettings = data.settings && typeof data.settings === 'object' ? data.settings : {};
    const settings = Object.assign({}, DEFAULT_SETTINGS, srcSettings);
    settings.storeName = String(settings.storeName || '').trim() || DEFAULT_SETTINGS.storeName;
    settings.tagline = String(settings.tagline || '').trim();
    settings.currency = String(settings.currency || '').trim() || 'ر.س';
    settings.couponCode = String(settings.couponCode || '').trim().toUpperCase() || DEFAULT_SETTINGS.couponCode;
    const rate = Number(settings.couponRate);
    settings.couponRate = Number.isFinite(rate) ? Math.max(0, Math.min(100, rate)) : 10;
    settings.email = String(settings.email || '').trim();
    settings.whatsapp = String(settings.whatsapp || '').replace(/\D+/g, '');

    const seenCats = new Set();
    const categories = (Array.isArray(data.categories) ? data.categories : [])
      .filter(c => c && c.id)
      .map(c => ({
        id: String(c.id).trim(),
        name: String(c.name || c.id).trim(),
        icon: String(c.icon || '📦').trim() || '📦',
        desc: String(c.desc || '').trim(),
        grad: String(c.grad || 'linear-gradient(135deg,#6d28d9,#8b5cf6)'),
        hidden: isHiddenFlag(c.hidden)
      }))
      .filter(c => { if (seenCats.has(c.id)) return false; seenCats.add(c.id); return true; });

    const seenProducts = new Set();
    const products = (Array.isArray(data.products) ? data.products : [])
      .filter(p => p && p.id && p.name)
      .map(p => {
        const old = Number(p.oldPrice);
        return {
          id: String(p.id).trim(),
          name: String(p.name).trim(),
          category: String(p.category || '').trim(),
          price: Math.max(0, Number(p.price) || 0),
          oldPrice: (p.oldPrice !== null && p.oldPrice !== undefined && p.oldPrice !== '' && Number.isFinite(old) && old > 0) ? old : null,
          rating: Math.max(0, Math.min(5, Number(p.rating) || 0)),
          sold: (p.sold !== undefined && p.sold !== null) ? String(p.sold).trim() : '',
          badge: String(p.badge || '').trim(),
          badgeType: BADGE_TYPES.includes(p.badgeType) ? p.badgeType : 'new',
          icon: String(p.icon || '📦').trim() || '📦',
          grad: String(p.grad || 'linear-gradient(135deg,#6d28d9,#8b5cf6)'),
          desc: String(p.desc || '').trim(),
          features: Array.isArray(p.features) ? p.features.map(f => String(f).trim()).filter(Boolean) : [],
          tags: Array.isArray(p.tags) ? p.tags.map(t => String(t).trim()).filter(Boolean) : [],
          hidden: isHiddenFlag(p.hidden)
        };
      })
      .filter(p => { if (seenProducts.has(p.id)) return false; seenProducts.add(p.id); return true; });

    return { settings, categories, products };
  }

  // لا نكتب hidden:false في store-data.js حتى يبقى الملف نظيفاً ومتوافقاً مع النسخ السابقة
  function compactStoreData(data) {
    const clean = normalizeStoreData(data);
    clean.categories.forEach(c => { if (!c.hidden) delete c.hidden; });
    clean.products.forEach(p => { if (!p.hidden) delete p.hidden; });
    return clean;
  }

  // هل المنتج مخفي في المتجر (بسبب نفسه أو بسبب تصنيفه)؟
  function isHiddenCategory(catId) {
    const cat = state.data.categories.find(c => c.id === catId);
    return !!(cat && cat.hidden);
  }
  function isProductHiddenInStore(p) {
    return p.hidden === true || isHiddenCategory(p.category);
  }

  // ----------------------------
  // أدوات التدرجات
  // ----------------------------
  function toHex6(c) {
    let s = String(c || '').trim().toLowerCase();
    if (s.length === 4) s = '#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3];
    if (s.length === 9) s = s.slice(0, 7);
    if (!/^#[0-9a-f]{6}$/.test(s)) return null;
    return s;
  }
  function parseGradient(grad) {
    const found = String(grad || '').match(/#[0-9a-fA-F]{3,8}/g) || [];
    const c1 = toHex6(found[0]) || '#6d28d9';
    const c2 = toHex6(found[1]) || '#8b5cf6';
    return [c1, c2];
  }
  function makeGradient(c1, c2) {
    return `linear-gradient(135deg,${toHex6(c1) || '#6d28d9'},${toHex6(c2) || '#8b5cf6'})`;
  }

  // ----------------------------
  // المسودة والتخزين
  // ----------------------------
  let savedTimer = null;
  function markSaved() {
    const el = $('#saveState');
    if (!el) return;
    el.textContent = 'تم الحفظ في المسودة ✓';
    el.classList.add('show');
    clearTimeout(savedTimer);
    savedTimer = setTimeout(() => el.classList.remove('show'), 1800);
  }
  function loadDraft() {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return null;
      const d = JSON.parse(raw);
      return d && Array.isArray(d.products) ? d : null;
    } catch { return null; }
  }
  function saveDraft() {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(state.data));
      markSaved();
    } catch { /* التخزين المحلي غير متاح */ }
  }

  // ----------------------------
  // توست
  // ----------------------------
  function showToast(message, type = 'info', duration = 3000) {
    const wrap = $('#adminToast');
    if (!wrap) return;
    const el = document.createElement('div');
    el.className = `admin-toast ${type}`;
    el.textContent = message;
    wrap.appendChild(el);
    setTimeout(() => {
      el.classList.add('out');
      setTimeout(() => el.remove(), 280);
    }, duration);
  }

  // ----------------------------
  // التبويبات
  // ----------------------------
  function switchTab(name) {
    $$('.tab').forEach(t => {
      const active = t.dataset.tab === name;
      t.classList.toggle('active', active);
      t.setAttribute('aria-selected', String(active));
    });
    $$('.panel[data-panel]').forEach(p => { p.hidden = p.dataset.panel !== name; });
    if (name === 'cert') onCertTabShow();
  }

  // ----------------------------
  // تبويب «الشهادة» — إدارة شهادة التوقيع المحفوظة على الخادم المحلي
  // ----------------------------
  const CERT_TIMEOUT_MS = 5000;
  const CERT_LIMITS_MB = { p12: 10, prov: 2 };
  const certState = {
    loaded: false,
    loading: false,
    online: false,
    remoteBlocked: false,
    configured: false,
    expired: false,
    zsign: true,
    data: null,
    p12File: null,
    provFile: null,
    busy: false
  };

  function fmtBytes(bytes) {
    if (bytes === null || bytes === undefined || !Number.isFinite(Number(bytes))) return '';
    let n = Number(bytes);
    const units = ['B', 'KB', 'MB', 'GB'];
    let i = 0;
    while (n >= 1024 && i < units.length - 1) { n /= 1024; i++; }
    return `${i === 0 ? n : n.toFixed(n >= 10 ? 1 : 2)} ${units[i]}`;
  }

  function fmtCertDate(value, withTime) {
    if (!value) return '—';
    const d = new Date(value);
    if (!Number.isFinite(d.getTime())) return String(value);
    try {
      return d.toLocaleString('ar-EG', withTime
        ? { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }
        : { year: 'numeric', month: 'long', day: 'numeric' });
    } catch {
      return d.toLocaleString();
    }
  }

  function setCertNotice(selector, show) {
    const el = $(selector);
    if (el) el.hidden = !show;
  }
  function showCertError(message) {
    const box = $('#certError');
    if (!box) return;
    box.textContent = message;
    box.hidden = false;
  }
  function clearCertError() {
    const box = $('#certError');
    if (!box) return;
    box.textContent = '';
    box.hidden = true;
  }

  function applyCertData(data) {
    certState.data = data && typeof data === 'object' ? data : null;
    certState.configured = !!(certState.data && certState.data.configured);
    certState.expired = !!(certState.data && certState.data.expired);
    certState.zsign = !certState.data || certState.data.zsign !== false;
  }

  function certFormBlockedReason() {
    if (certState.remoteBlocked) return 'remote';
    if (!certState.online) return 'offline';
    if (certState.zsign === false) return 'zsign';
    return '';
  }

  function updateCertFormUI() {
    const p12Btn = $('#certP12Btn');
    const provBtn = $('#certProvBtn');
    const p12Input = $('#certP12Input');
    const provInput = $('#certProvInput');
    const pass = $('#certPassword');
    const toggle = $('#certPassToggle');
    const saveBtn = $('#certSaveBtn');
    const hint = $('#certSaveHint');
    const blockedReason = certFormBlockedReason();
    const blocked = !!blockedReason || certState.loading || certState.busy;

    [p12Btn, provBtn, p12Input, provInput, pass, toggle].forEach(el => {
      if (el) el.disabled = blocked;
    });
    if (saveBtn) {
      const ready = !blocked && !!certState.p12File && !!certState.provFile && !!(pass && pass.value.trim());
      saveBtn.disabled = !ready;
      if (!certState.busy) saveBtn.textContent = certState.configured ? 'استبدال الشهادة المحفوظة' : 'حفظ الشهادة';
      saveBtn.setAttribute('aria-busy', String(certState.busy));
    }

    const p12Box = $('#certP12Box');
    const p12Name = $('#certP12Name');
    if (p12Box) p12Box.classList.toggle('has-file', !!certState.p12File);
    if (p12Name) {
      p12Name.textContent = certState.p12File
        ? `${certState.p12File.name} (${fmtBytes(certState.p12File.size)})`
        : 'لم يُختر ملف (.p12)';
    }
    const provBox = $('#certProvBox');
    const provName = $('#certProvName');
    if (provBox) provBox.classList.toggle('has-file', !!certState.provFile);
    if (provName) {
      provName.textContent = certState.provFile
        ? `${certState.provFile.name} (${fmtBytes(certState.provFile.size)})`
        : 'لم يُختر ملف (.mobileprovision)';
    }

    if (hint) {
      let text = '';
      if (certState.busy) text = 'جارٍ حفظ الشهادة على الخادم... لا تغلق الصفحة.';
      else if (certState.loading) text = 'جارٍ فحص حالة الخادم...';
      else if (blockedReason === 'remote') text = 'افتح اللوحة من نفس الجهاز الذي يشغّل الخادم (127.0.0.1) لإدارة الشهادة.';
      else if (blockedReason === 'offline') text = 'شغّل start-store.bat ثم أعد فتح اللوحة من http://127.0.0.1:8787/admin.html.';
      else if (blockedReason === 'zsign') text = 'أصلح مشكلة zsign أولاً ثم اضغط «تحديث الحالة».';
      else if (!certState.p12File || !certState.provFile) text = 'اختر ملفي الشهادة (P12 و .mobileprovision) أولاً.';
      else if (!pass || !pass.value.trim()) text = 'أدخل كلمة مرور شهادة P12.';
      else text = certState.configured ? 'جاهز — سيتم استبدال الشهادة المحفوظة بعد التحقق من الملفات.' : 'جاهز للحفظ — ستُفعّل خدمة التثبيت للزوار فوراً.';
      hint.textContent = text;
    }
  }

  function renderCertStatus() {
    const card = $('#certStatusCard');
    const badge = $('#certStatusBadge');
    const desc = $('#certStatusDesc');
    const details = $('#certDetails');
    const delBtn = $('#certDeleteBtn');
    const d = certState.data;
    const onlineOk = certState.online && !certState.remoteBlocked;

    setCertNotice('#certOfflineNotice', certState.loaded && !certState.loading && !certState.online && !certState.remoteBlocked);
    setCertNotice('#certRemoteNotice', certState.remoteBlocked);
    setCertNotice('#certZsignNotice', onlineOk && certState.zsign === false);

    let badgeText = 'بانتظار الفحص';
    let badgeClass = '';
    let cardClass = '';
    let descText = 'اضغط «تحديث الحالة» للتحقق من شهادة التوقيع على الخادم.';
    let showDetails = false;
    let showDelete = false;

    if (certState.loading) {
      badgeText = 'جارٍ الفحص...';
      descText = 'جارٍ التحقق من خادم التوقيع المحلي...';
    } else if (certState.remoteBlocked) {
      badgeText = 'محلي فقط';
      badgeClass = 'local';
      descText = 'لوحة التحكم مفتوحة عبر عنوان الشبكة، لذلك رفض الخادم طلب إدارة الشهادة. افتح http://127.0.0.1:8787/admin.html من الجهاز الذي يشغّل الخادم لإضافة الشهادة أو حذفها.';
    } else if (!certState.online) {
      badgeText = 'الخادم غير متصل';
      badgeClass = 'offline';
      descText = certState.loaded
        ? 'تعذّر الوصول إلى خادم التوقيع المحلي. شغّل start-store.bat وافتح هذه اللوحة من http://127.0.0.1:8787/admin.html ثم أعد المحاولة. (فتح admin.html مباشرة كملف لا يمكنه حفظ الشهادة.)'
        : descText;
    } else if (!certState.configured) {
      badgeText = 'غير مهيأة';
      badgeClass = 'missing';
      cardClass = 'missing';
      descText = 'لم تُضف شهادة توقيع بعد. أضف ملف P12 وملف .mobileprovision وكلمة المرور من النموذج المجاور، وبعد حفظها يستطيع الزوار تثبيت التطبيقات فوراً عبر أيقونة التثبيت.';
    } else if (certState.expired) {
      badgeText = 'منتهية الصلاحية';
      badgeClass = 'expired';
      cardClass = 'expired';
      descText = 'ملف التعريف المحفوظ انتهى تاريخ صلاحيته، لذا أُوقفت خدمة التثبيت للزوار. أنشئ ملف تعريف جديداً من Apple Developer ثم استبدل الشهادة من النموذج المجاور.';
      showDetails = true;
      showDelete = true;
    } else {
      badgeText = 'مهيأة وتعمل';
      badgeClass = 'ok';
      cardClass = 'ok';
      descText = 'الشهادة محفوظة على الخادم وجاهزة. يستطيع الزوار الآن اختيار ملف IPA من أيقونة «تثبيت التطبيق» وسيوقّعه المتجر تلقائياً بها دون رؤية أي بيانات عن الشهادة.';
      showDetails = true;
      showDelete = true;
    }

    if (onlineOk && certState.configured && certState.zsign === false) {
      descText += ' تنبيه: أداة zsign غير متوفرة حالياً على الخادم، لذلك لن يعمل التوقيع رغم وجود الشهادة.';
    }

    if (card) {
      card.classList.remove('ok', 'expired', 'missing');
      if (cardClass) card.classList.add(cardClass);
    }
    if (badge) {
      badge.textContent = badgeText;
      badge.className = 'cert-badge' + (badgeClass ? ' ' + badgeClass : '');
    }
    if (desc) desc.textContent = descText;
    if (details) details.hidden = !showDetails;
    if (delBtn) delBtn.hidden = !showDelete;

    if (showDetails && d) {
      const profileName = $('#certProfileName');
      const teamId = $('#certTeamId');
      const expiresAt = $('#certExpiresAt');
      const p12Info = $('#certP12Info');
      const provInfo = $('#certProvInfo');
      const updatedAt = $('#certUpdatedAt');
      if (profileName) profileName.textContent = d.profileName || '—';
      if (teamId) teamId.textContent = d.teamId || '—';
      if (expiresAt) {
        expiresAt.textContent = d.expiresAt ? fmtCertDate(d.expiresAt, false) : '—';
        expiresAt.classList.toggle('cert-dd-warn', !!d.expired);
        expiresAt.title = d.expiresAt || '';
      }
      if (p12Info) p12Info.textContent = `${d.p12Name || 'cert.p12'}${d.p12Size ? ' (' + fmtBytes(d.p12Size) + ')' : ''}`;
      if (provInfo) provInfo.textContent = `${d.provName || 'profile.mobileprovision'}${d.provSize ? ' (' + fmtBytes(d.provSize) + ')' : ''}`;
      if (updatedAt) updatedAt.textContent = d.updatedAt || d.createdAt ? fmtCertDate(d.updatedAt || d.createdAt, true) : '—';
    }

    updateCertFormUI();
  }

  async function fetchCertStatus() {
    if (!/^https?:$/.test(location.protocol)) return { ok: false, reason: 'offline' };
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), CERT_TIMEOUT_MS);
    try {
      const res = await fetch('api/cert', { cache: 'no-store', signal: ctrl.signal, headers: { Accept: 'application/json' } });
      let data = null;
      try { data = await res.json(); } catch { data = null; }
      if (res.ok && data && data.ok) return { ok: true, data };
      if (res.status === 403 && data && data.code === 'LOCAL_ONLY') return { ok: false, reason: 'remote' };
      return { ok: false, reason: 'error', message: (data && data.message) || `تعذّر جلب حالة الشهادة (${res.status}).` };
    } catch {
      return { ok: false, reason: 'offline' };
    } finally {
      clearTimeout(timer);
    }
  }

  async function refreshCertStatus() {
    if (certState.loading || certState.busy) return;
    certState.loading = true;
    clearCertError();
    renderCertStatus();
    const result = await fetchCertStatus();
    certState.loading = false;
    certState.loaded = true;
    if (result.ok) {
      certState.online = true;
      certState.remoteBlocked = false;
      applyCertData(result.data);
    } else {
      certState.online = false;
      certState.remoteBlocked = result.reason === 'remote';
      applyCertData(null);
      if (result.reason === 'error' && result.message) showCertError(result.message);
    }
    renderCertStatus();
  }

  function onCertTabShow() {
    if (certState.busy) return;
    refreshCertStatus();
  }

  function setCertPassVisible(visible) {
    const pass = $('#certPassword');
    const toggle = $('#certPassToggle');
    if (pass) pass.type = visible ? 'text' : 'password';
    if (toggle) {
      toggle.setAttribute('aria-pressed', String(visible));
      toggle.setAttribute('aria-label', visible ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور');
      toggle.textContent = visible ? '🙈' : '👁️';
    }
  }

  function resetCertPickInputs() {
    ['#certP12Input', '#certProvInput'].forEach(sel => {
      const el = $(sel);
      if (el) el.value = '';
    });
  }

  function handleCertPick(kind, file) {
    clearCertError();
    if (!file) return;
    const name = String(file.name || '');
    const isP12 = kind === 'p12';
    const wantExt = isP12 ? '.p12' : '.mobileprovision';
    if (!name.toLowerCase().endsWith(wantExt)) {
      showCertError(isP12
        ? 'صيغة ملف الشهادة يجب أن تكون .p12. صدّر الشهادة من Keychain بصيغة P12.'
        : 'صيغة ملف التعريف يجب أن تكون .mobileprovision. نزّله من Apple Developer بهذه الصيغة.');
      return;
    }
    const maxMb = CERT_LIMITS_MB[kind] || 10;
    if (file.size > maxMb * 1024 * 1024) {
      showCertError(`حجم الملف يتجاوز الحد المسموح (${maxMb} ميجابايت).`);
      return;
    }
    if (file.size <= 0) {
      showCertError('الملف المختار فارغ.');
      return;
    }
    if (isP12) certState.p12File = file;
    else certState.provFile = file;
    updateCertFormUI();
  }

  function uploadCertFile(kind, file) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', 'api/upload?kind=' + encodeURIComponent(kind) + '&name=' + encodeURIComponent(file.name));
      xhr.setRequestHeader('Content-Type', 'application/octet-stream');
      xhr.responseType = 'json';
      xhr.timeout = 120000;
      xhr.onload = () => {
        const data = xhr.response;
        if (xhr.status >= 200 && xhr.status < 300 && data && data.ok) {
          resolve(data);
          return;
        }
        const msg = (data && data.message)
          || (kind === 'p12' ? 'تعذّر رفع ملف الشهادة (P12).' : 'تعذّر رفع ملف التعريف (.mobileprovision).');
        reject(new Error(msg));
      };
      xhr.onerror = () => reject(new Error('تعذّر الاتصال بخادم التوقيع أثناء رفع الملف. تأكد أن start-store.bat ما زال يعمل.'));
      xhr.ontimeout = () => reject(new Error('انتهت مهلة رفع الملف. تحقق من حجم الملف واتصالك بالخادم ثم أعد المحاولة.'));
      xhr.onabort = () => reject(new Error('تم إلغاء رفع الملف.'));
      xhr.send(file);
    });
  }

  async function postCert(payload) {
    let res;
    try {
      res = await fetch('api/cert', {
        method: 'POST',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload)
      });
    } catch {
      throw new Error('تعذّر الاتصال بخادم التوقيع. تأكد أن start-store.bat ما زال يعمل ثم أعد المحاولة.');
    }
    let data = null;
    try { data = await res.json(); } catch { data = null; }
    if (!res.ok || !data || data.ok === false) {
      throw new Error((data && data.message) || `تعذّر حفظ الشهادة (${res.status}).`);
    }
    return data;
  }

  async function saveCert() {
    if (certState.loading || certState.busy) return;
    clearCertError();
    const passEl = $('#certPassword');
    const password = passEl ? passEl.value : '';
    const blockedReason = certFormBlockedReason();
    if (blockedReason === 'remote') {
      showCertError('إدارة الشهادة مسموحة فقط من الجهاز الذي يشغّل الخادم. افتح http://127.0.0.1:8787/admin.html.');
      return;
    }
    if (blockedReason === 'offline') {
      showCertError('خادم التوقيع غير متصل. شغّل start-store.bat ثم افتح اللوحة من http://127.0.0.1:8787/admin.html.');
      return;
    }
    if (blockedReason === 'zsign') {
      showCertError('أداة zsign غير متوفرة على الخادم، لذا لا يمكن حفظ الشهادة الآن. تأكد من وجود signer/zsign.exe وأعد تشغيل الخادم.');
      return;
    }
    if (!certState.p12File) {
      showCertError('اختر ملف الشهادة (P12) أولاً.');
      return;
    }
    if (!certState.provFile) {
      showCertError('اختر ملف التعريف (.mobileprovision) أولاً.');
      return;
    }
    if (!password.trim()) {
      showCertError('أدخل كلمة مرور شهادة P12.');
      if (passEl) passEl.focus();
      return;
    }

    certState.busy = true;
    const saveBtn = $('#certSaveBtn');
    try {
      updateCertFormUI();
      if (saveBtn) saveBtn.textContent = 'جارٍ رفع ملف الشهادة...';
      const p12Up = await uploadCertFile('p12', certState.p12File);
      if (saveBtn) saveBtn.textContent = 'جارٍ رفع ملف التعريف...';
      const provUp = await uploadCertFile('prov', certState.provFile);
      if (saveBtn) saveBtn.textContent = 'جارٍ حفظ الشهادة...';
      const data = await postCert({ p12Id: p12Up.id, provId: provUp.id, password });

      certState.loading = false;
      certState.loaded = true;
      certState.online = true;
      certState.remoteBlocked = false;
      applyCertData(data);
      certState.p12File = null;
      certState.provFile = null;
      resetCertPickInputs();
      if (passEl) passEl.value = '';
      setCertPassVisible(false);
      clearCertError();
      if (data.warning) showToast(data.warning, 'info', 6000);
      else showToast('تم حفظ شهادة التوقيع ✓ — يستطيع الزوار الآن تثبيت التطبيقات', 'success', 4500);
    } catch (err) {
      const message = (err && err.message) || 'تعذّر حفظ الشهادة. حاول مجدداً.';
      showCertError(message);
      showToast('تعذّر حفظ الشهادة', 'error');
    } finally {
      certState.busy = false;
      renderCertStatus();
    }
  }

  async function deleteCert() {
    if (certState.loading || certState.busy) return;
    clearCertError();
    const blockedReason = certFormBlockedReason();
    if (blockedReason === 'remote' || blockedReason === 'offline') {
      showCertError(blockedReason === 'remote'
        ? 'حذف الشهادة مسموح فقط من الجهاز الذي يشغّل الخادم (http://127.0.0.1:8787/admin.html).'
        : 'خادم التوقيع غير متصل. شغّل start-store.bat ثم أعد المحاولة.');
      return;
    }
    if (!window.confirm('هل تريد حذف شهادة التوقيع المحفوظة؟ لن يستطيع الزوار تثبيت التطبيقات حتى تضيف شهادة جديدة.')) return;

    certState.busy = true;
    const delBtn = $('#certDeleteBtn');
    const oldLabel = delBtn ? delBtn.textContent : '';
    if (delBtn) {
      delBtn.disabled = true;
      delBtn.textContent = 'جارٍ الحذف...';
    }
    updateCertFormUI();
    try {
      let res;
      try {
        res = await fetch('api/cert', { method: 'DELETE', cache: 'no-store', headers: { Accept: 'application/json' } });
      } catch {
        throw new Error('تعذّر الاتصال بخادم التوقيع. تأكد أن start-store.bat ما زال يعمل ثم أعد المحاولة.');
      }
      let data = null;
      try { data = await res.json(); } catch { data = null; }
      if (!res.ok || !data || data.ok === false) {
        throw new Error((data && data.message) || `تعذّر حذف الشهادة (${res.status}).`);
      }
      certState.data = null;
      certState.configured = false;
      certState.expired = false;
      if (typeof data.zsign === 'boolean') certState.zsign = data.zsign;
      setCertPassVisible(false);
      showToast('تم حذف شهادة التوقيع المحفوظة', 'success');
    } catch (err) {
      const message = (err && err.message) || 'تعذّر حذف الشهادة. حاول مجدداً.';
      showCertError(message);
      showToast('تعذّر حذف الشهادة', 'error');
    } finally {
      certState.busy = false;
      if (delBtn) {
        delBtn.disabled = false;
        delBtn.textContent = oldLabel || '🗑️ حذف الشهادة المحفوظة';
      }
      renderCertStatus();
    }
  }

  function initCertTab() {
    if (!$('#certForm')) return;
    $('#certRefreshBtn')?.addEventListener('click', () => refreshCertStatus());
    $('#certP12Btn')?.addEventListener('click', () => {
      if (certFormBlockedReason() || certState.loading || certState.busy) return;
      $('#certP12Input')?.click();
    });
    $('#certProvBtn')?.addEventListener('click', () => {
      if (certFormBlockedReason() || certState.loading || certState.busy) return;
      $('#certProvInput')?.click();
    });
    $('#certP12Input')?.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (file) handleCertPick('p12', file);
    });
    $('#certProvInput')?.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (file) handleCertPick('prov', file);
    });
    $('#certPassword')?.addEventListener('input', () => {
      if (!$('#certError')?.hidden) clearCertError();
      updateCertFormUI();
    });
    $('#certPassToggle')?.addEventListener('click', () => {
      const toggle = $('#certPassToggle');
      if (!toggle || toggle.disabled) return;
      const currentlyVisible = toggle.getAttribute('aria-pressed') === 'true';
      setCertPassVisible(!currentlyVisible);
      const pass = $('#certPassword');
      if (pass && !pass.disabled) pass.focus();
    });
    $('#certForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      saveCert();
    });
    $('#certDeleteBtn')?.addEventListener('click', () => deleteCert());
    renderCertStatus();
  }

  // ----------------------------
  // العرض: الإحصائيات والإعدادات
  // ----------------------------
  function renderStats() {
    const s = state.data.settings;
    $('#statProducts').textContent = String(state.data.products.length);
    $('#statCategories').textContent = String(state.data.categories.length);
    $('#statCoupon').textContent = s.couponCode ? String(s.couponCode).toUpperCase() : '—';
    $('#statRate').textContent = String(Math.round(Number(s.couponRate) || 0));
    $('#productsTabCount').textContent = String(state.data.products.length);
    $('#categoriesTabCount').textContent = String(state.data.categories.length);
    document.title = `لوحة التحكم | ${s.storeName || 'المتجر'}`;
    renderVisibilitySummaries();
  }

  function renderVisibilitySummaries() {
    const pHidden = state.data.products.filter(isProductHiddenInStore).length;
    const pVisible = state.data.products.length - pHidden;
    const cHidden = state.data.categories.filter(c => c.hidden).length;
    const cVisible = state.data.categories.length - cHidden;
    const summary = (elId, visible, hidden, noun) => {
      const el = $(elId);
      if (!el) return;
      el.innerHTML = `<span class="vis-summary">`
        + `<span class="vis-pill">👁️ ${visible} ${noun} ظاهر</span>`
        + `<span class="vis-pill hidden-count ${hidden ? 'has-hidden' : ''}">🙈 ${hidden} مخفي</span>`
        + `</span>`;
    };
    summary('#productsVisSummary', pVisible, pHidden, 'منتج');
    summary('#categoriesVisSummary', cVisible, cHidden, 'تصنيف');
  }

  function renderSettings() {
    const s = state.data.settings;
    $('#setStoreName').value = s.storeName || '';
    $('#setTagline').value = s.tagline || '';
    $('#setCurrency').value = s.currency || '';
    $('#setCouponCode').value = s.couponCode || '';
    $('#setCouponRate').value = s.couponRate;
    $('#setEmail').value = s.email || '';
    $('#setWhatsapp').value = s.whatsapp || '';
  }

  // ----------------------------
  // العرض: المنتجات
  // ----------------------------
  function renderProducts() {
    const tbody = $('#productsTbody');
    const empty = $('#productsEmpty');
    if (!tbody) return;
    const q = state.search.trim().toLowerCase();
    const list = state.data.products.filter(p => {
      if (q && !p.name.toLowerCase().includes(q) && !p.id.toLowerCase().includes(q)) return false;
      if (state.visibilityFilter === 'visible' && isProductHiddenInStore(p)) return false;
      if (state.visibilityFilter === 'hidden' && !isProductHiddenInStore(p)) return false;
      return true;
    });
    const cur = escapeHTML(state.data.settings.currency || 'ر.س');

    empty.hidden = list.length !== 0;
    tbody.innerHTML = list.map(p => {
      const cat = state.data.categories.find(c => c.id === p.category);
      const autoDiscount = p.oldPrice && p.oldPrice > p.price ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
      const badgeText = p.badge || (autoDiscount > 0 ? `خصم ${autoDiscount}%` : '');
      const badgeCls = p.badge ? p.badgeType : (autoDiscount > 0 ? 'sale' : 'none');
      const hiddenInStore = isProductHiddenInStore(p);
      const catHiddenNote = !p.hidden && cat && cat.hidden ? '<small class="vis-sub">تصنيف مخفي</small>' : '';
      const toggleTitle = p.hidden ? `إظهار ${p.name} في المتجر` : `إخفاء ${p.name} من المتجر`;
      return `
        <tr class="${hiddenInStore ? 'is-hidden' : ''}">
          <td>
            <div class="p-cell">
              <span class="p-thumb" style="background:${escapeHTML(p.grad)}" aria-hidden="true">${p.icon}</span>
              <div class="p-info">
                <strong title="${escapeHTML(p.name)}">${escapeHTML(p.name)}</strong>
                <code>${escapeHTML(p.id)}</code>
              </div>
            </div>
          </td>
          <td>${escapeHTML(cat ? `${cat.icon} ${cat.name}` : '—')}${cat && cat.hidden ? '<span class="cat-hidden-tag">مخفي</span>' : ''}</td>
          <td class="p-price">${escapeHTML(fmtNumber(p.price))} ${cur}</td>
          <td class="p-old">${p.oldPrice ? `<del>${escapeHTML(fmtNumber(p.oldPrice))} ${cur}</del>` : '—'}</td>
          <td>${badgeText ? `<span class="p-badge ${badgeCls}">${escapeHTML(badgeText)}</span>` : '—'}</td>
          <td>
            <button type="button" class="vis-toggle ${p.hidden ? 'off' : ''}" data-action="toggle" data-id="${escapeHTML(p.id)}" title="${escapeHTML(toggleTitle)}" aria-label="${escapeHTML(toggleTitle)}" aria-pressed="${p.hidden ? 'false' : 'true'}">
              ${p.hidden ? '🙈 مخفي' : '👁️ ظاهر'}
            </button>
            ${catHiddenNote}
          </td>
          <td>
            <div class="row-actions">
              <button type="button" class="icon-action" data-action="edit" data-id="${escapeHTML(p.id)}" title="تعديل" aria-label="تعديل ${escapeHTML(p.name)}">✏️</button>
              <button type="button" class="icon-action" data-action="duplicate" data-id="${escapeHTML(p.id)}" title="نسخ المنتج" aria-label="نسخ ${escapeHTML(p.name)}">📋</button>
              <button type="button" class="icon-action danger" data-action="delete" data-id="${escapeHTML(p.id)}" title="حذف" aria-label="حذف ${escapeHTML(p.name)}">🗑️</button>
            </div>
          </td>
        </tr>`;
    }).join('');
  }

  function toggleProduct(id) {
    const p = state.data.products.find(x => x.id === id);
    if (!p) return;
    p.hidden = !p.hidden;
    saveDraft();
    renderProducts();
    renderVisibilitySummaries();
    showToast(p.hidden ? `تم إخفاء «${p.name}» من المتجر` : `تم إظهار «${p.name}» في المتجر`, 'success');
  }

  function deleteProduct(id) {
    const p = state.data.products.find(x => x.id === id);
    if (!p) return;
    if (!window.confirm(`هل تريد حذف المنتج «${p.name}»؟`)) return;
    state.data.products = state.data.products.filter(x => x.id !== id);
    saveDraft();
    renderProducts();
    renderCategories();
    renderStats();
    showToast('تم حذف المنتج', 'success');
  }

  function duplicateProduct(id) {
    const idx = state.data.products.findIndex(x => x.id === id);
    if (idx === -1) return;
    const copy = clone(state.data.products[idx]);
    let n = 2;
    let newId = `${id}-copy`;
    while (state.data.products.some(x => x.id === newId)) newId = `${id}-copy-${n++}`;
    copy.id = newId;
    copy.name = `${copy.name} (نسخة)`;
    state.data.products.splice(idx + 1, 0, copy);
    saveDraft();
    renderProducts();
    renderCategories();
    renderStats();
    showToast('تم نسخ المنتج — يمكنك تعديله الآن', 'success');
  }

  // ----------------------------
  // العرض: التصنيفات
  // ----------------------------
  function renderCategories() {
    const wrap = $('#categoriesList');
    if (!wrap) return;
    wrap.innerHTML = state.data.categories.map(c => {
      const [c1, c2] = parseGradient(c.grad);
      const count = state.data.products.filter(p => p.category === c.id).length;
      const visTitle = c.hidden ? `إظهار تصنيف ${c.name} في المتجر` : `إخفاء تصنيف ${c.name} من المتجر`;
      return `
        <div class="cat-edit ${c.hidden ? 'is-hidden' : ''}" data-cat-id="${escapeHTML(c.id)}">
          <div class="cat-edit-head">
            <span class="cat-edit-icon" data-cat-preview style="background:${escapeHTML(c.grad)}" aria-hidden="true">${c.icon}</span>
            <div class="cat-edit-title">
              <strong>${escapeHTML(c.name)}${c.hidden ? '<span class="cat-hidden-tag">مخفي</span>' : ''}</strong>
              <code>${escapeHTML(c.id)} • ${count} منتج</code>
            </div>
            <button type="button" class="icon-action vis-icon ${c.hidden ? 'off' : ''}" data-cat-toggle title="${escapeHTML(visTitle)}" aria-label="${escapeHTML(visTitle)}" aria-pressed="${c.hidden ? 'false' : 'true'}">${c.hidden ? '🙈' : '👁️'}</button>
            <button type="button" class="icon-action danger" data-cat-delete title="حذف التصنيف" aria-label="حذف التصنيف ${escapeHTML(c.name)}">🗑️</button>
          </div>
          <div class="cat-edit-row">
            <label class="field">
              <span>الأيقونة</span>
              <input type="text" data-cat-field="icon" maxlength="4" value="${escapeHTML(c.icon)}" />
            </label>
            <label class="field">
              <span>الاسم</span>
              <input type="text" data-cat-field="name" maxlength="40" value="${escapeHTML(c.name)}" />
            </label>
          </div>
          <label class="field">
            <span>الوصف</span>
            <input type="text" data-cat-field="desc" maxlength="90" value="${escapeHTML(c.desc)}" />
          </label>
          <div class="cat-edit-colors">
            <label>لون البداية <input type="color" data-cat-color="1" value="${c1}" /></label>
            <label>لون النهاية <input type="color" data-cat-color="2" value="${c2}" /></label>
          </div>
        </div>`;
    }).join('');
  }

  function toggleCategory(id) {
    const c = state.data.categories.find(x => x.id === id);
    if (!c) return;
    c.hidden = !c.hidden;
    const affected = state.data.products.filter(p => p.category === id && !p.hidden).length;
    saveDraft();
    renderCategories();
    renderProducts();
    renderVisibilitySummaries();
    const tail = affected ? ` ومعه ${affected} منتج` : '';
    showToast(c.hidden ? `تم إخفاء التصنيف «${c.name}»${tail} من المتجر` : `تم إظهار التصنيف «${c.name}»${tail} في المتجر`, 'success', 4000);
  }

  function renderCategoryOptions(selected) {
    const sel = $('#fCategory');
    if (!sel) return;
    const current = selected !== undefined ? selected : sel.value;
    sel.innerHTML = state.data.categories.map(c =>
      `<option value="${escapeHTML(c.id)}">${escapeHTML(c.icon)} ${escapeHTML(c.name)}</option>`
    ).join('');
    if (current && state.data.categories.some(c => c.id === current)) sel.value = current;
  }

  // ----------------------------
  // محرر المنتج
  // ----------------------------
  function slugFromName(name) {
    return String(name || '').toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 32);
  }
  function uniqueProductId(base) {
    let id = base || 'product';
    let candidate = id;
    let n = 2;
    while (state.data.products.some(p => p.id === candidate)) candidate = `${id}-${n++}`;
    return candidate;
  }

  function buildEmojiPicks() {
    const wrap = $('#emojiPicks');
    if (!wrap) return;
    wrap.innerHTML = EMOJIS.map(e => `<button type="button" class="emoji-pick" data-emoji="${e}" aria-label="اختيار ${e}">${e}</button>`).join('');
    wrap.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-emoji]');
      if (!btn) return;
      $('#fIcon').value = btn.dataset.emoji;
      updatePreview();
    });
  }

  function openEditor(id) {
    const p = id ? state.data.products.find(x => x.id === id) : null;
    state.editingId = p ? p.id : null;
    $('#editorTitle').textContent = p ? 'تعديل المنتج' : 'إضافة منتج جديد';
    $('#formError').hidden = true;
    $('#formError').textContent = '';
    $('#editOriginalId').value = p ? p.id : '';
    renderCategoryOptions(p ? p.category : (state.data.categories[0] ? state.data.categories[0].id : ''));

    $('#fName').value = p ? p.name : '';
    const idInput = $('#fId');
    if (p) {
      idInput.value = p.id;
      idInput.dataset.touched = '1';
    } else {
      idInput.value = uniqueProductId('product');
      delete idInput.dataset.touched;
    }
    $('#fCategory').value = p ? p.category : (state.data.categories[0] ? state.data.categories[0].id : '');
    $('#fPrice').value = p ? p.price : '';
    $('#fOldPrice').value = p && p.oldPrice ? p.oldPrice : '';
    $('#fRating').value = p ? p.rating : 4.8;
    $('#fSold').value = p ? p.sold : '';
    $('#fIcon').value = p ? p.icon : '✨';
    $('#fBadge').value = p ? p.badge : '';
    $('#fBadgeType').value = p ? p.badgeType : 'new';
    const [g1, g2] = parseGradient(p ? p.grad : 'linear-gradient(135deg,#6d28d9,#8b5cf6)');
    $('#fGradStart').value = g1;
    $('#fGradEnd').value = g2;
    $('#fDesc').value = p ? p.desc : '';
    $('#fFeatures').value = p ? p.features.join('\n') : '';
    $('#fTags').value = p ? p.tags.join(', ') : '';
    $('#fVisible').checked = p ? !p.hidden : true;

    updatePreview();
    $('#productEditor').hidden = false;
    document.body.style.overflow = 'hidden';
    setTimeout(() => {
      $('#fName').focus();
      if (!p) $('#fName').select();
    }, 40);
  }

  function closeEditor() {
    $('#productEditor').hidden = true;
    document.body.style.overflow = '';
    state.editingId = null;
    $('#productForm').reset();
    $('#formError').hidden = true;
  }

  function updatePreview() {
    const name = $('#fName').value.trim() || 'اسم المنتج';
    const cat = state.data.categories.find(c => c.id === $('#fCategory').value);
    const price = Math.max(0, Number($('#fPrice').value) || 0);
    const oldPrice = Math.max(0, Number($('#fOldPrice').value) || 0);
    const rating = Math.max(0, Math.min(5, Number($('#fRating').value) || 0));
    const icon = $('#fIcon').value.trim() || '📦';
    const autoDiscount = oldPrice > price && price > 0 ? Math.round((1 - price / oldPrice) * 100) : 0;
    const badge = $('#fBadge').value.trim() || (autoDiscount > 0 ? `خصم ${autoDiscount}%` : 'مميز');
    const grad = makeGradient($('#fGradStart').value, $('#fGradEnd').value);
    const currency = state.data.settings.currency || 'ر.س';

    $('#pvName').textContent = name;
    $('#pvCat').textContent = cat ? cat.name : 'بدون تصنيف';
    $('#pvPrice').textContent = fmtNumber(price);
    $('#pvOld').textContent = oldPrice > 0 ? fmtNumber(oldPrice) : '';
    $('#pvOld').style.display = oldPrice > 0 ? '' : 'none';
    $('#pvCurrency').textContent = currency;
    $('#pvRating').textContent = rating.toFixed(1);
    const full = Math.round(rating);
    $('#pvStars').textContent = '★'.repeat(full) + '☆'.repeat(Math.max(0, 5 - full));
    $('#pvEmoji').textContent = icon;
    $('#pvBadge').textContent = badge;
    $('#pvMedia').style.background = grad;
    $('#pvGradient').style.background = grad;
  }

  function saveProductFromForm(e) {
    e.preventDefault();
    const originalId = $('#editOriginalId').value;
    const name = $('#fName').value.trim();
    const id = $('#fId').value.trim().toLowerCase();
    const category = $('#fCategory').value;
    const priceRaw = $('#fPrice').value.trim();
    const price = Number(priceRaw);
    const oldRaw = $('#fOldPrice').value.trim();
    const oldPrice = oldRaw === '' ? null : Number(oldRaw);
    const rating = Number($('#fRating').value) || 0;

    const showError = (msg) => {
      const box = $('#formError');
      box.textContent = msg;
      box.hidden = false;
      box.scrollIntoView({ block: 'nearest' });
    };

    if (!name) return showError('اكتب اسم المنتج.');
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) return showError('المعرّف يجب أن يحتوي على حروف إنجليزية صغيرة وأرقام وشرطات فقط (مثال: pubg-660).');
    if (state.data.products.some(p => p.id === id && p.id !== originalId)) return showError('هذا المعرّف مستخدم لمنتج آخر. اختر معرّفاً مختلفاً.');
    if (!category || !state.data.categories.some(c => c.id === category)) return showError('اختر تصنيفاً صالحاً للمنتج.');
    if (priceRaw === '' || !Number.isFinite(price) || price < 0) return showError('اكتب سعراً صحيحاً (0 أو أكثر).');
    if (oldPrice !== null && (!Number.isFinite(oldPrice) || oldPrice < 0)) return showError('السعر قبل الخصم غير صالح.');
    if (oldPrice !== null && oldPrice > 0 && oldPrice <= price) return showError('السعر قبل الخصم يجب أن يكون أعلى من السعر الحالي (أو اتركه فارغاً).');

    const product = {
      id,
      name,
      category,
      price: Math.round(price * 100) / 100,
      oldPrice: oldPrice && oldPrice > 0 ? Math.round(oldPrice * 100) / 100 : null,
      rating: Math.max(0, Math.min(5, Math.round(rating * 10) / 10)),
      sold: $('#fSold').value.trim(),
      badge: $('#fBadge').value.trim(),
      badgeType: BADGE_TYPES.includes($('#fBadgeType').value) ? $('#fBadgeType').value : 'new',
      icon: $('#fIcon').value.trim() || '📦',
      grad: makeGradient($('#fGradStart').value, $('#fGradEnd').value),
      desc: $('#fDesc').value.trim(),
      features: $('#fFeatures').value.split(/\r?\n/).map(s => s.trim()).filter(Boolean),
      tags: $('#fTags').value.split(/[,،]/).map(s => s.trim()).filter(Boolean),
      hidden: !$('#fVisible').checked
    };

    if (originalId) {
      const idx = state.data.products.findIndex(p => p.id === originalId);
      if (idx === -1) return showError('المنتج الأصلي غير موجود.');
      state.data.products[idx] = product;
    } else {
      state.data.products.unshift(product);
    }

    saveDraft();
    renderProducts();
    renderCategories();
    renderStats();
    closeEditor();
    showToast(originalId ? 'تم حفظ تعديلات المنتج ✓' : 'تمت إضافة المنتج ✓', 'success');
  }

  // ----------------------------
  // النشر والاستيراد والمعاينة
  // ----------------------------
  function validateData() {
    const d = state.data;
    if (!Array.isArray(d.categories) || d.categories.length === 0) return 'أضف تصنيفاً واحداً على الأقل قبل النشر.';
    if (!String(d.settings.couponCode || '').trim()) return 'اكتب كود خصم صالحاً في الإعدادات.';
    const catIds = new Set(d.categories.map(c => c.id));
    const ids = new Set();
    for (const p of d.products) {
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.id)) return `معرّف المنتج «${p.id}» غير صالح. استخدم حروفاً إنجليزية صغيرة وأرقاماً وشرطات فقط.`;
      if (ids.has(p.id)) return `المعرّف «${p.id}» مكرر بين أكثر من منتج.`;
      ids.add(p.id);
      if (!catIds.has(p.category)) return `المنتج «${p.name}» مرتبط بتصنيف غير موجود. عدّل تصنيفه أولاً.`;
    }
    return '';
  }

  function buildStoreDataJS() {
    const clean = compactStoreData(state.data);
    const json = JSON.stringify(clean, null, 2);
    const stamp = new Date().toLocaleString('ar-EG');
    return `/**
 * ============================================================
 *  ملف بيانات المتجر — تحكم كامل في المحتوى من مكان واحد
 * ============================================================
 *  يمكنك تعديل هذا الملف يدوياً، أو استخدام لوحة التحكم
 *  admin.html لتعديل كل شيء بسهولة ثم تنزيل نسخة جديدة منه.
 *
 *  آخر تحديث: ${stamp}
 * ============================================================
 */
window.STORE_DATA = ${json};
`;
  }

  function downloadStoreData() {
    const error = validateData();
    if (error) {
      showToast(error, 'error', 4200);
      return;
    }
    const text = buildStoreDataJS();
    const blob = new Blob([text], { type: 'text/javascript;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'store-data.js';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    showToast('تم تنزيل store-data.js — ضعه بجانب index.html واستبدل الملف القديم ثم حدّث صفحة المتجر', 'success', 6000);
  }

  function encodePreviewData(data) {
    const clean = compactStoreData(data);
    const bytes = new TextEncoder().encode(JSON.stringify(clean));
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function openPreview() {
    const error = validateData();
    if (error) {
      showToast(error, 'error', 4200);
      return;
    }
    const hash = encodePreviewData(state.data);
    window.open(`index.html?preview=1#d=${hash}`, '_blank', 'noopener');
  }

  function parseImported(text) {
    const trimmed = String(text || '').replace(/^\uFEFF/, '').trim();
    if (!trimmed) throw new Error('empty');
    try {
      const direct = JSON.parse(trimmed);
      if (direct && Array.isArray(direct.products)) return direct;
    } catch { /* ليست JSON خالصة */ }
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start === -1 || end <= start) throw new Error('format');
    const obj = JSON.parse(trimmed.slice(start, end + 1));
    if (obj && Array.isArray(obj.products)) return obj;
    if (obj && obj.STORE_DATA && Array.isArray(obj.STORE_DATA.products)) return obj.STORE_DATA;
    throw new Error('format');
  }

  function handleImportFile(file) {
    if (!file) return;
    file.text().then(text => {
      const parsed = parseImported(text);
      const normalized = normalizeStoreData(parsed);
      if (!normalized.products.length) throw new Error('no products');
      state.data = normalized;
      saveDraft();
      renderAll();
      showToast(`تم استيراد ${normalized.products.length} منتج من الملف ✓`, 'success');
    }).catch(() => {
      showToast('تعذر قراءة الملف — تأكد أنه store-data.js أو ملف JSON صالح', 'error', 4200);
    });
  }

  // ----------------------------
  // ربط الأحداث
  // ----------------------------
  function bindEvents() {
    // تبويبات
    $$('.tab').forEach(t => t.addEventListener('click', () => switchTab(t.dataset.tab)));

    // إعدادات عامة (حفظ تلقائي في المسودة)
    const settingMap = {
      setStoreName: 'storeName',
      setTagline: 'tagline',
      setCurrency: 'currency',
      setCouponCode: 'couponCode',
      setCouponRate: 'couponRate',
      setEmail: 'email',
      setWhatsapp: 'whatsapp'
    };
    Object.entries(settingMap).forEach(([elId, key]) => {
      const el = $('#' + elId);
      if (!el) return;
      el.addEventListener('input', () => {
        let val = el.value;
        if (key === 'couponCode') {
          val = val.toUpperCase();
          el.value = val;
        }
        if (key === 'couponRate') {
          const n = Number(val);
          state.data.settings.couponRate = val === '' ? 0 : (Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : 0);
        } else {
          state.data.settings[key] = val;
        }
        saveDraft();
        renderStats();
      });
    });

    // المنتجات
    $('#addProductBtn').addEventListener('click', () => openEditor(null));
    $('#productSearch').addEventListener('input', (e) => {
      state.search = e.target.value;
      renderProducts();
    });
    $('#productVisibilityFilter').addEventListener('change', (e) => {
      state.visibilityFilter = e.target.value;
      renderProducts();
    });
    $('#productsTbody').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const id = btn.dataset.id;
      if (btn.dataset.action === 'edit') openEditor(id);
      else if (btn.dataset.action === 'duplicate') duplicateProduct(id);
      else if (btn.dataset.action === 'delete') deleteProduct(id);
      else if (btn.dataset.action === 'toggle') toggleProduct(id);
    });

    // التصنيفات
    $('#addCategoryBtn').addEventListener('click', () => {
      let n = 1;
      let id = 'category-' + n;
      while (state.data.categories.some(c => c.id === id)) id = 'category-' + (++n);
      state.data.categories.push({
        id, name: 'تصنيف جديد', icon: '📦', desc: '',
        grad: 'linear-gradient(135deg,#6d28d9,#8b5cf6)'
      });
      saveDraft();
      renderCategories();
      renderStats();
      renderCategoryOptions();
      const card = $(`#categoriesList .cat-edit[data-cat-id="${id}"]`);
      if (card) {
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        const nameInput = card.querySelector('[data-cat-field="name"]');
        if (nameInput) { nameInput.focus(); nameInput.select(); }
      }
      showToast('تمت إضافة تصنيف جديد — عدّل اسمه الآن', 'success');
    });

    const catList = $('#categoriesList');
    catList.addEventListener('input', (e) => {
      const card = e.target.closest('.cat-edit');
      if (!card) return;
      const cat = state.data.categories.find(c => c.id === card.dataset.catId);
      if (!cat) return;
      if (e.target.dataset.catField) {
        const field = e.target.dataset.catField;
        if (field === 'icon') {
          cat.icon = e.target.value.trim() || '📦';
          const ic = card.querySelector('[data-cat-preview]');
          if (ic) ic.textContent = cat.icon;
        } else if (field === 'name') {
          cat.name = e.target.value;
          const title = card.querySelector('.cat-edit-title strong');
          if (title) title.textContent = cat.name || cat.id;
          renderProducts();
          renderCategoryOptions();
        } else if (field === 'desc') {
          cat.desc = e.target.value;
        }
      } else if (e.target.dataset.catColor) {
        const colors = card.querySelectorAll('[data-cat-color]');
        if (colors.length === 2) {
          cat.grad = makeGradient(colors[0].value, colors[1].value);
          const ic = card.querySelector('[data-cat-preview]');
          if (ic) ic.style.background = cat.grad;
        }
      }
      saveDraft();
    });
    catList.addEventListener('click', (e) => {
      const vis = e.target.closest('[data-cat-toggle]');
      if (vis) {
        const card = vis.closest('.cat-edit');
        if (card) toggleCategory(card.dataset.catId);
        return;
      }
      const del = e.target.closest('[data-cat-delete]');
      if (!del) return;
      const card = del.closest('.cat-edit');
      if (!card) return;
      const id = card.dataset.catId;
      const cat = state.data.categories.find(c => c.id === id);
      if (!cat) return;
      const used = state.data.products.filter(p => p.category === id).length;
      if (used > 0) {
        showToast(`لا يمكن حذف التصنيف «${cat.name}» لأنه يحتوي على ${used} منتج. انقل منتجاته إلى تصنيف آخر أولاً.`, 'error', 4500);
        return;
      }
      if (!window.confirm(`حذف التصنيف «${cat.name}»؟`)) return;
      state.data.categories = state.data.categories.filter(c => c.id !== id);
      saveDraft();
      renderCategories();
      renderCategoryOptions();
      renderStats();
      showToast('تم حذف التصنيف', 'success');
    });

    // محرر المنتج
    $('#productForm').addEventListener('submit', saveProductFromForm);
    $('#editorClose').addEventListener('click', closeEditor);
    $('#editorCancel').addEventListener('click', closeEditor);
    $$('[data-editor-close]').forEach(el => el.addEventListener('click', closeEditor));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !$('#productEditor').hidden) closeEditor();
    });

    const nameInput = $('#fName');
    nameInput.addEventListener('input', () => {
      if (!state.editingId && !$('#fId').dataset.touched) {
        const slug = slugFromName(nameInput.value);
        if (slug) $('#fId').value = uniqueProductId(slug);
      }
      updatePreview();
    });
    $('#fId').addEventListener('input', (e) => { e.target.dataset.touched = '1'; });

    ['fPrice', 'fOldPrice', 'fRating', 'fIcon', 'fBadge', 'fGradStart', 'fGradEnd'].forEach(id => {
      const el = $('#' + id);
      if (el) el.addEventListener('input', updatePreview);
    });
    $('#fCategory').addEventListener('change', updatePreview);

    // نشر / معاينة / استيراد / استعادة
    $('#downloadBtn').addEventListener('click', downloadStoreData);
    $('#previewBtn').addEventListener('click', openPreview);
    $('#importBtn').addEventListener('click', () => $('#importInput').click());
    $('#importInput').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      handleImportFile(file);
    });
    $('#restoreFileBtn').addEventListener('click', () => {
      if (!window.confirm('سيتم تجاهل المسودة المحلية وتحميل البيانات الموجودة في ملف store-data.js. متابعة؟')) return;
      state.data = clone(state.base);
      try { localStorage.removeItem(DRAFT_KEY); } catch { /* تجاهل */ }
      $('#draftNotice').hidden = true;
      renderAll();
      showToast('تم تحميل البيانات من الملف', 'success');
    });
  }

  // ----------------------------
  // التشغيل
  // ----------------------------
  function renderAll() {
    renderStats();
    renderSettings();
    renderProducts();
    renderCategories();
    renderCategoryOptions();
  }

  function init() {
    if (!window.STORE_DATA || !Array.isArray(window.STORE_DATA.products)) {
      showToast('لم يتم العثور على store-data.js — تأكد من وجوده بجانب admin.html', 'error', 5000);
    }
    const rawBase = (window.STORE_DATA && Array.isArray(window.STORE_DATA.products))
      ? window.STORE_DATA
      : { settings: DEFAULT_SETTINGS, categories: [], products: [] };
    state.base = normalizeStoreData(rawBase);

    const draft = loadDraft();
    const hasDraft = !!draft && JSON.stringify(normalizeStoreData(draft)) !== JSON.stringify(state.base);
    state.data = hasDraft ? normalizeStoreData(draft) : clone(state.base);
    $('#draftNotice').hidden = !hasDraft;

    buildEmojiPicks();
    bindEvents();
    initCertTab();
    renderAll();
    switchTab('settings');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
