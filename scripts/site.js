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
      <label class="filter-field"><span>نوع الخدمة</span><select id="filter-kind"><option value="">كل الأنواع</option><option value="place">أماكن تصوير</option><option value="photographer">مصورون</option><option value="service">خدمات تصوير</option></select></label>
      <label class="filter-field"><span>من سعر <small>(اختياري)</small></span><input id="filter-price-min" inputmode="decimal" type="number" min="0" step="any" placeholder="دون حد أدنى"></label>
      <label class="filter-field"><span>إلى سعر <small>(اختياري)</small></span><input id="filter-price-max" inputmode="decimal" type="number" min="0" step="any" placeholder="دون حد أعلى"></label>
      <label class="offer-toggle"><input id="filter-offers" type="checkbox"><span class="checkmark" aria-hidden="true"></span><span>عروض فقط</span></label>
    </form>
  </section>`;
}

function renderCard(item) {
  const location = [item.district, item.city].filter(Boolean).map(escapeHtml).join("، ");
  const image = Array.isArray(item.images) && item.images.find((entry) => entry?.permissionGranted === true && entry.src && (/^\/(?!\/)/.test(entry.src) || /^https?:\/\//i.test(entry.src)));
  const media = image ? `<img src="${escapeHtml(image.src)}" alt="${escapeHtml(image.alt || item.title)}" loading="lazy">` : `<span class="card-art" aria-hidden="true"><span>أ.</span></span>`;
  const from = Number.isFinite(item.priceFrom) && item.priceFrom >= 0 ? new Intl.NumberFormat("ar").format(item.priceFrom) : "";
  const to = Number.isFinite(item.priceTo) && item.priceTo >= item.priceFrom ? new Intl.NumberFormat("ar").format(item.priceTo) : "";
  const price = from ? `<span class="card-price">${to && to !== from ? `من ${from} إلى ${to}` : `يبدأ من ${from}`}${item.currency ? ` ${escapeHtml(item.currency)}` : ""}</span>` : "";
  const offer = item.offer && item.offerText ? `<span class="card-offer">${escapeHtml(item.offerText)}</span>` : "";
  const kind = escapeHtml(item.kindLabel || ({ place: "مكان تصوير", photographer: "مصور", service: "خدمة تصوير" }[item.kind] || "إدراج موثّق"));
  const detail = `/listing/${encodeURIComponent(item.slug)}/`;
  return `<article class="listing-card"><a class="card-media" href="${detail}" aria-label="عرض تفاصيل ${escapeHtml(item.title)}">${media}<span class="card-category">${kind}</span></a><div class="card-body"><div class="card-title-row"><h3><a href="${detail}">${escapeHtml(item.title)}</a></h3>${location ? `<span class="card-location">⌖ ${location}</span>` : ""}</div><p>${escapeHtml(item.description || "تفاصيل مختصرة للإدراج المعتمد.")}</p><div class="card-meta">${price}${offer}</div><a class="card-more" href="${detail}">التفاصيل <span aria-hidden="true">↗</span></a></div></article>`;
}

function emptyState(listings) {
  return `<div class="empty-state" id="empty-state"${listings.length ? " hidden" : ""}><div class="empty-art" aria-hidden="true"><span class="empty-sun"></span><span class="empty-hill empty-hill-back"></span><span class="empty-hill empty-hill-front"></span></div><p class="eyebrow">نبدأ بالمعلومة الموثوقة</p><h3 id="empty-title">لا توجد إدراجات منشورة بعد</h3><p id="empty-copy">نضيف الأماكن والخدمات بعد مراجعة التفاصيل والتأكد من الإذن باستخدام المعلومات والصور.</p><a class="button button-outline" href="/publishing-policy/">اقرأ سياسة النشر <span aria-hidden="true">↗</span></a></div>`;
}

function collectionPage({ title, intro, kind, active, pageKey, eyebrow, listings = [] }) {
  const initialListings = kind ? listings.filter((item) => item.kind === kind) : listings;
  return `<main id="main-content" class="page-shell collection-page" data-page="${pageKey}" data-kind="${kind || ""}">
    <section class="page-intro"><a class="back-link" href="/">الرئيسية <span aria-hidden="true">/</span> ${title}</a><span class="eyebrow">${eyebrow}</span><h1>${title}</h1><p>${intro}</p></section>
    ${renderSearch()}
    <section class="results-section" aria-live="polite"><div class="results-heading"><h2>الإدراجات</h2><span class="result-count" id="result-count">${new Intl.NumberFormat("ar").format(initialListings.length)} ${initialListings.length === 1 ? "إدراج" : "إدراجات"}</span></div><div class="listing-grid" id="listing-grid">${initialListings.map(renderCard).join("")}</div>${emptyState(initialListings)}</section>
  </main>`;
}

function homePage(listings = []) {
  return `<main id="main-content" data-page="home" data-kind="">
    <section class="hero"><div class="hero-image" role="img" aria-label="مشهد ملهم لاكتشاف مكان التصوير القادم"></div><div class="hero-overlay"></div><div class="hero-content page-shell"><span class="hero-kicker"><span class="kicker-line"></span> لقطة تبدأ من مكان</span><h1>المكان المناسب<br>يغيّر <em>كلّ الصورة.</em></h1><p>دليلك لاكتشاف أماكن التصوير والمصورين والخدمات الإبداعية، في مساحة عربية واحدة.</p><a href="/explore/" class="button button-light">ابدأ الاستكشاف <span aria-hidden="true">←</span></a><span class="hero-index" aria-hidden="true">01 <i></i> 04</span></div><div class="hero-caption">كل فكرة لها مكانها</div></section>
    <section class="page-shell home-discovery">${renderSearch()}</section>
    <section class="page-shell home-results results-section" aria-live="polite"><div class="results-heading"><div><span class="eyebrow">دليل موثوق، خطوة بخطوة</span><h2>إدراجات الدليل</h2></div><span class="result-count" id="result-count">${new Intl.NumberFormat("ar").format(listings.length)} ${listings.length === 1 ? "إدراج" : "إدراجات"}</span></div><div class="listing-grid" id="listing-grid">${listings.map(renderCard).join("")}</div>${emptyState(listings)}</section>
    <section class="page-shell category-section"><div class="section-heading"><div><span class="eyebrow">مسارات الدليل</span><h2>من أول فكرة،<br><em>إلى آخر تفصيلة.</em></h2></div><p>ابدأ من نوع المكان أو الشخص الذي تبحث عنه. ستجد الإدراجات المنشورة فقط بعد مراجعتها.</p></div>
      <div class="category-list"><a class="category-card category-place" href="/places/"><span class="category-number">01</span><span class="category-icon" aria-hidden="true">⌂</span><h3>أماكن التصوير</h3><p>استوديوهات، مساحات، ومواقع تصوير.</p><span class="category-arrow" aria-hidden="true">↗</span></a><a class="category-card category-people" href="/photographers/"><span class="category-number">02</span><span class="category-icon" aria-hidden="true">◎</span><h3>المصورون</h3><p>مواهب تلتقط المشهد من زاويتها.</p><span class="category-arrow" aria-hidden="true">↗</span></a><a class="category-card category-services" href="/services/"><span class="category-number">03</span><span class="category-icon" aria-hidden="true">✳</span><h3>خدمات التصوير</h3><p>تفاصيل تُكمل تجربة التصوير.</p><span class="category-arrow" aria-hidden="true">↗</span></a></div>
    </section>
    <section class="trust-band"><div class="page-shell trust-inner"><span class="trust-mark" aria-hidden="true">✳</span><div><span class="eyebrow">كل إدراج يبدأ بالثقة</span><h2>تفاصيل واضحة.<br>وحقوق محفوظة.</h2></div><p>لا نعرض معلومة أو صورة إلا بعد مراجعتها والتحقق من الإذن. تعرّف على طريقتنا في إضافة المحتوى.</p><a href="/publishing-policy/" class="text-link">سياسة النشر <span aria-hidden="true">↗</span></a></div></section>
  </main>`;
}

function policyPage() {
  return `<main id="main-content" class="page-shell policy-page" data-page="policy"><section class="page-intro"><a class="back-link" href="/">الرئيسية <span aria-hidden="true">/</span> عن الدليل</a><span class="eyebrow">وضوح واحترام</span><h1>المعلومة بإذنها.</h1><p>دليل أماكن التصوير ينمو بالمحتوى الموثوق، وباحترام أصحاب الصور والخدمات.</p></section><div class="policy-layout"><aside class="policy-aside"><span class="policy-aside-mark" aria-hidden="true">أ.</span><p>معاييرنا بسيطة: دقة المعلومة، وضوح المصدر، وموافقة صاحب المحتوى.</p></aside><div class="policy-content"><article class="policy-step"><span>01</span><div><h2>مراجعة قبل النشر</h2><p>تُراجع تفاصيل كل مكان أو خدمة قبل إضافتها إلى الدليل. لا ننشئ عروضًا أو أسعارًا أو عناوين من عندنا، ولا نعرض بيانات لم تُتحقق منها.</p></div></article><article class="policy-step"><span>02</span><div><h2>الصور وحقوق أصحابها</h2><p>لا نعيد نشر صور الأعضاء أو مقدمي الخدمات على موقع عام قبل الحصول على إذن واضح باستخدامها. وجود الصورة في منشور عام لا يعني تلقائيًا السماح بإعادة استخدامها.</p></div></article><article class="policy-step"><span>03</span><div><h2>المصدر والرابط الأصلي</h2><p>يُرفق مصدر المعلومات ورابطه الأصلي مع الإدراج حين يتوفر، حتى يمكن الرجوع إلى سياق المعلومة وصاحبها.</p></div></article><article class="policy-step"><span>04</span><div><h2>ماذا يظهر في الدليل؟</h2><p>صفحة الإدراج تعرض التفاصيل المعتمدة المتاحة فقط: الوصف والمنطقة والأسعار أو العروض ووسيلة التواصل والصور المصرح بها. الحقول غير المتوفرة لا تُستبدل بتخمين.</p></div></article><div class="policy-note"><span aria-hidden="true">✳</span><p>لا توجد إدراجات منشورة في الدليل حاليًا. ستظهر التفاصيل عندما تُراجع ويُسمح باستخدامها.</p></div></div></div></main>`;
}

function detailPage(listing) {
  const title = escapeHtml(listing.title);
  const location = [listing.district, listing.city].filter(Boolean).map(escapeHtml).join("، ");
  const imageMarkup = Array.isArray(listing.images) ? listing.images.filter((image) => image && image.permissionGranted === true && image.src && /^(\/|https?:\/\/)/i.test(image.src)).map((image) => `<figure class="detail-image"><img src="${escapeHtml(image.src)}" alt="${escapeHtml(image.alt || title)}" loading="lazy"></figure>`).join("") : "";
  const price = Number.isFinite(listing.priceFrom) && listing.priceFrom >= 0 ? `<div class="detail-fact"><span>يبدأ السعر من</span><strong>${new Intl.NumberFormat("ar").format(listing.priceFrom)}${listing.currency ? ` ${escapeHtml(listing.currency)}` : ""}</strong></div>` : "";
  const sourceUrl = safeHref(listing.originalSource?.url || "");
  const source = sourceUrl !== "#" ? `<a href="${escapeHtml(sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(listing.originalSource?.label || "المصدر الأصلي")} <span aria-hidden="true">↗</span></a>` : "<span>لم يُرفق مصدر قابل للعرض</span>";
  const contactUrl = safeHref(listing.contact?.url || "");
  const contact = contactUrl !== "#" ? `<a class="button button-dark" href="${escapeHtml(contactUrl)}"${/^https?:/i.test(contactUrl) ? ' target="_blank" rel="noopener noreferrer"' : ""}>${escapeHtml(listing.contact.label || "تواصل مع مقدم الخدمة")} <span aria-hidden="true">↗</span></a>` : "";
  return `<main id="main-content" class="page-shell detail-page" data-page="detail"><a class="back-link" href="/explore/">العودة إلى الاستكشاف</a><div class="detail-header"><span class="eyebrow">${escapeHtml(listing.kindLabel || "إدراج موثّق")}</span><h1>${title}</h1>${location ? `<p class="detail-location">⌖ ${location}</p>` : ""}</div><div class="detail-layout"><div class="detail-main">${imageMarkup}<section class="detail-description"><h2>عن الإدراج</h2><p>${escapeHtml(listing.description || "لم يُضف وصف لهذا الإدراج.")}</p></section><section class="detail-source"><span>المصدر</span>${source}</section></div><aside class="detail-aside">${price}${listing.offer && listing.offerText ? `<div class="offer-note"><span>عرض متاح</span><strong>${escapeHtml(listing.offerText)}</strong></div>` : ""}${contact}</aside></div></main>`;
}

