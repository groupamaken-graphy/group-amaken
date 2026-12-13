const escapeHtml = (value = "") => String(value).replace(/[&<>"']/g, (character) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
}[character]));

const safeHref = (value = "") => {
  const raw = String(value).trim();
  if (raw.startsWith("/")) return raw;
  try {
    const url = new URL(raw);
    return ["http:", "https:", "mailto:", "tel:"].includes(url.protocol) ? raw : "#";
  } catch {
    return "#";
  }
};

function responsiveImage(image, imageVariants = new Map(), options = {}) {
  if (!image?.src) return "";
  const variants = imageVariants.get(image.src) || image.responsive || {};
  const srcset = (entries = []) => entries.map((entry) => `${escapeHtml(entry.src)} ${entry.width}w`).join(", ");
  const avifSet = srcset(variants.avif);
  const webpSet = srcset(variants.webp);
  const width = Number.isInteger(image.width) && image.width > 0 ? ` width="${image.width}"` : "";
  const height = Number.isInteger(image.height) && image.height > 0 ? ` height="${image.height}"` : "";
  const sizes = options.sizes || "100vw";
  const sourceMarkup = `${avifSet ? `<source type="image/avif" srcset="${avifSet}" sizes="${escapeHtml(sizes)}">` : ""}${webpSet ? `<source type="image/webp" srcset="${webpSet}" sizes="${escapeHtml(sizes)}">` : ""}`;
  const fallbackSrcset = webpSet ? ` srcset="${webpSet}" sizes="${escapeHtml(sizes)}"` : "";
  const loading = options.loading || "lazy";
  const priority = options.fetchPriority ? ` fetchpriority="${escapeHtml(options.fetchPriority)}"` : "";
  const className = options.className ? ` class="${escapeHtml(options.className)}"` : "";
  return `<picture>${sourceMarkup}<img src="${escapeHtml(image.src)}"${fallbackSrcset} alt="${escapeHtml(options.alt || image.alt || "")}"${width}${height} loading="${loading}" decoding="async"${priority}${className}></picture>`;
}

function engagementControls(key) {
  if (!key) return "";
  const safeKey = escapeHtml(key);
  return `<div class="session-engagement-controls" data-session-key="${safeKey}" aria-label="التفاعل مع الجلسة"><button class="session-engagement-button session-like-button" type="button" data-engagement-action="like" aria-label="إعجاب" aria-pressed="false"><span class="engagement-icon" aria-hidden="true">♡</span><span class="engagement-count" data-count="likes">0</span><span class="sr-only">إعجاب</span></button><button class="session-engagement-button session-share-button" type="button" data-engagement-action="share" aria-label="مشاركة" title="مشاركة"><span class="engagement-icon" aria-hidden="true">↗</span><span class="engagement-count" data-count="shares">0</span><span class="sr-only">مشاركة</span></button></div>`;
}

export const routes = [
  { path: "/", key: "home", title: "دليل أماكن التصوير والخدمات" },
  { path: "/explore/", key: "explore", title: "استكشف الدليل" },
  { path: "/places/", key: "places", title: "أماكن التصوير" },
  { path: "/photographers/", key: "photographers", title: "المصورون" },
  { path: "/services/", key: "services", title: "خدمات التصوير" },
  { path: "/publishing-policy/", key: "policy", title: "سياسة النشر" }
];

const navItems = [
  ["/explore/", "استكشف"],
  ["/places/", "أماكن التصوير"],
  ["/photographers/", "المصورون"],
  ["/services/", "الخدمات"]
];

function logo() {
  return `<a class="brand" href="/" aria-label="أماكن — الرئيسية">
    <span class="brand-mark" aria-hidden="true"><svg viewBox="0 0 40 40" fill="none"><path d="M5 27.5 16 12l5.2 7 4.3-5.8L35 27.5H5Z" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M7 31.5h26M13 23h.1M28 23h.1" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="28" cy="10" r="3" fill="currentColor"/></svg></span>
    <span class="brand-word">أماكن<span class="brand-dot">.</span><small>دليل الصورة والمكان</small></span>
  </a>`;
}

export function renderHeader(active = "") {
  return `<header class="site-header"><div class="header-inner">
    ${logo()}
    <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="primary-nav" aria-label="فتح القائمة"><span></span><span></span></button>
    <nav class="primary-nav" id="primary-nav" aria-label="التنقل الرئيسي">
      ${navItems.map(([href, label]) => `<a href="${href}"${active === href ? ' aria-current="page"' : ""}>${label}</a>`).join("")}
      <a class="nav-cta" href="/publishing-policy/">كيف نضيف إدراجًا؟ <span aria-hidden="true">↗</span></a>
    </nav>
  </div></header>`;
}

