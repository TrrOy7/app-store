/**
 * ============================================================
 *  ملف بيانات المتجر — تحكم كامل في المحتوى من مكان واحد
 * ============================================================
 *  يمكنك تعديل هذا الملف يدوياً، أو استخدام لوحة التحكم
 *  admin.html لتعديل كل شيء بسهولة ثم تنزيل نسخة جديدة منه.
 *
 *  بعد أي تعديل: احفظ الملف ثم حدّث صفحة index.html.
 * ============================================================
 */
window.STORE_DATA = {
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