function photographerDetailPage(listing) {
  const title = escapeHtml(listing.title);
  const images = Array.isArray(listing.images)
    ? listing.images.filter((image) => image && image.permissionGranted === true && image.src && /^(\/|https?:\/\/)/i.test(image.src))
    : [];
  const [cover, ...gallery] = images;
  const serviceArea = typeof listing.serviceArea === "string" ? listing.serviceArea.trim() : "";
  const renderImage = (image, eager = false) => {
    const width = Number.isInteger(image.width) && image.width > 0 ? ` width="${image.width}"` : "";
    const height = Number.isInteger(image.height) && image.height > 0 ? ` height="${image.height}"` : "";
    return `<img src="${escapeHtml(image.src)}" alt="${escapeHtml(image.alt || listing.title)}"${width}${height} loading="${eager ? "eager" : "lazy"}" decoding="async"${eager ? ' fetchpriority="high"' : ""}>`;
  };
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
  return `<main id="main-content" class="page-shell photographer-page" data-page="detail">
    <a class="back-link" href="/photographers/">العودة إلى المصورين</a>
    <section class="photographer-hero" aria-labelledby="photographer-title">
      <div class="photographer-hero-copy"><span class="eyebrow">${escapeHtml(listing.kindLabel || "مصور فوتوغرافي")}</span><h1 id="photographer-title">${title}</h1><p class="photographer-lede">${escapeHtml(listing.description || "")}</p>${serviceArea ? `<p class="photographer-area"><span>مواقع الجلسات</span><strong>${escapeHtml(serviceArea)}</strong></p>` : ""}${contact}${social}</div>
      <figure class="photographer-cover">${cover ? renderImage(cover, true) : ""}</figure>
    </section>
    ${galleryMarkup ? `<section class="photographer-gallery" aria-labelledby="photographer-gallery-title"><div class="photographer-gallery-heading"><div><span class="eyebrow">من خلف العدسة</span><h2 id="photographer-gallery-title">مختارات من أعمال ${title}</h2></div><p>لحظات من جلسات تصوير متنوعة في البحر الأحمر.</p></div><div class="photographer-gallery-grid">${galleryMarkup}</div></section>` : ""}
    ${source ? `<footer class="photographer-source"><span>مصدر الصور</span>${source}</footer>` : ""}
  </main>`;
}