export function renderFooter() {
  return `<footer class="site-footer"><div class="footer-top">
    <div class="footer-brand">${logo()}<p>مساحة واحدة لاكتشاف أماكن التصوير والمواهب والخدمات الإبداعية.</p></div>
    <div class="footer-links"><span class="footer-label">تصفّح الدليل</span><a href="/places/">أماكن التصوير</a><a href="/photographers/">المصورون</a><a href="/services/">الخدمات</a></div>
    <div class="footer-links"><span class="footer-label">عن الدليل</span><a href="/publishing-policy/">سياسة النشر والخصوصية</a><a href="/explore/">استكشف كل الإدراجات</a></div>
  </div><div class="footer-bottom"><span>© ${new Date().getFullYear()} أماكن</span><span>المعلومة الواضحة، والصورة بإذن أصحابها.</span></div></footer>`;
}

export function renderSearch() {
  return `<section class="search-panel" aria-labelledby="search-title">
    <div class="search-heading"><div><span class="eyebrow">ابحث بطريقتك</span><h2 id="search-title">أين تبدأ فكرتك؟</h2></div><button class="text-button reset-filters" type="button">مسح الاختيارات</button></div>
    <form class="filters" role="search" onsubmit="return false">
      <label class="filter-field filter-query"><span>كلمة مفتاحية</span><input id="filter-query" type="search" placeholder="اسم المكان أو الخدمة" autocomplete="off"></label>
      <label class="filter-field"><span>المنطقة</span><select id="filter-area"><option value="">كل المناطق</option></select></label>
      <label class="filter-field"><span>نوع الإدراج</span><select id="filter-kind"><option value="">كل الأنواع</option><option value="place">أماكن تصوير</option><option value="photographer">مصورون</option><option value="session">جلسات تصوير</option><option value="service">خدمات تصوير</option></select></label>
      <label class="filter-field"><span>من سعر <small>(اختياري)</small></span><input id="filter-price-min" inputmode="decimal" type="number" min="0" step="any" placeholder="دون حد أدنى"></label>
      <label class="filter-field"><span>إلى سعر <small>(اختياري)</small></span><input id="filter-price-max" inputmode="decimal" type="number" min="0" step="any" placeholder="دون حد أعلى"></label>
      <label class="offer-toggle"><input id="filter-offers" type="checkbox"><span class="checkmark" aria-hidden="true"></span><span>عروض فقط</span></label>
    </form>
  </section>`;
}

function sessionEntries(listings = []) {
  return listings.flatMap((photographer) => (Array.isArray(photographer.sessions) ? photographer.sessions : []).map((session) => ({
    ...session,
    kind: "session",
    kindLabel: session.kindLabel || "جلسة تصوير",
    city: session.city ?? photographer.city,
    district: session.district ?? photographer.district,
    photographerSlug: photographer.slug,
    photographerName: photographer.title,
    imageCount: Array.isArray(session.images) ? session.images.length : 0
  })));
}

