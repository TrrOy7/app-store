/**
 * متجر التطبيقات — منطق الواجهة الكامل (بدون مكتبات خارجية)
 */
(() => {
  'use strict';

  document.documentElement.classList.add('js');

  // ----------------------------
  // الإعدادات والبيانات
  // ----------------------------
  const DATA_PREVIEW_KEY = 'appstore_preview_data_v1';
  const STORAGE = {
    cart: 'appstore_cart_v2',
    wishlist: 'appstore_wishlist_v2',
    theme: 'appstore_theme_v2',
    coupon: 'appstore_coupon_v2',
    topbar: 'appstore_topbar_v2'
  };

  // البيانات الافتراضية — تُستخدم فقط إذا لم يتوفر ملف store-data.js
  const DEFAULT_DATA =   {
    "settings": {
      "storeName": "متجر التطبيقات",
      "tagline": "متجرك الرقمي الموثوق",
      "currency": "ر.س",
      "couponCode": "SMART10",
      "couponRate": 10,
      "email": "support@appstore.example",
      "whatsapp": ""
    },
    "categories": [
      {
        "id": "iphone",
        "name": "تطبيقات آيفون",
        "icon": "📱",
        "desc": "اشتراكات ومفاتيح للايفون والايباد",
        "grad": "linear-gradient(135deg,#4f46e5,#7c3aed)"
      },
      {
        "id": "android",
        "name": "تطبيقات أندرويد",
        "icon": "🤖",
        "desc": "تطبيقات ومفاتيح بدون روت",
        "grad": "linear-gradient(135deg,#059669,#0d9488)"
      },
      {
        "id": "games",
        "name": "الألعاب والشدات",
        "icon": "🎮",
        "desc": "شدات ببجي، كول أوف ديوتي وأكثر",
        "grad": "linear-gradient(135deg,#ea580c,#dc2626)"
      },
      {
        "id": "keys",
        "name": "مفاتيح وبرامج",
        "icon": "🔑",
        "desc": "مفاتيح أصلية للويندوز والبرامج",
        "grad": "linear-gradient(135deg,#7c3aed,#db2777)"
      },
      {
        "id": "cards",
        "name": "بطاقات رقمية",
        "icon": "💳",
        "desc": "بطاقات جوجل بلاي، آيتونز وغيرها",
        "grad": "linear-gradient(135deg,#0284c7,#2563eb)"
      },
      {
        "id": "accounts",
        "name": "اشتراكات وحسابات",
        "icon": "👑",
        "desc": "سناب بلس، يودل بلس، ChatGPT وأكثر",
        "grad": "linear-gradient(135deg,#b45309,#d97706)"
      }
    ],
    "products": [
      {
        "id": "snap-plus",
        "name": "سناب بلس – اشتراك شهري",
        "category": "accounts",
        "price": 29,
        "oldPrice": 39,
        "rating": 4.9,
        "sold": "2.1K",
        "badge": "الأكثر مبيعاً",
        "badgeType": "hot",
        "icon": "👻",
        "grad": "linear-gradient(135deg,#facc15,#f59e0b)",
        "desc": "فعّل مزايا سناب شات بلس لمدة شهر كامل واستمتع بتجربة أسرع وميزات حصرية على حسابك الشخصي.",
        "features": [
          "تفعيل فوري خلال دقائق",
          "يعمل على جميع الأجهزة",
          "ضمان طوال فترة الاشتراك"
        ],
        "tags": [
          "سناب",
          "سناب بلس",
          "اشتراك",
          "snap"
        ]
      },
      {
        "id": "yodel-plus",
        "name": "يودل بلس – اشتراك سنوي",
        "category": "accounts",
        "price": 149,
        "oldPrice": 199,
        "rating": 4.8,
        "sold": "950",
        "badge": "خصم 25%",
        "badgeType": "sale",
        "icon": "💜",
        "grad": "linear-gradient(135deg,#a855f7,#6d28d9)",
        "desc": "اشتراك يودل بلس السنوي بسعر مميز مع تفعيل مباشر ودعم كامل طوال فترة الاشتراك.",
        "features": [
          "اشتراك لمدة 12 شهراً",
          "تفعيل آمن على حسابك",
          "دعم فني مخصص"
        ],
        "tags": [
          "يودل",
          "يودل بلس",
          "اشتراك",
          "yodel"
        ]
      },
      {
        "id": "pubg-660",
        "name": "شدات ببجي 660 UC",
        "category": "games",
        "price": 39,
        "oldPrice": 45,
        "rating": 4.9,
        "sold": "5.4K",
        "badge": "الأكثر مبيعاً",
        "badgeType": "hot",
        "icon": "🎯",
        "grad": "linear-gradient(135deg,#fb923c,#dc2626)",
        "desc": "اشحن شدات ببجي موبايل 660 UC مباشرة إلى حسابك عن طريق الـ ID بدون الحاجة لبيانات الدخول.",
        "features": [
          "شحن مباشر عبر معرف اللاعب",
          "تسليم فوري خلال دقائق",
          "لا نحتاج كلمة مرور حسابك"
        ],
        "tags": [
          "ببجي",
          "شدات",
          "شدات ببجي",
          "pubg",
          "uc"
        ]
      },
      {
        "id": "pubg-1800",
        "name": "شدات ببجي 1800 UC",
        "category": "games",
        "price": 95,
        "oldPrice": 110,
        "rating": 4.8,
        "sold": "3.2K",
        "badge": "أفضل قيمة",
        "badgeType": "top",
        "icon": "🎮",
        "grad": "linear-gradient(135deg,#f97316,#b91c1c)",
        "desc": "باقة 1800 شدة ببجي موبايل بسعر أوفر، مثالية للحصول على المزيد من العناصر داخل اللعبة.",
        "features": [
          "شحن مباشر عبر معرف اللاعب",
          "تسليم فوري خلال دقائق",
          "دعم فني على مدار الساعة"
        ],
        "tags": [
          "ببجي",
          "شدات",
          "شدات ببجي",
          "pubg",
          "uc"
        ]
      },
      {
        "id": "cod-key",
        "name": "مفتاح كول أوف ديوتي – شارب",
        "category": "games",
        "price": 55,
        "oldPrice": 70,
        "rating": 4.7,
        "sold": "1.8K",
        "badge": "خصم 21%",
        "badgeType": "sale",
        "icon": "🪖",
        "grad": "linear-gradient(135deg,#334155,#0f172a)",
        "desc": "مفتاح شارب لكول أوف ديوتي موبايل مع تفعيل سريع ودعم كامل من فريقنا الفني.",
        "features": [
          "تفعيل فوري بعد الطلب",
          "يعمل مع أحدث التحديثات",
          "ضمان استبدال عند الحاجة"
        ],
        "tags": [
          "كول اوف ديوتي",
          "كود",
          "شارب",
          "cod",
          "مفتاح"
        ]
      },
      {
        "id": "vnhax",
        "name": "مفتاح VNHAX للايفون",
        "category": "iphone",
        "price": 45,
        "oldPrice": 60,
        "rating": 4.6,
        "sold": "1.1K",
        "badge": "للايفون",
        "badgeType": "new",
        "icon": "🛡️",
        "grad": "linear-gradient(135deg,#7c3aed,#db2777)",
        "desc": "مفتاح VNHAX مخصص لأجهزة الآيفون مع طريقة تثبيت واضحة ودعم فني بعد الشراء.",
        "features": [
          "متوافق مع إصدارات iOS الحديثة",
          "تعليمات تثبيت خطوة بخطوة",
          "دعم فني سريع"
        ],
        "tags": [
          "vn",
          "vnhax",
          "ايفون",
          "آيفون",
          "مفتاح"
        ]
      },
      {
        "id": "kingmod",
        "name": "مفتاح كينغ مود King Mod",
        "category": "iphone",
        "price": 40,
        "oldPrice": 50,
        "rating": 4.5,
        "sold": "860",
        "badge": "خصم 20%",
        "badgeType": "sale",
        "icon": "👑",
        "grad": "linear-gradient(135deg,#eab308,#b45309)",
        "desc": "كينغ مود للايفون بواجهة عربية سهلة ومميزات متعددة مع تحديثات مستمرة.",
        "features": [
          "واجهة عربية سهلة الاستخدام",
          "تفعيل فوري",
          "دعم فني بعد التثبيت"
        ],
        "tags": [
          "كينغ مود",
          "king mod",
          "ايفون",
          "آيفون",
          "مفتاح"
        ]
      },
      {
        "id": "iphone-apps",
        "name": "اشتراك تطبيقات آيفون المدفوعة",
        "category": "iphone",
        "price": 25,
        "oldPrice": 35,
        "rating": 4.8,
        "sold": "4.1K",
        "badge": "الأكثر مبيعاً",
        "badgeType": "hot",
        "icon": "📱",
        "grad": "linear-gradient(135deg,#4f46e5,#7c3aed)",
        "desc": "وصول إلى مكتبة ضخمة من التطبيقات والألعاب المدفوعة لأجهزة الآيفون والايباد بتكلفة رمزية.",
        "features": [
          "مكتبة تضم مئات التطبيقات",
          "تحديثات مستمرة",
          "تفعيل سريع خلال دقائق"
        ],
        "tags": [
          "ايفون",
          "آيفون",
          "تطبيقات",
          "اشتراك",
          "iphone"
        ]
      },
      {
        "id": "android-apps",
        "name": "تطبيقات أندرويد المدفوعة",
        "category": "android",
        "price": 20,
        "oldPrice": 28,
        "rating": 4.6,
        "sold": "2.7K",
        "badge": "جديد",
        "badgeType": "new",
        "icon": "🤖",
        "grad": "linear-gradient(135deg,#059669,#0d9488)",
        "desc": "مجموعة مختارة من أشهر التطبيقات والألعاب المدفوعة لأجهزة الأندرويد بروابط مباشرة وسريعة.",
        "features": [
          "يعمل بدون روت",
          "روابط تحميل مباشرة",
          "تحديثات دورية"
        ],
        "tags": [
          "اندرويد",
          "أندرويد",
          "تطبيقات",
          "android"
        ]
      },
      {
        "id": "win11",
        "name": "مفتاح Windows 11 Pro",
        "category": "keys",
        "price": 89,
        "oldPrice": 129,
        "rating": 4.9,
        "sold": "1.4K",
        "badge": "خصم 31%",
        "badgeType": "sale",
        "icon": "🪟",
        "grad": "linear-gradient(135deg,#0ea5e9,#2563eb)",
        "desc": "مفتاح تنشيط أصلي لنظام Windows 11 Pro مع تعليمات واضحة للتفعيل وضمان مدى الحياة.",
        "features": [
          "مفتاح أصلي 100%",
          "تفعيل مدى الحياة",
          "دعم فني للتفعيل"
        ],
        "tags": [
          "ويندوز",
          "windows",
          "مفتاح",
          "برامج"
        ]
      },
      {
        "id": "google-play",
        "name": "بطاقة Google Play 10$",
        "category": "cards",
        "price": 42,
        "oldPrice": 46,
        "rating": 4.8,
        "sold": "2.2K",
        "badge": "تسليم فوري",
        "badgeType": "new",
        "icon": "💳",
        "grad": "linear-gradient(135deg,#22c55e,#16a34a)",
        "desc": "بطاقة رقمية لشحن رصيد Google Play بقيمة 10 دولار لشراء التطبيقات والألعاب والكتب.",
        "features": [
          "كود رقمي يصل فوراً",
          "صالح للمتجر الأمريكي",
          "دعم فني عند الاستخدام"
        ],
        "tags": [
          "جوجل بلاي",
          "بطاقة",
          "بطاقات",
          "google play"
        ]
      },
      {
        "id": "itunes",
        "name": "بطاقة iTunes 10$",
        "category": "cards",
        "price": 40,
        "oldPrice": 45,
        "rating": 4.7,
        "sold": "1.9K",
        "badge": "الأكثر مبيعاً",
        "badgeType": "hot",
        "icon": "🎁",
        "grad": "linear-gradient(135deg,#ec4899,#f43f5e)",
        "desc": "بطاقة آيتونز رقمية بقيمة 10 دولار لشحن رصيد حسابك على App Store و iTunes.",
        "features": [
          "كود رقمي فوري",
          "صالح لمتجر التطبيقات",
          "طريقة استبدال موضحة"
        ],
        "tags": [
          "ايتونز",
          "آيتونز",
          "itunes",
          "بطاقة",
          "بطاقات"
        ]
      },
      {
        "id": "chatgpt-plus",
        "name": "ChatGPT Plus – شهر",
        "category": "accounts",
        "price": 79,
        "oldPrice": 99,
        "rating": 4.7,
        "sold": "1.3K",
        "badge": "رائج",
        "badgeType": "new",
        "icon": "✨",
        "grad": "linear-gradient(135deg,#10b981,#0f766e)",
        "desc": "اشتراك ChatGPT Plus لمدة شهر مع وصول للنماذج المتقدمة وسرعة استجابة أعلى.",
        "features": [
          "تفعيل سريع على حسابك",
          "وصول لأحدث النماذج",
          "دعم فني خلال الاشتراك"
        ],
        "tags": [
          "chatgpt",
          "شات جي بي تي",
          "اشتراك",
          "ذكاء اصطناعي"
        ]
      },
      {
        "id": "spotify",
        "name": "Spotify Premium – 3 أشهر",
        "category": "accounts",
        "price": 59,
        "oldPrice": 75,
        "rating": 4.6,
        "sold": "980",
        "badge": "خصم 21%",
        "badgeType": "sale",
        "icon": "🎧",
        "grad": "linear-gradient(135deg,#1db954,#0f7a3a)",
        "desc": "استمتع بالموسيقى بدون إعلانات مع اشتراك سبوتيفاي بريميوم لمدة 3 أشهر.",
        "features": [
          "استماع بدون إعلانات",
          "تحميل للموسيقى دون اتصال",
          "جودة صوت عالية"
        ],
        "tags": [
          "سبوتيفاي",
          "spotify",
          "اشتراك",
          "موسيقى"
        ]
      }
    ]
  };

  // قراءة بيانات المتجر: (1) وضع المعاينة من لوحة التحكم، (2) store-data.js، (3) الافتراضي
  function decodePreviewData() {
    try {
      const m = /[#&]d=([A-Za-z0-9_-]+)/.exec(window.location.hash || '');
      if (!m) return null;
      let b64 = m[1].replace(/-/g, '+').replace(/_/g, '/');
      while (b64.length % 4) b64 += '=';
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const json = new TextDecoder('utf-8').decode(bytes);
      const data = JSON.parse(json);
      return data && Array.isArray(data.products) ? data : null;
    } catch { return null; }
  }

  function resolveStoreData() {
    let isPreview = false;
    try { isPreview = new URLSearchParams(window.location.search).get('preview') === '1'; } catch { /* تجاهل */ }
    if (isPreview) {
      const fromHash = decodePreviewData();
      if (fromHash) return { data: fromHash, preview: true };
    }
    const external = window.STORE_DATA;
    if (external && Array.isArray(external.products)) return { data: external, preview: isPreview };
    return { data: DEFAULT_DATA, preview: isPreview };
  }

  const RESOLVED = resolveStoreData();
  const IS_PREVIEW = RESOLVED.preview;
  const RAW_DATA = RESOLVED.data;
  const SETTINGS = Object.assign({}, DEFAULT_DATA.settings, RAW_DATA.settings || {});
  const isHidden = (item) => item.hidden === true || item.hidden === 'true' || item.hidden === 1;
  const ALL_CATEGORIES = (Array.isArray(RAW_DATA.categories) && RAW_DATA.categories.length ? RAW_DATA.categories : DEFAULT_DATA.categories)
    .filter(c => c && c.id)
    .map(c => ({
      id: String(c.id),
      name: String(c.name || c.id),
      icon: c.icon || '📦',
      desc: c.desc ? String(c.desc) : '',
      grad: c.grad || 'linear-gradient(135deg,#6d28d9,#8b5cf6)',
      hidden: isHidden(c)
    }));
  // التصنيفات المخفية تُخفي معها جميع منتجاتها عن الزوار
  const CATEGORIES = ALL_CATEGORIES.filter(c => !c.hidden);
  const VISIBLE_CATEGORY_IDS = new Set(CATEGORIES.map(c => c.id));
  const ALL_PRODUCTS = (Array.isArray(RAW_DATA.products) ? RAW_DATA.products : DEFAULT_DATA.products)
    .filter(p => p && p.id && p.name)
    .map(p => ({
      id: String(p.id),
      name: String(p.name),
      category: String(p.category || ''),
      price: Math.max(0, Number(p.price) || 0),
      oldPrice: (p.oldPrice !== null && p.oldPrice !== undefined && p.oldPrice !== '' && Number(p.oldPrice) > 0) ? Number(p.oldPrice) : null,
      rating: Math.max(0, Math.min(5, Number(p.rating) || 0)),
      sold: (p.sold !== undefined && p.sold !== null && String(p.sold).trim() !== '') ? String(p.sold) : '0',
      badge: p.badge ? String(p.badge) : '',
      badgeType: ['hot', 'sale', 'new', 'top'].includes(p.badgeType) ? p.badgeType : 'new',
      icon: p.icon || '📦',
      grad: p.grad || 'linear-gradient(135deg,#6d28d9,#8b5cf6)',
      desc: p.desc ? String(p.desc) : '',
      features: Array.isArray(p.features) ? p.features.filter(Boolean).map(String) : [],
      tags: Array.isArray(p.tags) ? p.tags.filter(Boolean).map(String) : [],
      hidden: isHidden(p)
    }));
  const PRODUCTS = ALL_PRODUCTS.filter(p => !p.hidden && VISIBLE_CATEGORY_IDS.has(p.category));
  const COUPON = String(SETTINGS.couponCode || '').trim().toUpperCase();
  const DISCOUNT_RATE = Math.max(0, Math.min(100, Number(SETTINGS.couponRate) || 0)) / 100;
  const DISCOUNT_PERCENT = Math.round(DISCOUNT_RATE * 100);
  const CURRENCY = String(SETTINGS.currency || 'ر.س').trim() || 'ر.س';

  const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map(c => [c.id, c]));
  const PRODUCT_MAP = Object.fromEntries(PRODUCTS.map(p => [p.id, p]));

  // ----------------------------
  // أدوات مساعدة
  // ----------------------------
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch { return fallback; }
  }
  function saveJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* تجاهل */ }
  }
  function removeKey(key) {
    try { localStorage.removeItem(key); } catch { /* تجاهل */ }
  }

  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function normalize(str) {
    return String(str || '').toLowerCase().trim()
      .replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
      .replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/\s+/g, ' ');
  }
  const fmtNumber = (n) => Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 });
  const formatPrice = (n) => `${fmtNumber(n)} ${CURRENCY}`;
  function discountPercent(p) {
    if (!p.oldPrice || p.oldPrice <= p.price) return 0;
    return Math.round((1 - p.price / p.oldPrice) * 100);
  }
  function starsText(rating) {
    const full = Math.round(rating);
    return '★'.repeat(Math.min(5, full)) + '☆'.repeat(Math.max(0, 5 - full));
  }
  function countLabel(n) {
    if (n === 1) return 'منتج واحد';
    if (n === 2) return 'منتجان';
    if (n >= 3 && n <= 10) return `${n} منتجات`;
    return `${n} منتجاً`;
  }
  function debounce(fn, delay) {
    let t;
    return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), delay); };
  }
  function showToast(message, type = 'info') {
    const wrap = $('#toastWrap');
    if (!wrap) return;
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = message;
    wrap.appendChild(el);
    setTimeout(() => {
      el.classList.add('out');
      setTimeout(() => el.remove(), 230);
    }, 2800);
  }

  // ----------------------------
  // الحالة
  // ----------------------------
  const state = {
    cart: loadJSON(STORAGE.cart, {}),
    wishlist: Array.isArray(loadJSON(STORAGE.wishlist, [])) ? loadJSON(STORAGE.wishlist, []) : [],
    couponApplied: loadJSON(STORAGE.coupon, false) === true,
    category: 'all',
    query: '',
    sort: 'popular',
    wishlistOnly: false,
    modalProductId: null,
    modalQty: 1
  };

  // تنظيف السلة من أي معرفات غير صالحة
  Object.keys(state.cart).forEach(id => {
    if (!PRODUCT_MAP[id] || !Number.isFinite(Number(state.cart[id])) || Number(state.cart[id]) < 1) {
      delete state.cart[id];
    } else {
      state.cart[id] = Math.min(99, Math.floor(Number(state.cart[id])));
    }
  });
  state.wishlist = state.wishlist.filter(id => PRODUCT_MAP[id]);

  // ----------------------------
  // العرض: التصنيفات والمنتجات
  // ----------------------------
  function renderCategories() {
    const grid = $('#categoriesGrid');
    if (!grid) return;
    if (!CATEGORIES.length) {
      grid.innerHTML = '<p style="grid-column:1/-1;text-align:center;color:var(--muted);font-weight:700;padding:24px">لا توجد تصنيفات ظاهرة حالياً.</p>';
      return;
    }
    grid.innerHTML = CATEGORIES.map(cat => {
      const count = PRODUCTS.filter(p => p.category === cat.id).length;
      const active = state.category === cat.id && !state.wishlistOnly;
      return `
        <button type="button" class="category-card ${active ? 'active' : ''}" data-category="${cat.id}" style="--cat-grad:${cat.grad}" aria-pressed="${active}">
          <div class="cat-art"><span class="cat-icon" aria-hidden="true">${cat.icon}</span></div>
          <div class="cat-body">
            <h3>${escapeHTML(cat.name)}</h3>
            <p>${escapeHTML(cat.desc)}</p>
            <div class="cat-meta">
              <span class="cat-count">${countLabel(count)}</span>
              <span class="cat-arrow" aria-hidden="true"><svg class="icon"><use href="#i-arrow-left"></use></svg></span>
            </div>
          </div>
        </button>`;
    }).join('');
  }

  function renderFilterChips() {
    const wrap = $('#filterChips');
    if (!wrap) return;
    const items = [{ id: 'all', name: 'الكل' }, ...CATEGORIES];
    wrap.innerHTML = items.map(item => {
      const active = state.category === item.id && !state.wishlistOnly;
      return `<button type="button" class="filter-chip ${active ? 'active' : ''}" role="tab" aria-selected="${active}" data-filter="${item.id}">${escapeHTML(item.name)}</button>`;
    }).join('');
  }

  function soldNumber(product) {
    const raw = String(product.sold || '0').trim().toLowerCase();
    const num = parseFloat(raw) || 0;
    return raw.includes('k') ? num * 1000 : num;
  }

  function getVisibleProducts() {
    const q = normalize(state.query);
    let list = PRODUCTS.filter(product => {
      if (state.wishlistOnly && !state.wishlist.includes(product.id)) return false;
      if (state.category !== 'all' && product.category !== state.category) return false;
      if (!q) return true;
      const cat = CATEGORY_MAP[product.category];
      const haystack = normalize([product.name, cat ? cat.name : '', product.desc, ...(product.tags || [])].join(' '));
      return haystack.includes(q);
    });

    const sorters = {
      popular: (a, b) => soldNumber(b) - soldNumber(a) || b.rating - a.rating,
      rating: (a, b) => b.rating - a.rating || soldNumber(b) - soldNumber(a),
      'price-asc': (a, b) => a.price - b.price,
      'price-desc': (a, b) => b.price - a.price,
      discount: (a, b) => discountPercent(b) - discountPercent(a) || b.rating - a.rating
    };
    list.sort(sorters[state.sort] || sorters.popular);
    return list;
  }

  function productCardHTML(p) {
    const cat = CATEGORY_MAP[p.category];
    const activeWish = state.wishlist.includes(p.id);
    const badge = p.badge || (discountPercent(p) ? `خصم ${discountPercent(p)}%` : 'مميز');
    const badgeType = p.badgeType || 'top';
    return `
      <article class="product-card" data-id="${p.id}">
        <div class="product-media" data-view="${p.id}" style="--prod-grad:${p.grad}">
          <span class="product-badge ${badgeType}">${escapeHTML(badge)}</span>
          <span class="product-emoji" aria-hidden="true">${p.icon}</span>
          <button type="button" class="wish-btn ${activeWish ? 'active' : ''}" data-wish="${p.id}" aria-label="${activeWish ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}" aria-pressed="${activeWish}" title="المفضلة">
            <svg class="icon"><use href="#i-heart"></use></svg>
          </button>
          <span class="quick-view" aria-hidden="true">نظرة سريعة</span>
        </div>
        <div class="product-body">
          <span class="product-cat">${escapeHTML(cat ? cat.name : '')}</span>
          <button type="button" class="product-title" data-view="${p.id}">${escapeHTML(p.name)}</button>
          <div class="product-rating">
            <span class="stars" aria-hidden="true">${starsText(p.rating)}</span>
            <strong>${p.rating.toFixed(1)}</strong>
            <span class="sold">• ${escapeHTML(p.sold)} مبيع</span>
          </div>
          <div class="product-foot">
            <div class="price">
              <strong>${fmtNumber(p.price)}</strong><span class="cur">${escapeHTML(CURRENCY)}</span>
              ${p.oldPrice ? `<del>${fmtNumber(p.oldPrice)}</del>` : ''}
            </div>
            <button type="button" class="add-cart-btn" data-add="${p.id}" aria-label="أضف ${escapeHTML(p.name)} إلى السلة">
              <svg class="icon"><use href="#i-cart"></use></svg><span>أضف</span>
            </button>
          </div>
        </div>
      </article>`;
  }

  function renderProducts() {
    const grid = $('#productsGrid');
    const empty = $('#emptyProducts');
    if (!grid || !empty) return;
    const list = getVisibleProducts();
    const countEl = $('#resultsCount');
    if (countEl) countEl.textContent = String(list.length);

    grid.innerHTML = list.map(productCardHTML).join('');
    const isEmpty = list.length === 0;
    empty.hidden = !isEmpty;
    grid.hidden = isEmpty;
    grid.style.display = isEmpty ? 'none' : '';

    const emptyTitle = $('#emptyProducts h3');
    const emptyText = $('#emptyProducts p');
    if (isEmpty && emptyTitle && emptyText) {
      if (state.wishlistOnly) {
        emptyTitle.textContent = 'لا توجد عناصر في المفضلة';
        emptyText.textContent = 'أضف بعض المنتجات إلى المفضلة لتظهر لك هنا.';
      } else {
        emptyTitle.textContent = 'لا توجد منتجات مطابقة';
        emptyText.textContent = 'جرّب كلمة بحث مختلفة أو اختر تصنيفاً آخر.';
      }
    }
  }

  // ----------------------------
  // الشارات والتحديثات
  // ----------------------------
  function cartCount() {
    return Object.values(state.cart).reduce((sum, qty) => sum + Number(qty || 0), 0);
  }
  function cartSubtotal() {
    return Object.entries(state.cart).reduce((sum, [id, qty]) => {
      const p = PRODUCT_MAP[id];
      return sum + (p ? p.price * qty : 0);
    }, 0);
  }
  function cartDiscount(subtotal) {
    return state.couponApplied ? subtotal * DISCOUNT_RATE : 0;
  }

  function updateBadges() {
    const cc = cartCount();
    const cartCountEl = $('#cartCount');
    if (cartCountEl) {
      cartCountEl.textContent = String(cc);
      cartCountEl.classList.toggle('show', cc > 0);
    }
    const wc = state.wishlist.length;
    const wishCountEl = $('#wishCount');
    if (wishCountEl) {
      wishCountEl.textContent = String(wc);
      wishCountEl.classList.toggle('show', wc > 0);
    }
    const wishBtn = $('#wishBtn');
    if (wishBtn) wishBtn.classList.toggle('active', state.wishlistOnly);
    const drawerCount = $('#drawerCount');
    if (drawerCount) drawerCount.textContent = String(cc);
  }

  // ----------------------------
  // السلة
  // ----------------------------
  let orderSuccessShown = false;
  let lastOrder = null;

  function saveCart() {
    saveJSON(STORAGE.cart, state.cart);
    saveJSON(STORAGE.coupon, state.couponApplied);
  }

  function flashAddedButton(id) {
    const btn = document.querySelector(`.add-cart-btn[data-add="${id}"]`);
    if (!btn) return;
    const label = btn.querySelector('span');
    if (!label) return;
    const original = label.textContent;
    btn.classList.add('added');
    label.textContent = 'تمت الإضافة';
    clearTimeout(btn._addedTimer);
    btn._addedTimer = setTimeout(() => {
      btn.classList.remove('added');
      label.textContent = original;
    }, 1200);
  }

  function addToCart(id, qty = 1, options = {}) {
    const p = PRODUCT_MAP[id];
    if (!p) return;
    const amount = Math.max(1, Math.floor(Number(qty) || 1));
    state.cart[id] = Math.min(99, (state.cart[id] || 0) + amount);
    saveCart();
    updateBadges();
    renderCart();
    if (!options.silent) {
      showToast(`تمت إضافة "${p.name}" إلى السلة`, 'success');
      flashAddedButton(id);
    }
  }

  function setCartQty(id, qty) {
    if (!PRODUCT_MAP[id]) return;
    if (qty < 1) { removeFromCart(id); return; }
    state.cart[id] = Math.min(99, Math.floor(qty));
    saveCart();
    updateBadges();
    renderCart();
  }

  function removeFromCart(id) {
    if (!state.cart[id]) return;
    const name = PRODUCT_MAP[id] ? PRODUCT_MAP[id].name : '';
    delete state.cart[id];
    if (cartCount() === 0) state.couponApplied = false;
    saveCart();
    updateBadges();
    renderCart();
    if (name) showToast(`تمت إزالة "${name}" من السلة`, 'info');
  }

  function cartItemHTML(p, qty) {
    return `
      <div class="cart-item" data-id="${p.id}">
        <div class="cart-item-media" style="background:${p.grad}" aria-hidden="true">${p.icon}</div>
        <div class="cart-item-info">
          <strong>${escapeHTML(p.name)}</strong>
          <small>${escapeHTML(CATEGORY_MAP[p.category] ? CATEGORY_MAP[p.category].name : '')} • ${formatPrice(p.price)} للوحدة</small>
          <div class="cart-item-foot">
            <div class="qty-stepper" aria-label="الكمية">
              <button type="button" data-dec="${p.id}" aria-label="تقليل الكمية">−</button>
              <span>${qty}</span>
              <button type="button" data-inc="${p.id}" aria-label="زيادة الكمية">+</button>
            </div>
            <span class="cart-item-price">${formatPrice(p.price * qty)}</span>
          </div>
        </div>
        <button type="button" class="cart-remove" data-remove="${p.id}" aria-label="إزالة ${escapeHTML(p.name)} من السلة">
          <svg class="icon"><use href="#i-trash"></use></svg>
        </button>
      </div>`;
  }

  function renderCart() {
    const drawer = $('#cartDrawer');
    if (!drawer) return;
    const items = Object.entries(state.cart).filter(([id]) => PRODUCT_MAP[id]);
    const itemsWrap = $('#cartItems');
    const empty = $('#cartEmpty');
    const body = $('#cartBody');
    const foot = $('#cartFooter');
    const success = $('#orderSuccess');

    // حالة نجاح الطلب
    if (orderSuccessShown && lastOrder) {
      body.hidden = true;
      foot.hidden = true;
      success.hidden = false;
      const orderIdEl = $('#orderId');
      const orderTotalEl = $('#orderTotal');
      if (orderIdEl) orderIdEl.textContent = lastOrder.id;
      if (orderTotalEl) orderTotalEl.textContent = formatPrice(lastOrder.total);
      updateBadges();
      return;
    }
    success.hidden = true;
    body.hidden = false;

    if (items.length === 0) {
      itemsWrap.innerHTML = '';
      empty.hidden = false;
      foot.hidden = true;
      updateBadges();
      return;
    }

    empty.hidden = true;
    foot.hidden = false;
    itemsWrap.innerHTML = items.map(([id, qty]) => cartItemHTML(PRODUCT_MAP[id], qty)).join('');

    const subtotal = cartSubtotal();
    const discount = cartDiscount(subtotal);
    const total = Math.max(0, subtotal - discount);

    $('#cartSubtotal').textContent = formatPrice(subtotal);
    const discountRow = $('#discountRow');
    discountRow.hidden = !state.couponApplied;
    $('#cartDiscount').textContent = '-' + formatPrice(discount);
    $('#cartTotal').textContent = formatPrice(total);

    const couponInput = $('#couponInput');
    const msg = $('#couponMsg');
    if (couponInput) couponInput.value = state.couponApplied ? COUPON : '';
    if (msg) {
      if (state.couponApplied) {
        msg.textContent = `تم تطبيق كود ${COUPON} — خصم ${DISCOUNT_PERCENT}%`;
        msg.className = 'coupon-msg ok';
      } else {
        msg.textContent = '';
        msg.className = 'coupon-msg';
      }
    }
    updateBadges();
  }

  function applyCoupon() {
    const input = $('#couponInput');
    const msg = $('#couponMsg');
    if (!input) return;
    const code = input.value.trim().toUpperCase();
    if (!code) {
      if (msg) { msg.textContent = 'أدخل كود الخصم أولاً.'; msg.className = 'coupon-msg err'; }
      return;
    }
    if (code === COUPON) {
      state.couponApplied = true;
      saveCart();
      renderCart();
      showToast('تم تطبيق الخصم بنجاح 🎉', 'success');
      return;
    }
    state.couponApplied = false;
    saveCart();
    renderCart();
    const msgAfter = $('#couponMsg');
    if (msgAfter) { msgAfter.textContent = 'كود الخصم غير صحيح.'; msgAfter.className = 'coupon-msg err'; }
    showToast('كود الخصم غير صحيح', 'error');
  }

  function checkout() {
    if (cartCount() === 0) return;
    const subtotal = cartSubtotal();
    const total = Math.max(0, subtotal - cartDiscount(subtotal));
    lastOrder = {
      id: '#ORD-' + Math.floor(100000 + Math.random() * 900000),
      total
    };
    state.cart = {};
    state.couponApplied = false;
    orderSuccessShown = true;
    saveCart();
    updateBadges();
    renderCart();
    showToast('تم استلام طلبك بنجاح (تجريبي)', 'success');
  }

  // ----------------------------
  // نافذة المنتج
  // ----------------------------
  let lastFocusBeforeModal = null;

  function syncNoScroll() {
    const modalOpen = $('#productModal') && $('#productModal').classList.contains('show');
    const cartOpen = $('#cartDrawer') && $('#cartDrawer').classList.contains('open');
    const mobileOpen = $('#mobileDrawer') && $('#mobileDrawer').classList.contains('open');
    document.body.classList.toggle('no-scroll', !!(modalOpen || cartOpen || mobileOpen));
  }

  function openProductModal(id) {
    const p = PRODUCT_MAP[id];
    if (!p) return;
    const modal = $('#productModal');
    const content = $('#modalContent');
    const cat = CATEGORY_MAP[p.category];
    const activeWish = state.wishlist.includes(id);
    state.modalProductId = id;
    state.modalQty = 1;
    lastFocusBeforeModal = document.activeElement;

    content.innerHTML = `
      <div class="modal-product">
        <div class="modal-media" style="--prod-grad:${p.grad}">
          <span class="modal-emoji" aria-hidden="true">${p.icon}</span>
          <span class="modal-badge">${escapeHTML(p.badge || 'مميز')}</span>
        </div>
        <div class="modal-info">
          <span class="modal-cat">${escapeHTML(cat ? cat.name : '')}</span>
          <h2 class="modal-title" id="modalTitle">${escapeHTML(p.name)}</h2>
          <div class="modal-meta">
            <span class="stars" aria-hidden="true">${starsText(p.rating)}</span>
            <strong>${p.rating.toFixed(1)}</strong>
            <span>• ${escapeHTML(p.sold)} مبيع</span>
            <span>• تسليم فوري</span>
          </div>
          <p class="modal-desc">${escapeHTML(p.desc)}</p>
          <ul class="modal-features">
            ${(p.features || []).map(f => `<li><svg class="icon"><use href="#i-check"></use></svg><span>${escapeHTML(f)}</span></li>`).join('')}
          </ul>
          <div class="modal-price-row">
            <div class="modal-price">
              <strong>${fmtNumber(p.price)}</strong><span class="cur">${escapeHTML(CURRENCY)}</span>
              ${p.oldPrice ? `<del>${fmtNumber(p.oldPrice)}</del>` : ''}
            </div>
            ${p.oldPrice ? `<span class="save-chip">وفّر ${fmtNumber(p.oldPrice - p.price)} ${escapeHTML(CURRENCY)}</span>` : ''}
          </div>
          <div class="modal-buy">
            <div class="modal-qty" aria-label="الكمية">
              <button type="button" id="modalDec" aria-label="تقليل الكمية">−</button>
              <span id="modalQtyEl">1</span>
              <button type="button" id="modalInc" aria-label="زيادة الكمية">+</button>
            </div>
            <button type="button" class="btn btn-primary" id="modalAddBtn">
              <svg class="icon"><use href="#i-cart"></use></svg> أضف إلى السلة
            </button>
            <button type="button" class="modal-wish ${activeWish ? 'active' : ''}" id="modalWishBtn" aria-label="${activeWish ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}" aria-pressed="${activeWish}">
              <svg class="icon"><use href="#i-heart"></use></svg>
            </button>
          </div>
          <div class="modal-delivery">
            <svg class="icon"><use href="#i-bolt"></use></svg>
            تسليم رقمي فوري • ضمان استبدال في حال وجود أي مشكلة
          </div>
        </div>
      </div>`;

    const qtyEl = $('#modalQtyEl');
    const setQty = (q) => {
      state.modalQty = Math.max(1, Math.min(99, q));
      qtyEl.textContent = String(state.modalQty);
    };
    $('#modalDec').addEventListener('click', () => setQty(state.modalQty - 1));
    $('#modalInc').addEventListener('click', () => setQty(state.modalQty + 1));
    $('#modalAddBtn').addEventListener('click', () => {
      const qty = state.modalQty;
      closeProductModal();
      addToCart(id, qty);
    });
    $('#modalWishBtn').addEventListener('click', () => {
      toggleWishlist(id);
      const btn = $('#modalWishBtn');
      if (btn) {
        const active = state.wishlist.includes(id);
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', String(active));
        btn.setAttribute('aria-label', active ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة');
      }
    });

    modal.classList.add('show');
    modal.setAttribute('aria-hidden', 'false');
    syncNoScroll();
    const panel = modal.querySelector('.modal-panel');
    if (panel) panel.focus({ preventScroll: true });
  }

  function closeProductModal() {
    const modal = $('#productModal');
    if (!modal || !modal.classList.contains('show')) return;
    modal.classList.remove('show');
    modal.setAttribute('aria-hidden', 'true');
    state.modalProductId = null;
    syncNoScroll();
    if (lastFocusBeforeModal && typeof lastFocusBeforeModal.focus === 'function') {
      lastFocusBeforeModal.focus({ preventScroll: true });
    }
    lastFocusBeforeModal = null;
  }

  // ----------------------------
  // المفضلة
  // ----------------------------
  function toggleWishlist(id) {
    const p = PRODUCT_MAP[id];
    if (!p) return;
    const idx = state.wishlist.indexOf(id);
    if (idx >= 0) {
      state.wishlist.splice(idx, 1);
      showToast(`تمت إزالة "${p.name}" من المفضلة`, 'info');
    } else {
      state.wishlist.push(id);
      showToast(`تمت إضافة "${p.name}" إلى المفضلة`, 'success');
    }
    saveJSON(STORAGE.wishlist, state.wishlist);
    updateBadges();
    renderProducts();
  }

  // ----------------------------
  // الطبقات: السلة، قائمة الجوال، القناع
  // ----------------------------
  function showOverlay() { const el = $('#overlay'); if (el) el.classList.add('show'); }
  function hideOverlay() { const el = $('#overlay'); if (el) el.classList.remove('show'); }

  function openCart() {
    if ($('#mobileDrawer') && $('#mobileDrawer').classList.contains('open')) closeMobileDrawer(false);
    orderSuccessShown = false;
    renderCart();
    const drawer = $('#cartDrawer');
    if (!drawer) return;
    drawer.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
    showOverlay();
    syncNoScroll();
    const closeBtn = $('#cartClose');
    if (closeBtn) closeBtn.focus({ preventScroll: true });
  }
  function closeCart() {
    const drawer = $('#cartDrawer');
    if (!drawer) return;
    drawer.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
    const mobileOpen = $('#mobileDrawer') && $('#mobileDrawer').classList.contains('open');
    if (!mobileOpen) hideOverlay();
    syncNoScroll();
  }
  function openMobileDrawer() {
    const drawer = $('#mobileDrawer');
    if (!drawer) return;
    drawer.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
    showOverlay();
    syncNoScroll();
    const closeBtn = $('#mobileClose');
    if (closeBtn) closeBtn.focus({ preventScroll: true });
  }
  function closeMobileDrawer(restoreFocus = true) {
    const drawer = $('#mobileDrawer');
    if (!drawer || !drawer.classList.contains('open')) return;
    drawer.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
    const cartOpen = $('#cartDrawer') && $('#cartDrawer').classList.contains('open');
    if (!cartOpen) hideOverlay();
    syncNoScroll();
    if (restoreFocus) {
      const menuBtn = $('#menuBtn');
      if (menuBtn) menuBtn.focus({ preventScroll: true });
    }
  }

  // ----------------------------
  // البحث والتصنيفات
  // ----------------------------
  function scrollToProducts() {
    const target = $('#products');
    if (!target) return;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }

  function syncSearchInputs(value) {
    ['headerSearch', 'heroSearch'].forEach(id => {
      const el = $('#' + id);
      if (el && el.value !== value) el.value = value;
    });
  }

  function applySearch(value, options = {}) {
    state.query = value || '';
    state.category = 'all';
    state.wishlistOnly = false;
    syncSearchInputs(state.query);
    renderCategories();
    renderFilterChips();
    renderProducts();
    updateBadges();
    if (options.scroll) scrollToProducts();
  }

  function selectCategory(categoryId, scroll = true) {
    state.category = categoryId || 'all';
    state.wishlistOnly = false;
    state.query = '';
    syncSearchInputs('');
    renderCategories();
    renderFilterChips();
    renderProducts();
    updateBadges();
    if (scroll) scrollToProducts();
  }

  function resetFilters() {
    state.query = '';
    state.category = 'all';
    state.wishlistOnly = false;
    state.sort = 'popular';
    syncSearchInputs('');
    const sortSelect = $('#sortSelect');
    if (sortSelect) sortSelect.value = 'popular';
    renderCategories();
    renderFilterChips();
    renderProducts();
    updateBadges();
    showToast('تم عرض جميع المنتجات', 'info');
  }

  function toggleWishlistOnly() {
    if (state.wishlist.length === 0 && !state.wishlistOnly) {
      showToast('قائمة المفضلة فارغة — أضف بعض المنتجات أولاً', 'info');
      return;
    }
    state.wishlistOnly = !state.wishlistOnly;
    if (state.wishlistOnly) {
      state.category = 'all';
      state.query = '';
      syncSearchInputs('');
    }
    renderCategories();
    renderFilterChips();
    renderProducts();
    updateBadges();
    if (state.wishlistOnly) {
      showToast('عرض المفضلة فقط', 'info');
      scrollToProducts();
    } else {
      showToast('عرض جميع المنتجات', 'info');
    }
  }

  // ----------------------------
  // الوضع الليلي
  // ----------------------------
  function applyTheme(theme) {
    const mode = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = mode;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', mode === 'dark' ? '#0b0814' : '#2e1065');
    const btn = $('#themeToggle');
    if (btn) {
      const label = mode === 'dark' ? 'التبديل إلى الوضع النهاري' : 'التبديل إلى الوضع الليلي';
      btn.setAttribute('aria-label', label);
      btn.setAttribute('title', label);
    }
  }
  function initTheme() {
    const saved = loadJSON(STORAGE.theme, null);
    applyTheme(typeof saved === 'string' ? saved : 'light');
  }
  function toggleTheme() {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    saveJSON(STORAGE.theme, next);
    showToast(next === 'dark' ? 'تم تفعيل الوضع الليلي 🌙' : 'تم تفعيل الوضع النهاري ☀️', 'info');
  }

  // ----------------------------
  // الشريط العلوي + النسخ + العدّاد
  // ----------------------------
  function initTopbar() {
    const topbar = $('#topbar');
    if (!topbar) return;
    if (loadJSON(STORAGE.topbar, 'visible') === 'hidden') topbar.classList.add('hidden');
    const close = $('#topbarClose');
    if (close) close.addEventListener('click', () => {
      topbar.classList.add('hidden');
      saveJSON(STORAGE.topbar, 'hidden');
    });
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch { /* جرّب الطريقة البديلة */ }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch { return false; }
  }

  function initCopyButtons() {
    document.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-copy]');
      if (!btn) return;
      const text = btn.dataset.copy || '';
      const ok = await copyText(text);
      showToast(ok ? `تم نسخ كود الخصم ${text}` : 'تعذر نسخ الكود', ok ? 'success' : 'error');
    });
  }

  function initCountdown() {
    const hEl = $('#cdH'), mEl = $('#cdM'), sEl = $('#cdS');
    if (!hEl || !mEl || !sEl) return;
    const pad = (n) => String(n).padStart(2, '0');
    const tick = () => {
      const now = new Date();
      const target = new Date(now);
      target.setHours(23, 59, 59, 999);
      const diff = Math.max(0, Math.floor((target.getTime() - now.getTime()) / 1000));
      hEl.textContent = pad(Math.floor(diff / 3600));
      mEl.textContent = pad(Math.floor((diff % 3600) / 60));
      sEl.textContent = pad(diff % 60);
    };
    tick();
    setInterval(tick, 1000);
  }

  // ----------------------------
  // الدعم + الأسئلة + الظهور عند التمرير
  // ----------------------------
  function initSupport() {
    const widget = $('#supportWidget'), btn = $('#supportBtn'), panel = $('#supportPanel'), closeBtn = $('#supportPanelClose');
    if (!widget || !btn || !panel) return;
    const setOpen = (open) => {
      panel.hidden = !open;
      btn.setAttribute('aria-expanded', String(open));
    };
    btn.addEventListener('click', () => setOpen(panel.hidden));
    closeBtn?.addEventListener('click', () => setOpen(false));
    $$('[data-support-close]').forEach(el => el.addEventListener('click', () => setOpen(false)));
    const chatBtn = $('#supportChatBtn');
    chatBtn?.addEventListener('click', () => {
      setOpen(false);
      const wa = String(SETTINGS.whatsapp || '').replace(/\D+/g, '');
      if (wa) {
        window.open(`https://wa.me/${wa}`, '_blank', 'noopener');
        return;
      }
      showToast('هذه واجهة تجريبية — اربط رقم واتساب متجرك من لوحة التحكم لتفعيل المحادثة المباشرة', 'info');
    });
    document.addEventListener('click', (e) => {
      if (!panel.hidden && !e.target.closest('#supportWidget')) setOpen(false);
    });
  }

  function initFaq() {
    const items = $$('.faq-item');
    items.forEach(item => item.addEventListener('toggle', () => {
      if (item.open) items.forEach(other => { if (other !== item) other.open = false; });
    }));
  }

  function initReveal() {
    const els = $$('[data-reveal]');
    if (!els.length) return;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !('IntersectionObserver' in window)) {
      els.forEach(el => el.classList.add('in'));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    els.forEach(el => observer.observe(el));
  }

  function initScrollEffects() {
    const header = $('#siteHeader'), toTop = $('#toTop');
    const sections = ['home', 'categories', 'products', 'offers', 'signer', 'reviews']
      .map(id => document.getElementById(id)).filter(Boolean);
    const navLinks = $$('.main-nav a');
    const onScroll = () => {
      const y = window.scrollY || window.pageYOffset || 0;
      if (header) header.classList.toggle('scrolled', y > 8);
      if (toTop) toTop.classList.toggle('show', y > 600);
      let currentId = 'home';
      sections.forEach(sec => {
        if (sec.getBoundingClientRect().top <= 150) currentId = sec.id;
      });
      navLinks.forEach(link => {
        link.classList.toggle('active', link.getAttribute('href') === '#' + currentId);
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    toTop?.addEventListener('click', () => {
      const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    });
  }

  // ----------------------------
  // تثبيت التطبيقات (IPA) — الزائر يختار ملف IPA فقط، والشهادة محفوظة في لوحة التحكم
  // ----------------------------
  const ipaInput = $('#ipaFile');
  let signTimer = null;
  let signCreepTimer = null;
  let signingInProgress = false;
  let selectedIpa = null;
  // 'demo' = لا يوجد خادم (محاكاة واضحة)، 'live' = خادم zsign جاهز، 'unavailable' = الخادم يعمل لكن zsign مفقود
  let signerMode = 'demo';
  let signerInfo = null;
  let signerProbe = null;
  let signerProbeDone = false;

  const SIGNER_HTML = {
    probing: '<svg class="icon"><use href="#i-shield"></use></svg><span><strong>جارٍ التحقق من خدمة التثبيت...</strong> نفحص إن كان خادم التوقيع المحلي متصلاً وهل توجد شهادة محفوظة.</span>',
    liveReady: '<svg class="icon"><use href="#i-shield"></use></svg><span><strong>خدمة التثبيت مفعّلة:</strong> يتم توقيع ملف IPA فعلياً عبر <code class="ltr">zsign __VER__</code> على خادم المتجر بشهادة التوقيع المعتمدة، ولا تُرسل ملفاتك إلى أي خدمة خارجية. تُحذف الملفات المرفوعة بعد التوقيع.</span>',
    liveNoCert: '<svg class="icon"><use href="#i-shield"></use></svg><span><strong>خدمة التثبيت غير مفعّلة حالياً:</strong> لم يضف صاحب المتجر شهادة التوقيع بعد. تُضاف من لوحة التحكم ← تبويب «الشهادة» ثم يعمل التثبيت للجميع.</span>',
    liveExpired: '<svg class="icon"><use href="#i-shield"></use></svg><span><strong>شهادة التوقيع منتهية الصلاحية:</strong> يلزم صاحب المتجر تحديثها من لوحة التحكم ← تبويب «الشهادة» قبل تثبيت التطبيقات.</span>',
    unavailable: '<svg class="icon"><use href="#i-shield"></use></svg><span><strong>أداة zsign غير متوفرة:</strong> الخادم يعمل لكن تعذّر تشغيل <code class="ltr">zsign.exe</code> من مجلد <code class="ltr">signer</code>؛ التوقيع الحقيقي معطّل حالياً.</span>',
    demo: '<svg class="icon"><use href="#i-shield"></use></svg><span><strong>وضع تجريبي:</strong> لا يوجد خادم توقيع متصل، لذا لن يُوقَّع أي ملف ولن يعمل التثبيت. شغّل <code class="ltr">start-store.bat</code> وافتح المتجر من <code class="ltr">http://127.0.0.1:8787</code> للتفعيل.</span>'
  };

  function certState() {
    if (signerMode !== 'live' || !signerInfo) return 'none';
    if (!signerInfo.certConfigured) return 'missing';
    if (signerInfo.certExpired) return 'expired';
    return 'ready';
  }
  function installReady() { return signerMode === 'live' && certState() === 'ready'; }
  function pickerEnabled() {
    if (signingInProgress || !signerProbeDone) return false;
    return installReady() || signerMode === 'demo';
  }

  async function probeSignerBackend() {
    if (!/^https?:$/.test(location.protocol)) return 'demo';
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 4000);
    try {
      const res = await fetch('api/health', { cache: 'no-store', signal: ctrl.signal });
      if (!res.ok) throw new Error('bad status');
      const data = await res.json();
      if (data && data.ok && data.service === 'appstore-signer') {
        signerInfo = data;
        signerMode = data.zsign ? 'live' : 'unavailable';
        return signerMode;
      }
      throw new Error('not signer backend');
    } catch {
      signerInfo = null;
      signerMode = 'demo';
      return signerMode;
    } finally {
      clearTimeout(timer);
    }
  }

  function applySignerModeUI() {
    const cState = certState();
    let key = 'probing';
    if (signerProbeDone) {
      key = 'demo';
      if (signerMode === 'live') key = cState === 'ready' ? 'liveReady' : cState === 'expired' ? 'liveExpired' : 'liveNoCert';
      else if (signerMode === 'unavailable') key = 'unavailable';
    }

    const note = $('#signerModeNote');
    if (note) {
      note.classList.toggle('live', key === 'liveReady');
      note.classList.toggle('unavailable', key === 'liveNoCert' || key === 'liveExpired' || key === 'unavailable');
      let html = SIGNER_HTML[key] || SIGNER_HTML.demo;
      if (key === 'liveReady') {
        const rawVer = signerInfo && signerInfo.zsignVersion ? String(signerInfo.zsignVersion) : '';
        const ver = /^[0-9A-Za-z.\-]{1,20}$/.test(rawVer) ? ' ' + rawVer : '';
        html = html.replace('__VER__', ver);
        const maxMb = signerInfo && Number(signerInfo.maxUploadMB) > 0 ? Math.round(Number(signerInfo.maxUploadMB)) : 0;
        if (maxMb) {
          const limitHtml = `<span class="install-limit">الحد الأقصى لملف IPA: ${maxMb} ميجابايت.</span>`;
          html = /<\/span>$/.test(html) ? html.replace(/<\/span>$/, limitHtml + '</span>') : html + limitHtml;
        }
      }
      note.innerHTML = html;
    }

    const btn = $('#installPickBtn');
    const canPick = pickerEnabled();
    if (btn) {
      btn.disabled = !canPick;
      btn.classList.toggle('is-disabled', !canPick && !signingInProgress);
      btn.classList.toggle('is-busy', signingInProgress);
      btn.setAttribute('aria-disabled', String(!canPick));
      btn.setAttribute('aria-busy', String(signingInProgress));
    }
    const hint = $('#installHint');
    if (hint && !signingInProgress) {
      if (!signerProbeDone) hint.textContent = 'جارٍ التحقق من خدمة التثبيت...';
      else if (signerMode === 'demo') hint.textContent = 'وضع تجريبي — اختر ملف IPA لتجربة الواجهة دون تثبيت';
      else if (signerMode === 'unavailable') hint.textContent = 'أداة التوقيع غير متوفرة على الخادم';
      else if (cState === 'missing') hint.textContent = 'خدمة التثبيت غير مفعّلة حالياً';
      else if (cState === 'expired') hint.textContent = 'شهادة التوقيع منتهية — حدّثها من لوحة التحكم';
      else hint.textContent = 'اضغط لاختيار ملف .ipa وبدء التوقيع تلقائياً';
    }
  }

  function stopSignCreep() {
    if (signCreepTimer) {
      clearInterval(signCreepTimer);
      signCreepTimer = null;
    }
  }
  function startSignCreep(from, to) {
    stopSignCreep();
    let cur = from;
    signCreepTimer = setInterval(() => {
      cur = Math.min(to, cur + (to - cur) * 0.07);
      setSignProgress(cur, 'جارٍ توقيع الحزمة عبر zsign...', 3);
    }, 650);
  }

  function uploadToSigner(kind, file, onProgress) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', 'api/upload?kind=' + encodeURIComponent(kind) + '&name=' + encodeURIComponent(file.name));
      xhr.setRequestHeader('Content-Type', 'application/octet-stream');
      xhr.responseType = 'json';
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable && onProgress) onProgress(e.loaded / e.total);
      };
      xhr.onload = () => {
        const data = xhr.response;
        if (xhr.status >= 200 && xhr.status < 300 && data && data.ok) resolve(data);
        else reject(new Error((data && data.message) || 'تعذر رفع الملف إلى خادم التوقيع (' + xhr.status + ').'));
      };
      xhr.onerror = () => reject(new Error('تعذر الاتصال بخادم التوقيع أثناء رفع الملف. تأكد أن الخادم ما زال يعمل.'));
      xhr.onabort = () => reject(new Error('تم إلغاء رفع الملف.'));
      xhr.send(file);
    });
  }

  async function apiJson(url, options) {
    let res;
    try {
      res = await fetch(url, Object.assign({ cache: 'no-store' }, options || {}));
    } catch {
      throw new Error('تعذر الاتصال بخادم التوقيع. تأكد أن الخادم ما زال يعمل.');
    }
    let data = null;
    try { data = await res.json(); } catch { data = null; }
    if (!res.ok || !data || data.ok === false) {
      throw new Error((data && data.message) || 'فشل الطلب على خادم التوقيع (' + res.status + ').');
    }
    return data;
  }

  async function runLiveSigning({ ipa }) {
    setSignProgress(4, 'جارٍ رفع ملف التطبيق (IPA)...', 2);
    const upIpa = await uploadToSigner('ipa', ipa, (f) => {
      setSignProgress(4 + Math.round(f * 52), 'جارٍ رفع ملف التطبيق (IPA)...', 2);
    });
    setSignProgress(58, 'جارٍ توقيع الحزمة بشهادة المتجر...', 3);
    startSignCreep(58, 92);
    let data;
    try {
      data = await apiJson('api/sign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ipaId: upIpa.id })
      });
    } finally {
      stopSignCreep();
    }
    if (!data.job) throw new Error('لم يُرجع خادم التوقيع بيانات التطبيق الموقّع.');
    setSignProgress(96, 'جارٍ تجهيز رابط التثبيت...', 4);
    await new Promise((r) => setTimeout(r, 200));
    setSignProgress(100, 'التطبيق جاهز للتثبيت.', 5);
    return data.job;
  }

  function formatBytes(bytes) {
    if (!bytes && bytes !== 0) return '';
    const units = ['B', 'KB', 'MB', 'GB'];
    let i = 0;
    let n = bytes;
    while (n >= 1024 && i < units.length - 1) { n /= 1024; i++; }
    const value = i === 0 ? n : n.toFixed(n >= 10 ? 1 : 2);
    return `${value} ${units[i]}`;
  }

  function setSignProgress(percent, status, activeStep) {
    const p = Math.max(0, Math.min(100, percent));
    const wrap = $('#signProgress');
    if (wrap) wrap.classList.remove('error');
    const fill = $('#progressFill');
    const pct = $('#progressPercent');
    const statusEl = $('#statusText');
    if (fill) fill.style.width = p + '%';
    if (pct) pct.textContent = p + '%';
    if (statusEl) statusEl.textContent = status;
    const bar = $('#signProgress .progress-bar');
    if (bar) bar.setAttribute('aria-valuenow', String(p));
    $$('#signProgress .step').forEach(stepEl => {
      const s = Number(stepEl.dataset.step);
      stepEl.classList.toggle('done', activeStep > s);
      stepEl.classList.toggle('active', activeStep === s);
    });
  }

  function resetResultState() {
    const resultCard = $('#resultCard');
    if (resultCard) resultCard.classList.remove('demo');
    const downloadLink = $('#downloadLink');
    if (downloadLink) {
      downloadLink.hidden = true;
      downloadLink.setAttribute('href', '#');
      downloadLink.removeAttribute('download');
    }
    const installLink = $('#installLink');
    if (installLink) {
      installLink.setAttribute('href', '#');
      installLink.dataset.manifest = '';
      delete installLink.dataset.live;
    }
    const actions = $('#resultActions');
    if (actions) actions.hidden = true;
    const note = $('#resultNote');
    if (note) { note.hidden = true; note.textContent = ''; }
    const copyLabel = $('#copyManifestLabel');
    if (copyLabel) copyLabel.textContent = 'نسخ رابط التثبيت';
    const icon = $('#resultIcon');
    if (icon) icon.textContent = '✅';
    const title = $('#resultTitle');
    if (title) title.textContent = 'التطبيق جاهز للتثبيت';
  }

  function renderSelectedIpa() {
    const fileEl = $('#installFile');
    const nameEl = $('#ipaName');
    const sizeEl = $('#ipaSize');
    if (!selectedIpa) {
      if (fileEl) fileEl.hidden = true;
      if (nameEl) nameEl.textContent = '—';
      if (sizeEl) sizeEl.textContent = '';
      return;
    }
    if (fileEl) fileEl.hidden = false;
    if (nameEl) nameEl.textContent = selectedIpa.name;
    if (sizeEl) sizeEl.textContent = formatBytes(selectedIpa.size);
  }

  function clearSelectedIpa() {
    if (signingInProgress) return;
    selectedIpa = null;
    renderSelectedIpa();
    const progress = $('#signProgress');
    const result = $('#resultCard');
    if (progress) progress.classList.remove('show', 'error');
    if (result) result.classList.remove('show');
    resetResultState();
    setSignProgress(0, 'بانتظار ملف التطبيق...', 0);
  }

  function setSignBusy(busy, label) {
    signingInProgress = busy;
    const btn = $('#installPickBtn');
    if (btn) {
      const canPick = pickerEnabled();
      btn.disabled = !canPick;
      btn.classList.toggle('is-busy', busy);
      btn.classList.toggle('is-disabled', !busy && !canPick);
      btn.setAttribute('aria-busy', String(busy));
      btn.setAttribute('aria-disabled', String(!canPick));
    }
    const hint = $('#installHint');
    if (hint && busy) hint.textContent = label || 'جارٍ المعالجة...';
    if (!busy) applySignerModeUI();
  }

  function showPickerBlockedMessage() {
    if (signerMode === 'unavailable') {
      showToast('أداة zsign غير متوفرة على الخادم — تعذّر تثبيت التطبيقات حالياً.', 'error');
    } else if (certState() === 'expired') {
      showToast('شهادة التوقيع منتهية الصلاحية — يلزم تحديثها من لوحة التحكم (تبويب «الشهادة»).', 'info');
    } else {
      showToast('خدمة تثبيت التطبيقات غير مفعّلة بعد — يلزم إضافة شهادة التوقيع من لوحة التحكم (تبويب «الشهادة»).', 'info');
    }
  }

  function finishSigningLive(job) {
    stopSignCreep();
    resetResultState();
    setSignBusy(false);
    const installLink = $('#installLink');
    if (installLink) {
      installLink.href = job.installUrl || '#';
      installLink.dataset.manifest = job.manifestUrl || '';
      installLink.dataset.live = '1';
    }
    const downloadLink = $('#downloadLink');
    if (downloadLink && job.downloadUrl) {
      downloadLink.href = job.downloadUrl;
      downloadLink.hidden = false;
    }
    const actions = $('#resultActions');
    if (actions) actions.hidden = false;
    const icon = $('#resultIcon');
    if (icon) icon.textContent = '✅';
    const title = $('#resultTitle');
    if (title) title.textContent = 'التطبيق جاهز للتثبيت';
    const meta = $('#resultMeta');
    if (meta) {
      meta.textContent = `${job.appName} • ${job.bundleId} • الإصدار ${job.appVersion || '1.0'} • ${formatBytes(job.size)}`;
    }
    const note = $('#resultNote');
    if (note) {
      note.hidden = false;
      note.textContent = 'اضغط «تثبيت التطبيق» من جهاز الآيفون المفتوح على نفس الشبكة (أو عبر رابط HTTPS عام) لبدء التثبيت المباشر. يمكنك أيضاً تنزيل ملف IPA الموقّع.';
    }
    const resultCard = $('#resultCard');
    if (resultCard) {
      resultCard.classList.add('show');
      const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      setTimeout(() => resultCard.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' }), 80);
    }
    showToast('تم توقيع التطبيق — جاهز للتثبيت', 'success');
  }

  function finishSigningDemo(info) {
    setSignBusy(false);
    resetResultState();
    const icon = $('#resultIcon');
    if (icon) icon.textContent = '🧪';
    const title = $('#resultTitle');
    if (title) title.textContent = 'اكتملت المحاكاة (وضع تجريبي)';
    const meta = $('#resultMeta');
    if (meta) {
      meta.textContent = `${info.customName || info.ipaName} • ${formatBytes(info.ipaSize)} • لم يُوقَّع أي ملف`;
    }
    const note = $('#resultNote');
    if (note) {
      note.hidden = false;
      note.textContent = 'هذه النتيجة للعرض فقط في الوضع التجريبي: لم يُرفع ملفك ولم يُوقَّع ولا يمكن تثبيته. شغّل start-store.bat ثم افتح المتجر من http://127.0.0.1:8787 وأضف الشهادة من لوحة التحكم.';
    }
    const resultCard = $('#resultCard');
    if (resultCard) {
      resultCard.classList.add('show', 'demo');
      const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      setTimeout(() => resultCard.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' }), 80);
    }
    showToast('وضع تجريبي — لم يتم توقيع أي ملف', 'info');
  }

  function failSigning(message) {
    stopSignCreep();
    setSignBusy(false);
    const progress = $('#signProgress');
    if (progress) {
      progress.classList.add('show');
      progress.classList.remove('error');
      void progress.offsetWidth;
      progress.classList.add('error');
    }
    const statusEl = $('#statusText');
    if (statusEl) statusEl.textContent = message;
    const pct = $('#progressPercent');
    if (pct) pct.textContent = 'خطأ';
    const result = $('#resultCard');
    if (result) result.classList.remove('show');
    showToast(message, 'error');
  }

  function runDemoSigning(info) {
    const steps = [
      { p: 22, s: 'جارٍ التحقق من الملف...', step: 1, d: 550 },
      { p: 48, s: 'جارٍ محاكاة رفع ملف IPA...', step: 2, d: 900 },
      { p: 74, s: 'جارٍ محاكاة التوقيع...', step: 3, d: 1000 },
      { p: 92, s: 'جارٍ محاكاة تجهيز التثبيت...', step: 4, d: 800 },
      { p: 100, s: 'اكتملت المحاكاة (لم يُوقَّع أي ملف).', step: 5, d: 450 }
    ];
    let i = 0;
    const runStep = () => {
      if (i >= steps.length) {
        finishSigningDemo(info);
        return;
      }
      const st = steps[i++];
      setSignProgress(st.p, st.s, st.step);
      signTimer = setTimeout(runStep, st.d);
    };
    signTimer = setTimeout(runStep, 350);
  }

  async function startSigning(file) {
    if (signingInProgress) return;
    selectedIpa = file;
    renderSelectedIpa();
    setSignBusy(true, 'جارٍ التحقق من الملف...');
    const result = $('#resultCard');
    if (result) result.classList.remove('show');
    resetResultState();
    const progress = $('#signProgress');
    if (progress) {
      progress.classList.add('show');
      progress.classList.remove('error');
    }
    setSignProgress(2, 'جارٍ التحقق من الملف...', 1);

    if (signerProbe) {
      try { await signerProbe; } catch { /* probe never throws */ }
    }
    applySignerModeUI();

    if (signerMode === 'unavailable') {
      failSigning('أداة zsign غير متوفرة على الخادم — تعذّر تثبيت التطبيقات حالياً.');
      return;
    }
    if (signerMode === 'live') {
      const cState = certState();
      if (cState !== 'ready') {
        failSigning(cState === 'expired'
          ? 'شهادة التوقيع المحفوظة منتهية الصلاحية. حدّثها من لوحة التحكم (تبويب «الشهادة») ثم أعد المحاولة.'
          : 'خدمة تثبيت التطبيقات غير مفعّلة بعد. أضف شهادة التوقيع من لوحة التحكم (تبويب «الشهادة») ثم أعد المحاولة.');
        return;
      }
      const maxMb = signerInfo && Number(signerInfo.maxUploadMB) > 0 ? Number(signerInfo.maxUploadMB) : 0;
      if (maxMb && file.size > maxMb * 1024 * 1024) {
        failSigning(`حجم ملف IPA يتجاوز الحد الأقصى (${Math.round(maxMb)} ميجابايت).`);
        return;
      }
      setSignBusy(true, 'جارٍ المعالجة...');
      try {
        const job = await runLiveSigning({ ipa: file });
        finishSigningLive(job);
      } catch (err) {
        failSigning((err && err.message) || 'فشل توقيع التطبيق. حاول مجدداً.');
      }
      return;
    }

    // وضع تجريبي: لا خادم متاح — محاكاة واضحة لا تدّعي توقيعاً حقيقياً
    runDemoSigning({ customName: file.name.replace(/\.ipa$/i, ''), ipaName: file.name, ipaSize: file.size });
  }

  function handleIpaPicked(file) {
    if (signingInProgress) return;
    if (!file || !/\.ipa$/i.test(file.name)) {
      showToast('صيغة الملف غير صحيحة. اختر ملف تطبيق بامتداد .ipa', 'error');
      return;
    }
    startSigning(file);
  }

  function initSigner() {
    const form = $('#signForm');
    const btn = $('#installPickBtn');
    if (!form || !ipaInput || !btn) return;

    btn.addEventListener('click', () => {
      if (signingInProgress) return;
      if (!signerProbeDone) {
        showToast('جارٍ التحقق من خدمة التثبيت... انتظر لحظة', 'info');
        return;
      }
      if (!pickerEnabled()) {
        showPickerBlockedMessage();
        return;
      }
      ipaInput.click();
    });
    ipaInput.addEventListener('change', () => {
      const file = ipaInput.files && ipaInput.files[0];
      ipaInput.value = '';
      if (file) handleIpaPicked(file);
    });
    ['dragenter', 'dragover'].forEach(evt => btn.addEventListener(evt, (e) => {
      e.preventDefault();
      if (pickerEnabled()) btn.classList.add('dragover');
    }));
    ['dragleave', 'drop'].forEach(evt => btn.addEventListener(evt, (e) => {
      e.preventDefault();
      btn.classList.remove('dragover');
    }));
    btn.addEventListener('drop', (e) => {
      const files = e.dataTransfer && e.dataTransfer.files;
      if (!files || !files.length || !pickerEnabled()) return;
      handleIpaPicked(files[0]);
    });
    $('#installFileClear')?.addEventListener('click', clearSelectedIpa);
    form.addEventListener('submit', (e) => e.preventDefault());

    $('#copyManifest')?.addEventListener('click', async () => {
      const installLink = $('#installLink');
      const url = installLink ? installLink.getAttribute('href') : '';
      if (!installLink || installLink.dataset.live !== '1' || !url || url === '#') {
        showToast('لم يتوفر رابط تثبيت بعد — وقّع التطبيق أولاً', 'info');
        return;
      }
      const ok = await copyText(url);
      showToast(ok ? 'تم نسخ رابط التثبيت المباشر' : 'تعذر النسخ', ok ? 'success' : 'error');
    });
    $('#installLink')?.addEventListener('click', (e) => {
      const link = e.currentTarget;
      const live = link.dataset.live === '1' && installReady() && link.getAttribute('href') && link.getAttribute('href') !== '#';
      if (live) {
        // اترك المتصفح يتعامل مع رابط itms-services (يعمل من آيفون)
        showToast('إن لم يبدأ التثبيت تلقائياً فافتح الرابط من آيفون على نفس الشبكة', 'info');
        return;
      }
      e.preventDefault();
      showToast('رابط التثبيت غير متاح — يجب توقيع التطبيق أولاً', 'info');
    });

    signerProbe = probeSignerBackend().then((mode) => {
      signerProbeDone = true;
      applySignerModeUI();
      return mode;
    });
    applySignerModeUI();
  }

  // ----------------------------
  // ربط الأحداث
  // ----------------------------
  function bindEvents() {
    // الهيدر والطبقات
    $('#themeToggle')?.addEventListener('click', toggleTheme);
    $('#wishBtn')?.addEventListener('click', toggleWishlistOnly);
    $('#cartBtn')?.addEventListener('click', openCart);
    $('#menuBtn')?.addEventListener('click', openMobileDrawer);
    $('#mobileClose')?.addEventListener('click', () => closeMobileDrawer());
    $('#cartClose')?.addEventListener('click', closeCart);
    $('#overlay')?.addEventListener('click', () => { closeCart(); closeMobileDrawer(false); });
    $$('.mobile-nav a').forEach(a => a.addEventListener('click', () => closeMobileDrawer(false)));

    // عناصر السلة
    $('#startShopping')?.addEventListener('click', () => { closeCart(); scrollToProducts(); });
    $('#checkoutBtn')?.addEventListener('click', checkout);
    $('#applyCoupon')?.addEventListener('click', applyCoupon);
    $('#couponInput')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); applyCoupon(); }
    });
    $('#continueShopping')?.addEventListener('click', () => {
      orderSuccessShown = false;
      lastOrder = null;
      closeCart();
      renderCart();
      scrollToProducts();
    });
    $('#cartItems')?.addEventListener('click', (e) => {
      const inc = e.target.closest('[data-inc]');
      if (inc) { const id = inc.dataset.inc; setCartQty(id, (state.cart[id] || 0) + 1); return; }
      const dec = e.target.closest('[data-dec]');
      if (dec) { const id = dec.dataset.dec; setCartQty(id, (state.cart[id] || 0) - 1); return; }
      const rem = e.target.closest('[data-remove]');
      if (rem) removeFromCart(rem.dataset.remove);
    });

    // شبكة المنتجات
    const grid = $('#productsGrid');
    grid?.addEventListener('click', (e) => {
      const add = e.target.closest('[data-add]');
      if (add) { addToCart(add.dataset.add, 1); return; }
      const wish = e.target.closest('[data-wish]');
      if (wish) { toggleWishlist(wish.dataset.wish); return; }
      const view = e.target.closest('[data-view]');
      if (view) openProductModal(view.dataset.view);
    });
    // التصنيفات والفلاتر
    $('#categoriesGrid')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-category]');
      if (btn) selectCategory(btn.dataset.category, true);
    });
    $('#filterChips')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-filter]');
      if (btn) selectCategory(btn.dataset.filter, false);
    });
    $('#resetFiltersBtn')?.addEventListener('click', resetFilters);
    $('#showAllLink')?.addEventListener('click', (e) => {
      e.preventDefault();
      resetFilters();
      scrollToProducts();
    });
    $$('[data-footer-cat]').forEach(a => a.addEventListener('click', (e) => {
      e.preventDefault();
      selectCategory(a.dataset.footerCat, true);
    }));
    $$('[data-demo-link]').forEach(a => a.addEventListener('click', (e) => {
      e.preventDefault();
      showToast(`${a.dataset.demoLink}: رابط تجريبي جاهز للربط بحسابك الحقيقي`, 'info');
    }));

    // الترتيب
    $('#sortSelect')?.addEventListener('change', (e) => {
      state.sort = e.target.value;
      renderProducts();
    });

    // البحث
    const headerSearch = $('#headerSearch');
    const heroSearch = $('#heroSearch');
    const heroForm = $('#heroSearchForm');
    const headerSearchDebounced = debounce((value) => applySearch(value), 200);
    headerSearch?.addEventListener('input', (e) => headerSearchDebounced(e.target.value));
    headerSearch?.addEventListener('search', (e) => applySearch(e.target.value));
    heroForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      applySearch(heroSearch ? heroSearch.value : '', { scroll: true });
    });
    $$('.tag[data-search]').forEach(btn => btn.addEventListener('click', () => {
      applySearch(btn.dataset.search || '', { scroll: true });
    }));

    // نافذة المنتج
    $('#modalClose')?.addEventListener('click', closeProductModal);
    $('#modalBackdrop')?.addEventListener('click', closeProductModal);

    // اختصارات لوحة المفاتيح
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if ($('#productModal')?.classList.contains('show')) { closeProductModal(); return; }
        if ($('#cartDrawer')?.classList.contains('open')) { closeCart(); return; }
        if ($('#mobileDrawer')?.classList.contains('open')) { closeMobileDrawer(); return; }
        const panel = $('#supportPanel');
        if (panel && !panel.hidden) {
          panel.hidden = true;
          $('#supportBtn')?.setAttribute('aria-expanded', 'false');
          return;
        }
      }
      const active = document.activeElement;
      const tag = active ? active.tagName.toLowerCase() : '';
      const isField = tag === 'input' || tag === 'textarea' || tag === 'select' || (active && active.isContentEditable);
      if (e.key === '/' && !isField) {
        e.preventDefault();
        const target = window.innerWidth > 760 ? $('#headerSearch') : (heroSearch || $('#headerSearch'));
        if (target) target.focus();
      }
    });
  }

  // ----------------------------
  // تطبيق إعدادات المتجر (الاسم، الشعار، كود الخصم، البريد، واتساب)
  // ----------------------------
  function applyStoreSettings() {
    const name = String(SETTINGS.storeName || '').trim() || 'متجر التطبيقات';
    const tagline = String(SETTINGS.tagline || '').trim();
    const email = String(SETTINGS.email || '').trim();
    const whatsapp = String(SETTINGS.whatsapp || '').replace(/\D+/g, '');

    document.title = (IS_PREVIEW ? 'معاينة • ' : '') + (tagline ? `${name} | ${tagline}` : name);
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && tagline) metaDesc.setAttribute('content', `${name} — ${tagline}. تطبيقات، اشتراكات، ألعاب وبطاقات رقمية بتسليم فوري.`);

    $$('.brand-text strong').forEach(el => { el.textContent = name; });
    $$('.brand-text small').forEach(el => { el.textContent = tagline; });
    $$('.brand').forEach(a => a.setAttribute('aria-label', `${name} - الرئيسية`));
    $$('[data-store-name]').forEach(el => { el.textContent = name; });
    $$('[data-store-coupon-code]').forEach(el => { el.textContent = COUPON; });
    $$('[data-store-coupon-rate]').forEach(el => { el.textContent = String(DISCOUNT_PERCENT); });
    $$('[data-copy]').forEach(el => {
      el.dataset.copy = COUPON;
      if (el.classList.contains('code-chip')) el.textContent = COUPON;
    });
    const couponInput = $('#couponInput');
    if (couponInput) couponInput.placeholder = `كود الخصم (مثال: ${COUPON})`;

    $$('[data-store-email]').forEach(el => { el.textContent = email; });
    $$('[data-store-email-link]').forEach(el => el.setAttribute('href', `mailto:${email}`));

    if (whatsapp) {
      const waLink = $('#footerWhatsapp');
      if (waLink) {
        waLink.setAttribute('href', `https://wa.me/${whatsapp}`);
        waLink.setAttribute('target', '_blank');
        waLink.setAttribute('rel', 'noopener');
        waLink.removeAttribute('data-demo-link');
      }
    }

    if (IS_PREVIEW) {
      const bar = document.createElement('div');
      bar.className = 'preview-bar';
      bar.setAttribute('role', 'status');
      bar.textContent = 'وضع المعاينة — هذه التعديلات غير منشورة بعد. لنشرها نزّل store-data.js من لوحة التحكم';
      document.body.appendChild(bar);
    }
  }

  // ----------------------------
  // التشغيل
  // ----------------------------
  function init() {
    applyStoreSettings();
    initTheme();
    initTopbar();
    initCopyButtons();
    initCountdown();
    initSupport();
    initFaq();
    initSigner();
    bindEvents();

    renderCategories();
    renderFilterChips();
    renderProducts();
    renderCart();
    updateBadges();
    initReveal();
    initScrollEffects();

    const yearEl = $('#footerYear');
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