export function pageBody(page, listings = [], listing = null) {
  if (page.key === "home") return homePage(listings);
  if (page.key === "policy") return policyPage();
  if (page.key === "places") return collectionPage({ title: "أماكن التصوير", intro: "اكتشف مساحات تصوير متنوعة، مع تفاصيل واضحة عن الموقع والأسعار والمصدر.", kind: "place", active: page.path, pageKey: page.key, eyebrow: "مساحات تُلهم اللقطة", listings });
  if (page.key === "photographers") return collectionPage({ title: "المصورون", intro: "تصفّح ملفات المصورين وخدماتهم، وتواصل مباشرة من خلال بيانات الإدراج المعتمدة.", kind: "photographer", active: page.path, pageKey: page.key, eyebrow: "من خلف العدسة", listings });
  if (page.key === "services") return collectionPage({ title: "خدمات التصوير", intro: "خدمات وتجهيزات تساعدك على إعداد جلسة التصوير، بتفاصيل تُراجع قبل النشر.", kind: "service", active: page.path, pageKey: page.key, eyebrow: "تفاصيل تُكمل المشهد", listings });
  if (page.key === "explore") return collectionPage({ title: "استكشف الدليل", intro: "ابحث بين أماكن التصوير والمصورين والخدمات، وصفِّ النتائج بحسب المنطقة والسعر والعروض.", kind: "", active: page.path, pageKey: page.key, eyebrow: "كل الخيارات في مكان واحد", listings });
  return listing?.kind === "photographer" ? photographerDetailPage(listing) : detailPage(listing);
}

export function clientScriptData(listings) {
  return `<script type="application/json" id="listings-data">${JSON.stringify(listings).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026")}</script>`;
}