function renderCard(item, imageVariants = new Map()) {
  const displayTitle = item.kind === "session" ? (item.placeName || item.title) : item.title;
  const location = [item.district, item.city].filter(Boolean).map(escapeHtml).join("، ");
  const image = item.kind === "session"
    ? (item.images || []).find((entry) => entry?.permissionGranted === true && entry.src === item.cover) || item.images?.find((entry) => entry?.permissionGranted === true)
    : Array.isArray(item.images) && item.images.find((entry) => entry?.permissionGranted === true && entry.src && (/^\/(?!\/)/.test(entry.src) || /^https?:\/\//i.test(entry.src)));
  const media = image ? responsiveImage(image, imageVariants, { alt: image.alt || displayTitle, sizes: "(max-width: 640px) 94vw, (max-width: 900px) 47vw, 360px" }) : `<span class="card-art" aria-hidden="true"><span>أ.</span></span>`;
  const from = Number.isFinite(item.priceFrom) && item.priceFrom >= 0 ? new Intl.NumberFormat("ar").format(item.priceFrom) : "";
  const to = Number.isFinite(item.priceTo) && item.priceTo >= item.priceFrom ? new Intl.NumberFormat("ar").format(item.priceTo) : "";
  const price = from ? `<span class="card-price">${to && to !== from ? `من ${from} إلى ${to}` : `يبدأ من ${from}`}${item.currency ? ` ${escapeHtml(item.currency)}` : ""}</span>` : "";
  const offer = item.offer && item.offerText ? `<span class="card-offer">${escapeHtml(item.offerText)}</span>` : "";
  const kind = escapeHtml(item.kindLabel || ({ place: "مكان تصوير", photographer: "مصور", service: "خدمة تصوير", session: "جلسة تصوير" }[item.kind] || "إدراج موثّق"));
  const detail = item.kind === "session"
    ? `/photographers/${encodeURIComponent(item.photographerSlug || "ibrahim-matar")}/sessions/${encodeURIComponent(item.slug)}/`
    : `/listing/${encodeURIComponent(item.slug)}/`;
  if (item.kind === "session") {
    const count = new Intl.NumberFormat("ar-EG").format(item.imageCount || item.images?.length || 0);
    const key = item.engagementKey || `${item.photographerSlug || "ibrahim-matar"}/${item.slug}`;
    return `<article class="listing-card session-listing-card" data-engagement-key="${escapeHtml(key)}"><a class="session-listing-visual" href="${detail}" aria-label="استكشف ${escapeHtml(displayTitle)}">${media}<span class="session-listing-count">${count} صورة</span><span class="session-listing-title">${escapeHtml(displayTitle)}</span><span class="session-listing-arrow" aria-hidden="true">↗</span></a>${engagementControls(key)}</article>`;
  }
  const more = "التفاصيل";
  return `<article class="listing-card"><a class="card-media" href="${detail}" aria-label="عرض تفاصيل ${escapeHtml(item.title)}">${media}<span class="card-category">${kind}</span></a><div class="card-body"><div class="card-title-row"><h3><a href="${detail}">${escapeHtml(item.title)}</a></h3>${location ? `<span class="card-location">⌖ ${location}</span>` : ""}</div><p>${escapeHtml(item.description || "تفاصيل مختصرة للإدراج المعتمد.")}</p><div class="card-meta">${price}${offer}</div><a class="card-more" href="${detail}">${more} <span aria-hidden="true">↗</span></a></div></article>`;
}

function emptyState(listings) {
  return `<div class="empty-state" id="empty-state"${listings.length ? " hidden" : ""}><div class="empty-art" aria-hidden="true"><span class="empty-sun"></span><span class="empty-hill empty-hill-back"></span><span class="empty-hill empty-hill-front"></span></div><p class="eyebrow">نبدأ بالمعلومة الموثوقة</p><h3 id="empty-title">لا توجد إدراجات منشورة بعد</h3><p id="empty-copy">نضيف الأماكن والخدمات بعد مراجعة التفاصيل والتأكد من الإذن باستخدام المعلومات والصور.</p><a class="button button-outline" href="/publishing-policy/">اقرأ سياسة النشر <span aria-hidden="true">↗</span></a></div>`;
}

function collectionPage({ title, intro, kind, active, pageKey, eyebrow, listings = [], imageVariants = new Map() }) {
  const initialListings = kind ? listings.filter((item) => item.kind === kind) : [...listings, ...sessionEntries(listings)];
  return `<main id="main-content" class="page-shell collection-page" data-page="${pageKey}" data-kind="${kind || ""}">
    <section class="page-intro"><a class="back-link" href="/">الرئيسية <span aria-hidden="true">/</span> ${title}</a><span class="eyebrow">${eyebrow}</span><h1>${title}</h1><p>${intro}</p></section>
    ${renderSearch()}
    <section class="results-section" aria-live="polite"><div class="results-heading"><h2>الإدراجات</h2><span class="result-count" id="result-count">${new Intl.NumberFormat("ar").format(initialListings.length)} ${initialListings.length === 1 ? "إدراج" : "إدراجات"}</span></div><div class="listing-grid" id="listing-grid">${initialListings.map((item) => renderCard(item, imageVariants)).join("")}</div>${emptyState(initialListings)}</section>
  </main>`;
}

function homePage(listings = [], imageVariants = new Map()) {
  const homeListings = [...listings, ...sessionEntries(listings)];
  return `<main id="main-content" data-page="home" data-kind="">
    <section class="hero"><div class="hero-image" role="img" aria-label="مشهد ملهم لاكتشاف مكان التصوير القادم"></div><div class="hero-overlay"></div><div class="hero-content page-shell"><span class="hero-kicker"><span class="kicker-line"></span> لقطة تبدأ من مكان</span><h1>المكان المناسب<br>يغيّر <em>كلّ الصورة.</em></h1><p>دليلك لاكتشاف أماكن التصوير والمصورين والخدمات الإبداعية، في مساحة عربية واحدة.</p><a href="/explore/" class="button button-light">ابدأ الاستكشاف <span aria-hidden="true">←</span></a><span class="hero-index" aria-hidden="true">01 <i></i> 04</span></div><div class="hero-caption">كل فكرة لها مكانها</div></section>
    <section class="page-shell home-discovery">${renderSearch()}</section>
    <section class="page-shell home-results results-section" aria-live="polite"><div class="results-heading"><div><span class="eyebrow">دليل موثوق، خطوة بخطوة</span><h2>إدراجات وجلسات تصوير</h2></div><span class="result-count" id="result-count">${new Intl.NumberFormat("ar").format(homeListings.length)} ${homeListings.length === 1 ? "إدراج" : "إدراجات"}</span></div><div class="listing-grid" id="listing-grid">${homeListings.map((item) => renderCard(item, imageVariants)).join("")}</div>${emptyState(homeListings)}</section>
    <section class="page-shell category-section"><div class="section-heading"><div><span class="eyebrow">مسارات الدليل</span><h2>من أول فكرة،<br><em>إلى آخر تفصيلة.</em></h2></div><p>ابدأ من نوع المكان أو الشخص الذي تبحث عنه. ستجد الإدراجات المنشورة فقط بعد مراجعتها.</p></div>
      <div class="category-list"><a class="category-card category-place" href="/places/"><span class="category-number">01</span><span class="category-icon" aria-hidden="true">⌂</span><h3>أماكن التصوير</h3><p>استوديوهات، مساحات، ومواقع تصوير.</p><span class="category-arrow" aria-hidden="true">↗</span></a><a class="category-card category-people" href="/photographers/"><span class="category-number">02</span><span class="category-icon" aria-hidden="true">◎</span><h3>المصورون</h3><p>مواهب تلتقط المشهد من زاويتها.</p><span class="category-arrow" aria-hidden="true">↗</span></a><a class="category-card category-services" href="/services/"><span class="category-number">03</span><span class="category-icon" aria-hidden="true">✳</span><h3>خدمات التصوير</h3><p>تفاصيل تُكمل تجربة التصوير.</p><span class="category-arrow" aria-hidden="true">↗</span></a></div>
    </section>
    <section class="trust-band"><div class="page-shell trust-inner"><span class="trust-mark" aria-hidden="true">✳</span><div><span class="eyebrow">كل إدراج يبدأ بالثقة</span><h2>تفاصيل واضحة.<br>وحقوق محفوظة.</h2></div><p>لا نعرض معلومة أو صورة إلا بعد مراجعتها والتحقق من الإذن. تعرّف على طريقتنا في إضافة المحتوى.</p><a href="/publishing-policy/" class="text-link">سياسة النشر <span aria-hidden="true">↗</span></a></div></section>
  </main>`;
}

function policyPage() {
  return `<main id="main-content" class="page-shell policy-page" data-page="policy">
    <section class="page-intro">
      <a class="back-link" href="/">الرئيسية <span aria-hidden="true">/</span> عن الدليل</a>
      <span class="eyebrow">وضوح واحترام</span>
      <h1>المعلومة بإذنها.</h1>
      <p>دليل أماكن التصوير ينمو بالمحتوى الموثوق، وباحترام أصحاب الصور والخدمات.</p>
    </section>
    <div class="policy-layout">
      <aside class="policy-aside"><span class="policy-aside-mark" aria-hidden="true">أ.</span><p>معاييرنا بسيطة: دقة المعلومة، وضوح المصدر، وموافقة صاحب المحتوى.</p></aside>
      <div class="policy-content">
        <article class="policy-step"><span>01</span><div><h2>مراجعة قبل النشر</h2><p>تُراجع تفاصيل كل مكان أو خدمة قبل إضافتها إلى الدليل. لا ننشئ عروضًا أو أسعارًا أو عناوين من عندنا، ولا نعرض بيانات لم تُتحقق منها.</p></div></article>
        <article class="policy-step"><span>02</span><div><h2>الصور وحقوق أصحابها</h2><p>لا نعيد نشر صور الأعضاء أو مقدمي الخدمات على موقع عام قبل الحصول على إذن واضح باستخدامها. وجود الصورة في منشور عام لا يعني تلقائيًا السماح بإعادة استخدامها.</p></div></article>
        <article class="policy-step"><span>03</span><div><h2>المصدر والرابط الأصلي</h2><p>يُرفق مصدر المعلومات ورابطه الأصلي مع الإدراج حين يتوفر، حتى يمكن الرجوع إلى سياق المعلومة وصاحبها.</p></div></article>
        <article class="policy-step"><span>04</span><div><h2>ماذا يظهر في الدليل؟</h2><p>صفحة الإدراج تعرض التفاصيل المعتمدة المتاحة فقط: الوصف والمنطقة والأسعار أو العروض ووسيلة التواصل والصور المصرح بها. الحقول غير المتوفرة لا تُستبدل بتخمين.</p></div></article>
        <article class="policy-step"><span>05</span><div><h2>الإعجابات والمشاركة والخصوصية</h2><p>تستخدم أزرار التفاعل رمزًا عشوائيًا مستعارًا يحفظه المتصفح ويرسله لقاعدة البيانات لربط التفاعل بالجلسة نفسها. لا تطلب هذه الميزة اسمًا أو بريدًا ولا تخزن عنوان IP في جداول التفاعل، لكن الرمز يتيح ربط تفاعلات المتصفح نفسه ببعضها حتى حذفه. تظل سجلات التفاعل وطوابعها الزمنية محفوظة حتى حذفها إداريًا؛ لا يوجد حذف تلقائي حاليًا. يحد الرمز من التكرار المعتاد لكنه لا يثبت هوية شخص ولا يمنع كل التفاعل الآلي؛ مسح التخزين أو الطلبات الآلية قد يغير العدادات. يمكن إلغاء الإعجاب. ويعني عدّاد المشاركة فتح نافذة المشاركة أو نسخ الرابط بنجاح فقط، ولا يثبت إرساله أو نشره خارج الموقع.</p></div></article>
        <div class="policy-note"><span aria-hidden="true">✳</span><p>تُضاف الجلسات والصور بعد مراجعة بياناتها ومصدرها، وتُحدَّد بدقة الخريطة عندما يتأكد عنوان المكان.</p></div>
      </div>
    </div>
  </main>`;
}

function detailPage(listing, imageVariants = new Map()) {
  const title = escapeHtml(listing.title);
  const location = [listing.district, listing.city].filter(Boolean).map(escapeHtml).join("، ");
  const imageMarkup = Array.isArray(listing.images) ? listing.images.filter((image) => image && image.permissionGranted === true && image.src && /^(\/|https?:\/\/)/i.test(image.src)).map((image) => `<figure class="detail-image">${responsiveImage(image, imageVariants, { alt: image.alt || title, sizes: "(max-width: 640px) 94vw, 760px" })}</figure>`).join("") : "";
  const price = Number.isFinite(listing.priceFrom) && listing.priceFrom >= 0 ? `<div class="detail-fact"><span>يبدأ السعر من</span><strong>${new Intl.NumberFormat("ar").format(listing.priceFrom)}${listing.currency ? ` ${escapeHtml(listing.currency)}` : ""}</strong></div>` : "";
  const sourceUrl = safeHref(listing.originalSource?.url || "");
  const source = sourceUrl !== "#" ? `<a href="${escapeHtml(sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(listing.originalSource?.label || "المصدر الأصلي")} <span aria-hidden="true">↗</span></a>` : "<span>لم يُرفق مصدر قابل للعرض</span>";
  const contactUrl = safeHref(listing.contact?.url || "");
  const contact = contactUrl !== "#" ? `<a class="button button-dark" href="${escapeHtml(contactUrl)}"${/^https?:/i.test(contactUrl) ? ' target="_blank" rel="noopener noreferrer"' : ""}>${escapeHtml(listing.contact.label || "تواصل مع مقدم الخدمة")} <span aria-hidden="true">↗</span></a>` : "";
  return `<main id="main-content" class="page-shell detail-page" data-page="detail"><a class="back-link" href="/explore/">العودة إلى الاستكشاف</a><div class="detail-header"><span class="eyebrow">${escapeHtml(listing.kindLabel || "إدراج موثّق")}</span><h1>${title}</h1>${location ? `<p class="detail-location">⌖ ${location}</p>` : ""}</div><div class="detail-layout"><div class="detail-main">${imageMarkup}<section class="detail-description"><h2>عن الإدراج</h2><p>${escapeHtml(listing.description || "لم يُضف وصف لهذا الإدراج.")}</p></section><section class="detail-source"><span>المصدر</span>${source}</section></div><aside class="detail-aside">${price}${listing.offer && listing.offerText ? `<div class="offer-note"><span>عرض متاح</span><strong>${escapeHtml(listing.offerText)}</strong></div>` : ""}${contact}</aside></div></main>`;
}

function photographerDetailPage(listing, imageVariants = new Map()) {
  const title = escapeHtml(listing.title);
  const images = Array.isArray(listing.images)
    ? listing.images.filter((image) => image && image.permissionGranted === true && image.src && /^(\/|https?:\/\/)/i.test(image.src))
    : [];
  const [cover, ...gallery] = images;
  const serviceArea = typeof listing.serviceArea === "string" ? listing.serviceArea.trim() : "";
  const renderImage = (image, eager = false) => responsiveImage(image, imageVariants, { alt: image.alt || listing.title, loading: eager ? "eager" : "lazy", fetchPriority: eager ? "high" : "", sizes: eager ? "(max-width: 760px) 94vw, 55vw" : "(max-width: 640px) 47vw, 25vw" });
  const galleryMarkup = gallery.map((image) => `<figure class="photographer-gallery-item">${renderImage(image)}${image.caption ? `<figcaption>${escapeHtml(image.caption)}</figcaption>` : ""}</figure>`).join("");
  const sourceUrl = safeHref(listing.originalSource?.url || "");
  const source = sourceUrl !== "#" ? `<a href="${escapeHtml(sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(listing.originalSource?.label || "مصدر الصور")} <span aria-hidden="true">↗</span></a>` : "";
  const contactUrl = safeHref(listing.contact?.url || "");
  const contact = contactUrl !== "#" ? `<a class="button button-dark photographer-contact" href="${escapeHtml(contactUrl)}"${/^https?:/i.test(contactUrl) ? ' target="_blank" rel="noopener noreferrer"' : ""}>${escapeHtml(listing.contact.label || "تواصل مع المصور")} <span aria-hidden="true">↗</span></a>` : "";
  const socialLinks = (Array.isArray(listing.socialLinks) ? listing.socialLinks : [])
    .map((item) => {
      const href = safeHref(item?.url || "");
      if (href === "#" || !/^https?:\/\//i.test(href)) return "";
      return `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.label || "حساب اجتماعي")} <span aria-hidden="true">↗</span></a>`;
    })
    .filter(Boolean)
    .join("");
  const social = socialLinks ? `<nav class="photographer-social" aria-label="وسائل التواصل الاجتماعي"><span class="photographer-social-label">وسائل التواصل الاجتماعي</span><div class="photographer-social-links">${socialLinks}</div></nav>` : "";
  const sessions = Array.isArray(listing.sessions) ? listing.sessions : [];
  const sessionsMarkup = sessions.length ? `<section class="photographer-sessions" aria-labelledby="photographer-sessions-title"><div class="photographer-gallery-heading"><div><span class="eyebrow">من أعمال المصور</span><h2 id="photographer-sessions-title">جلسات التصوير</h2></div><p>تصفّح كل جلسة في صفحة مستقلة، وشاهد صورها وتفاصيل موقعها.</p></div><div class="session-card-grid">${sessions.map((session) => {
    const href = `/photographers/${encodeURIComponent(listing.slug)}/sessions/${encodeURIComponent(session.slug)}/`;
    const coverImage = session.images?.find((entry) => entry.src === session.cover) || session.images?.[0];
    const placeName = session.placeName || session.title;
    const count = Array.isArray(session.images) ? session.images.length : 0;
    const key = `${listing.slug}/${session.slug}`;
    return `<article class="session-card" data-engagement-key="${escapeHtml(key)}"><a class="session-card-media" href="${href}" aria-label="عرض الصور في ${escapeHtml(placeName)}">${coverImage ? responsiveImage(coverImage, imageVariants, { alt: placeName, sizes: "(max-width: 760px) 94vw, 50vw" }) : ""}<span class="session-card-photo-count">${new Intl.NumberFormat("ar-EG").format(count)} صورة</span><span class="session-card-title">${escapeHtml(placeName)}</span><span class="session-card-arrow" aria-hidden="true">↗</span></a>${engagementControls(key)}</article>`;
  }).join("")}</div></section>` : "";
  return `<main id="main-content" class="page-shell photographer-page" data-page="detail">
    <a class="back-link" href="/photographers/">العودة إلى المصورين</a>
    <section class="photographer-hero" aria-labelledby="photographer-title">
      <div class="photographer-hero-copy"><span class="eyebrow">${escapeHtml(listing.kindLabel || "مصور فوتوغرافي")}</span><h1 id="photographer-title">${title}</h1><p class="photographer-lede">${escapeHtml(listing.description || "")}</p>${serviceArea ? `<p class="photographer-area"><span>مواقع الجلسات</span><strong>${escapeHtml(serviceArea)}</strong></p>` : ""}${contact}${social}</div>
      <figure class="photographer-cover">${cover ? renderImage(cover, true) : ""}</figure>
    </section>
    ${sessionsMarkup}
    ${galleryMarkup ? `<section class="photographer-gallery" aria-labelledby="photographer-gallery-title"><div class="photographer-gallery-heading"><div><span class="eyebrow">من خلف العدسة</span><h2 id="photographer-gallery-title">مختارات من أعمال ${title}</h2></div><p>لحظات من جلسات تصوير متنوعة في البحر الأحمر.</p></div><div class="photographer-gallery-grid">${galleryMarkup}</div></section>` : ""}
    ${source ? `<footer class="photographer-source"><span>مصدر الصور</span>${source}</footer>` : ""}
  </main>`;
}

function sessionPage(session, imageVariants = new Map()) {
  const images = Array.isArray(session.images) ? session.images.filter((image) => image?.permissionGranted === true && image.src) : [];
  const cover = images.find((image) => image.src === session.cover) || images[0];
  const gallery = images.filter((image) => image !== cover);
  const photographerName = escapeHtml(session.photographerName || "المصور");
  const photographerPath = `/listing/${encodeURIComponent(session.photographerSlug || "")}/`;
  const locationName = session.placeName || session.locationArea || "موقع التصوير";
  const locationText = session.address || session.locationArea || "العنوان التفصيلي غير متاح بعد.";
  const mapUrl = safeHref(session.locationUrl || "");
  const mapEmbedUrl = safeHref(session.mapEmbedUrl || "");
  const coverIndex = images.indexOf(cover);
  const sessionKey = `${session.photographerSlug || "ibrahim-matar"}/${session.slug}`;
  const photoMarkup = gallery.map((image) => {
    const index = images.indexOf(image);
    const alt = image.alt || `لقطة ${index + 1} من ${session.title}`;
    return `<button class="session-gallery-item" type="button" data-lightbox-index="${index}" data-lightbox-src="${escapeHtml(image.src)}" data-lightbox-alt="${escapeHtml(alt)}" aria-label="تكبير ${escapeHtml(alt)}">${responsiveImage(image, imageVariants, { alt, sizes: "(max-width: 640px) 47vw, 25vw" })}<span aria-hidden="true">تكبير الصورة</span></button>`;
  }).join("");
  const mapFrame = mapEmbedUrl !== "#" ? `<iframe title="خريطة Google لـ ${escapeHtml(locationName)}" src="${escapeHtml(mapEmbedUrl)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>` : `<div class="session-map-unavailable">خريطة الموقع غير متاحة حاليًا</div>`;
  const map = mapUrl !== "#" ? `<a class="session-map-link" href="${escapeHtml(mapUrl)}" target="_blank" rel="noopener noreferrer">افتح الموقع على خرائط Google <span aria-hidden="true">↗</span></a>` : "";
  const sourceUrl = safeHref(session.sourceUrl || "");
  const source = sourceUrl !== "#" ? `<a href="${escapeHtml(sourceUrl)}" target="_blank" rel="noopener noreferrer">مصدر صور الجلسة <span aria-hidden="true">↗</span></a>` : "";
  return `<main id="main-content" class="page-shell session-page" data-page="session">
    <nav class="session-breadcrumbs" aria-label="مسار الصفحة"><a href="/">الرئيسية</a><span aria-hidden="true">/</span><a href="/photographers/">المصورون</a><span aria-hidden="true">/</span><a href="${photographerPath}">${photographerName}</a><span aria-hidden="true">/</span><span>${escapeHtml(session.title)}</span></nav>
    <section class="session-hero" aria-labelledby="session-title">
      <figure class="session-hero-image">${cover ? `<button class="session-hero-lightbox" type="button" data-lightbox-index="${coverIndex}" data-lightbox-src="${escapeHtml(cover.src)}" data-lightbox-alt="${escapeHtml(cover.alt || session.title)}" aria-label="عرض صورة الغلاف بالحجم الكامل">${responsiveImage(cover, imageVariants, { alt: cover.alt || session.title, loading: "eager", fetchPriority: "high", sizes: "(max-width: 760px) 94vw, 55vw" })}<span aria-hidden="true">عرض الصور</span></button>` : ""}</figure>
      <div class="session-hero-copy"><span class="eyebrow">${escapeHtml(session.kindLabel || "جلسة تصوير")}</span><h1 id="session-title">${escapeHtml(session.title)}</h1><p>${escapeHtml(session.description || "جلسة تصوير من أعمال المصور.")}</p><div class="session-hero-facts"><div><span>المصور</span><a href="${photographerPath}">${photographerName}</a></div><div><span>صور الجلسة</span><strong>${new Intl.NumberFormat("ar-EG").format(images.length)} صورة</strong></div></div>${engagementControls(sessionKey)}<a class="button button-dark session-hero-booking" href="#booking">حجز موعد 📅</a></div>
    </section>
    <section class="session-gallery" aria-labelledby="session-gallery-title"><div class="photographer-gallery-heading"><div><span class="eyebrow">تفاصيل من الجلسة</span><h2 id="session-gallery-title">صور ${escapeHtml(session.title)}</h2></div><p>اختر أي صورة لعرضها بحجم أكبر، ثم انتقل بين الصور بالسحب أو أزرار الأسهم.</p></div><div class="session-gallery-grid">${photoMarkup}</div></section>
    <section class="session-location" aria-labelledby="session-location-title"><div class="session-location-copy"><span class="eyebrow">العنوان</span><h2 id="session-location-title">${escapeHtml(locationName)}</h2><p>${escapeHtml(locationText)}</p>${map}</div><div class="session-location-map">${mapFrame}</div></section>
    <section class="session-booking" id="booking" aria-labelledby="booking-title"><div class="session-booking-copy"><span class="eyebrow">خطوتك التالية</span><h2 id="booking-title">احجز موعد جلستك</h2><p>اكتب اسمك وتاريخ المناسبة والساعة المناسبة. ستُفتح رسالة جاهزة بتفاصيل هذه الجلسة لإرسالها إلى المصور عبر واتساب.</p><p class="session-booking-note">سيؤكد المصور توافر الموعد بعد استلام طلبك.</p></div><form class="session-booking-form" data-whatsapp-phone="${escapeHtml(session.whatsappPhone || "")}" data-session-name="${escapeHtml(session.title)}" data-session-address="${escapeHtml(session.address || "")}">
      <label for="booking-name">الاسم</label><input id="booking-name" name="name" type="text" autocomplete="name" maxlength="80" required placeholder="اكتب اسمك">
      <label for="booking-date">تاريخ المناسبة</label><input id="booking-date" name="date" type="date" required>
      <label for="booking-time">الساعة المناسبة للتصوير</label><input id="booking-time" name="time" type="time" required>
      <button class="button button-dark" type="submit">تأكيد على واتساب <span aria-hidden="true">↗</span></button>
      <p class="session-form-status" aria-live="polite"></p>
    </form></section>
    <footer class="session-source"><span>المصور: <a href="${photographerPath}">${photographerName}</a></span>${source}</footer>
    <dialog class="photo-lightbox" aria-label="عرض صور الجلسة"><form method="dialog"><button class="lightbox-close" aria-label="إغلاق الصور">إغلاق <span aria-hidden="true">×</span></button></form><button class="lightbox-nav lightbox-prev" type="button" aria-label="الصورة السابقة">السابق <span aria-hidden="true">→</span></button><img class="lightbox-image" alt=""><button class="lightbox-nav lightbox-next" type="button" aria-label="الصورة التالية"><span aria-hidden="true">←</span> التالي</button><p class="lightbox-caption"></p><span class="lightbox-counter" aria-live="polite"></span></dialog>
  </main>`;
}

export function pageBody(page, listings = [], listing = null, imageVariants = new Map()) {
  if (page.key === "home") return homePage(listings, imageVariants);
  if (page.key === "policy") return policyPage();
  if (page.key === "session") return sessionPage(listing || {}, imageVariants);
  if (page.key === "places") return collectionPage({ title: "أماكن التصوير", intro: "اكتشف مساحات تصوير متنوعة، مع تفاصيل واضحة عن الموقع والأسعار والمصدر.", kind: "place", active: page.path, pageKey: page.key, eyebrow: "مساحات تُلهم اللقطة", listings, imageVariants });
  if (page.key === "photographers") return collectionPage({ title: "المصورون", intro: "تصفّح ملفات المصورين وخدماتهم، وتواصل مباشرة من خلال بيانات الإدراج المعتمدة.", kind: "photographer", active: page.path, pageKey: page.key, eyebrow: "من خلف العدسة", listings, imageVariants });
  if (page.key === "services") return collectionPage({ title: "خدمات التصوير", intro: "خدمات وتجهيزات تساعدك على إعداد جلسة التصوير، بتفاصيل تُراجع قبل النشر.", kind: "service", active: page.path, pageKey: page.key, eyebrow: "تفاصيل تُكمل المشهد", listings, imageVariants });
  if (page.key === "explore") return collectionPage({ title: "استكشف الدليل", intro: "ابحث بين أماكن التصوير والمصورين والخدمات، وصفِّ النتائج بحسب المنطقة والسعر والعروض.", kind: "", active: page.path, pageKey: page.key, eyebrow: "كل الخيارات في مكان واحد", listings, imageVariants });
  return listing?.kind === "photographer" ? photographerDetailPage(listing, imageVariants) : detailPage(listing, imageVariants);
}

export function clientScriptData(listings, imageVariants = new Map()) {
  const withVariants = (image) => image ? { ...image, responsive: imageVariants.get(image.src) || null } : image;
  const searchListings = listings.map((item) => {
    const { sessions, ...listing } = item;
    return { ...listing, images: Array.isArray(item.images) ? item.images.slice(0, 1).map(withVariants) : [] };
  });
  const searchSessions = sessionEntries(listings).map((session) => {
    const cover = (session.images || []).find((image) => image.src === session.cover) || session.images?.[0];
    return { ...session, engagementKey: `${session.photographerSlug}/${session.slug}`, images: cover ? [withVariants(cover)] : [] };
  });
  const searchEntries = [...searchListings, ...searchSessions];
  return `<script type="application/json" id="listings-data">${JSON.stringify(searchEntries).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026")}</script>`;
}
