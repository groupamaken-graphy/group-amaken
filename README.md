# أماكن — دليل أماكن التصوير

واجهة عربية RTL ثابتة بلا اعتماديات خارجية. المصدر مكتوب بملفات JavaScript واضحة وCSS؛ لا توجد قاعدة بيانات أو خدمة خلفية. صورة الغلاف الأصلية محفوظة دون تعديل في `public/images/hero-amaken.jpg`، ويستخدم الموقع نسخة JPEG محسّنة متوافقة مع امتدادها في `public/images/hero-amaken-web.jpg`.

## البناء والمعاينة

- `npm run build` أو `node scripts/build.mjs` يولّد الصفحات داخل `dist/`، ولا يحتاج إلى تنزيل حزم.
- لتشغيل معاينة محلية بعد البناء: `python3 -m http.server 3000 --directory dist`.
- إن توفر النطاق النهائي، يمكن البناء مع `SITE_URL=https://example.org npm run build` (استبدل القيمة بنطاق الموقع الفعلي) لإضافة الروابط canonical و`og:url` وإنشاء `sitemap.xml`. لا يُنشئ البناء نطاقًا افتراضيًا أو وهميًا.

## المحتوى

مصدر الإدراجات هو `content/listings.json`، ومبدئيًا هو `[]`. يولّد البناء صفحات التفاصيل للإدراجات ذات `approved: true` فقط مع slug فريد، ونوع معروف، ورابط مصدر أصلي صالح. صور الإدراج لا تظهر إلا إذا كان `permissionGranted: true`، والسعر والعرض لا يظهران إلا إذا وُفّرت قيمتهما في البيانات. لا تستخدم معلومات منشور Facebook المثال أو صوره.

صيغة إدراج مقترحة للإضافة بعد التحقق:

```json
[
  {
    "slug": "entry-slug",
    "approved": true,
    "kind": "place",
    "kindLabel": "مكان تصوير",
    "title": "اسم معتمد",
    "description": "وصف وافق صاحبه على نشره",
    "city": "المدينة",
    "district": "المنطقة",
    "originalSource": { "label": "المصدر الأصلي", "url": "https://..." },
    "images": [{ "src": "/images/entry.jpg", "alt": "وصف الصورة", "permissionGranted": true }],
    "contact": { "label": "التواصل", "url": "https://..." }
  }
]
```

الحقول الاختيارية للسعر هي `priceFrom`, `priceTo` و`currency`، وللعرض `offer: true` مع `offerText`. الأنواع المقبولة: `place`, `photographer`, `service`. تعاد مزامنة `public/manus-routes.json` مع الصفحات إذا تغيرت المسارات.
