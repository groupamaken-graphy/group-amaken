(() => {
  const dataElement = document.getElementById("listings-data");
  let listings = [];
  try { listings = JSON.parse(dataElement?.textContent || "[]"); } catch { listings = []; }

  const esc = (value = "") => String(value).replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" })[character]);
  const formatCount = (value) => new Intl.NumberFormat("ar-EG").format(Math.max(0, Number(value) || 0));
  const makeVisitorId = () => {
    if (globalThis.crypto?.randomUUID) return crypto.randomUUID();
    if (globalThis.crypto?.getRandomValues) {
      const bytes = crypto.getRandomValues(new Uint8Array(16));
      bytes[6] = (bytes[6] & 0x0f) | 0x40;
      bytes[8] = (bytes[8] & 0x3f) | 0x80;
      const hex = [...bytes].map((value) => value.toString(16).padStart(2, "0")).join("");
      return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
    }
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (character) => {
      const random = Math.random() * 16 | 0;
      return (character === "x" ? random : (random & 3) | 8).toString(16);
    });
  };

  let visitorId = "";
  try {
    visitorId = localStorage.getItem("amaken-anonymous-visitor-v1") || "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(visitorId)) visitorId = "";
    if (!visitorId) {
      visitorId = makeVisitorId();
      localStorage.setItem("amaken-anonymous-visitor-v1", visitorId);
    }
  } catch {
    visitorId = makeVisitorId();
  }

  const engagement = new Map();
  const sessionScore = (key) => {
    const totals = engagement.get(key);
    return totals ? totals.likes + totals.shares : 0;
  };
  const ranked = (items) => items.map((item, index) => ({ item, index })).sort((a, b) => {
    const difference = sessionScore(b.item.engagementKey || "") - sessionScore(a.item.engagementKey || "");
    return difference || a.index - b.index;
  }).map(({ item }) => item);

  function localPicture(image, alt, sizes) {
    if (!image?.src) return `<span class="card-art" aria-hidden="true"><span>أ.</span></span>`;
    const variants = image.responsive || {};
    const buildSrcset = (items = []) => items.map((variant) => `${esc(variant.src)} ${variant.width}w`).join(", ");
    const avif = buildSrcset(variants.avif);
    const webp = buildSrcset(variants.webp);
    const width = Number.isInteger(image.width) && image.width > 0 ? ` width="${image.width}"` : "";
    const height = Number.isInteger(image.height) && image.height > 0 ? ` height="${image.height}"` : "";
    return `<picture>${avif ? `<source type="image/avif" srcset="${avif}" sizes="${esc(sizes)}">` : ""}${webp ? `<source type="image/webp" srcset="${webp}" sizes="${esc(sizes)}">` : ""}<img src="${esc(image.src)}"${webp ? ` srcset="${webp}" sizes="${esc(sizes)}"` : ""} alt="${esc(alt || image.alt || "")}"${width}${height} loading="lazy" decoding="async"></picture>`;
  }

  async function api(action, data = {}) {
    const response = await fetch("/api/session-engagement", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, visitorId, ...data })
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error || "engagement_unavailable");
    return payload;
  }

  function updateEngagementControls(totals) {
    engagement.set(totals.key, totals);
    document.querySelectorAll(".session-engagement-controls").forEach((controls) => {
      if (controls.dataset.sessionKey !== totals.key) return;
      const likeButton = controls.querySelector('[data-engagement-action="like"]');
      const shareButton = controls.querySelector('[data-engagement-action="share"]');
      const likes = controls.querySelector('[data-count="likes"]');
      const shares = controls.querySelector('[data-count="shares"]');
      if (likes) likes.textContent = formatCount(totals.likes);
      if (shares) shares.textContent = formatCount(totals.shares);
      if (likeButton) {
        likeButton.setAttribute("aria-pressed", String(Boolean(totals.liked)));
        likeButton.classList.toggle("is-liked", Boolean(totals.liked));
        likeButton.setAttribute("aria-label", totals.liked ? `إلغاء الإعجاب، ${totals.likes}` : `إعجاب، ${totals.likes}`);
      }
      if (shareButton) shareButton.setAttribute("aria-label", `مشاركة، ${totals.shares}`);
    });
  }

  const page = document.querySelector("main[data-page]");
  const collection = page && ["home", "explore", "places", "photographers", "services"].includes(page.dataset.page);
  let rerenderCollection = () => {};

  if (collection) {
    const grid = document.getElementById("listing-grid");
    const empty = document.getElementById("empty-state");
    const count = document.getElementById("result-count");
    const queryInput = document.getElementById("filter-query");
    const areaSelect = document.getElementById("filter-area");
    const kindSelect = document.getElementById("filter-kind");
    const minPriceInput = document.getElementById("filter-price-min");
    const maxPriceInput = document.getElementById("filter-price-max");
    const offersInput = document.getElementById("filter-offers");
    const fixedKind = page.dataset.kind || "";
    const hiddenFromHome = new Set(["golf-session", "ibrahim-matar", "karim-ahmed"]);
    const searchableListings = page.dataset.page === "home" ? listings.filter((item) => !hiddenFromHome.has(item.slug)) : listings;
    const kindNames = { place: "مكان تصوير", photographer: "مصور", service: "خدمة تصوير", session: "جلسة تصوير" };
    const parsePrice = (value) => {
      const digits = String(value).replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit))).replace(/[٬,]/g, "").replace("٫", ".");
      return digits.trim() ? Number(digits) : null;
    };

    [...new Set(searchableListings.map((item) => item.district).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ar")).forEach((district) => {
      const option = document.createElement("option"); option.value = district; option.textContent = district; areaSelect?.append(option);
    });

    function card(item) {
      const displayTitle = item.kind === "session" ? (item.placeName || item.title) : item.title;
      const location = [item.district, item.city].filter(Boolean).map(esc).join("، ");
      const image = item.kind === "session"
        ? (item.images || []).find((entry) => entry?.permissionGranted === true && entry.src === item.cover) || item.images?.find((entry) => entry?.permissionGranted === true)
        : Array.isArray(item.images) && item.images.find((entry) => entry?.permissionGranted === true && entry.src && (/^\/(?!\/)/.test(entry.src) || /^https?:\/\//i.test(entry.src)));
      const imageHtml = localPicture(image, image?.alt || displayTitle, "(max-width: 640px) 94vw, (max-width: 900px) 47vw, 360px");
      const from = Number.isFinite(item.priceFrom) && item.priceFrom >= 0 ? new Intl.NumberFormat("ar").format(item.priceFrom) : "";
      const to = Number.isFinite(item.priceTo) && item.priceTo >= item.priceFrom ? new Intl.NumberFormat("ar").format(item.priceTo) : "";
      const price = from ? `<span class="card-price">${to && to !== from ? `من ${from} إلى ${to}` : `يبدأ من ${from}`}${item.currency ? ` ${esc(item.currency)}` : ""}</span>` : "";
      const offer = item.offer && item.offerText ? `<span class="card-offer">${esc(item.offerText)}</span>` : "";
      const kind = esc(item.kindLabel || kindNames[item.kind] || "إدراج موثّق");
      const href = item.kind === "session"
        ? `/photographers/${encodeURIComponent(item.photographerSlug || "ibrahim-matar")}/sessions/${encodeURIComponent(item.slug)}/`
        : `/listing/${encodeURIComponent(item.slug)}/`;
      if (item.kind === "session") {
        const number = new Intl.NumberFormat("ar-EG").format(item.imageCount || item.images?.length || 0);
        const controls = page.dataset.page === "home" ? "" : `<div class="session-engagement-controls" data-session-key="${esc(item.engagementKey || "")}" aria-label="التفاعل مع الجلسة"><button class="session-engagement-button session-like-button" type="button" data-engagement-action="like" aria-label="إعجاب" aria-pressed="false"><span class="engagement-icon" aria-hidden="true">♡</span><span class="engagement-count" data-count="likes">0</span><span class="sr-only">إعجاب</span></button><button class="session-engagement-button session-share-button" type="button" data-engagement-action="share" aria-label="مشاركة"><span class="engagement-icon" aria-hidden="true">↗</span><span class="engagement-count" data-count="shares">0</span><span class="sr-only">مشاركة</span></button></div>`;
        return `<article class="listing-card session-listing-card" data-engagement-key="${esc(item.engagementKey || "")}"><a class="session-listing-visual" href="${href}" aria-label="استكشف ${esc(displayTitle)}">${imageHtml}<span class="session-listing-count">${number} صورة</span><span class="session-listing-title">${esc(displayTitle)}</span><span class="session-listing-arrow" aria-hidden="true">↗</span></a>${controls}</article>`;
      }
      return `<article class="listing-card"><a class="card-media" href="${href}" aria-label="عرض تفاصيل ${esc(item.title)}">${imageHtml}<span class="card-category">${kind}</span></a><div class="card-body"><div class="card-title-row"><h3><a href="${href}">${esc(item.title)}</a></h3>${location ? `<span class="card-location">⌖ ${location}</span>` : ""}</div><p>${esc(item.description || "تفاصيل مختصرة للإدراج المعتمد.")}</p><div class="card-meta">${price}${offer}</div><a class="card-more" href="${href}">التفاصيل <span aria-hidden="true">↗</span></a></div></article>`;
    }

    function update() {
      const query = (queryInput?.value || "").trim().toLocaleLowerCase("ar");
      const area = areaSelect?.value || "";
      const kind = fixedKind || kindSelect?.value || "";
      const minPrice = parsePrice(minPriceInput?.value || "");
      const maxPrice = parsePrice(maxPriceInput?.value || "");
      const onlyOffers = Boolean(offersInput?.checked);
      const filtered = searchableListings.filter((item) => {
        if (kind && item.kind !== kind) return false;
        if (area && item.district !== area) return false;
        if (query && ![item.title, item.placeName, item.locationArea, item.address, item.district, item.city, item.description, item.kindLabel].filter(Boolean).join(" ").toLocaleLowerCase("ar").includes(query)) return false;
        if (minPrice !== null || maxPrice !== null) {
          if (!Number.isFinite(item.priceFrom)) return false;
          const itemMin = item.priceFrom;
          const itemMax = Number.isFinite(item.priceTo) ? item.priceTo : item.priceFrom;
          if (maxPrice !== null && itemMin > maxPrice) return false;
          if (minPrice !== null && itemMax < minPrice) return false;
        }
        if (onlyOffers && !(item.offer && item.offerText)) return false;
        return true;
      });
      const sorted = ranked(filtered);
      if (grid) {
        grid.innerHTML = sorted.map(card).join("");
        // Filtering and sorting replace the cards; restore cached server totals.
        for (const totals of engagement.values()) updateEngagementControls(totals);
      }
      if (count) count.textContent = `${new Intl.NumberFormat("ar").format(sorted.length)} ${sorted.length === 1 ? "إدراج" : "إدراجات"}`;
      if (empty) {
        empty.hidden = sorted.length !== 0;
        const title = document.getElementById("empty-title");
        const copy = document.getElementById("empty-copy");
        const noData = listings.length === 0;
        if (title) title.textContent = noData ? "لا توجد إدراجات منشورة بعد" : "لا توجد نتائج مطابقة";
        if (copy) copy.textContent = noData ? "نضيف الأماكن والخدمات بعد مراجعة التفاصيل والتأكد من الإذن باستخدام المعلومات والصور." : "جرّب تغيير كلمة البحث أو مسح بعض المرشحات للعثور على ما تبحث عنه.";
      }
    }
    rerenderCollection = update;

    [queryInput, areaSelect, kindSelect, minPriceInput, maxPriceInput, offersInput].filter(Boolean).forEach((control) => control.addEventListener("input", update));
    [areaSelect, kindSelect, offersInput].filter(Boolean).forEach((control) => control.addEventListener("change", update));
    document.querySelectorAll(".reset-filters").forEach((button) => button.addEventListener("click", () => {
      if (queryInput) queryInput.value = "";
      if (areaSelect) areaSelect.value = "";
      if (kindSelect) kindSelect.value = "";
      if (minPriceInput) minPriceInput.value = "";
      if (maxPriceInput) maxPriceInput.value = "";
      if (offersInput) offersInput.checked = false;
      update();
    }));
    update();
  }

  const menuToggle = document.querySelector(".menu-toggle");
  const nav = document.getElementById("primary-nav");
  menuToggle?.addEventListener("click", () => {
    const expanded = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!expanded));
    menuToggle.setAttribute("aria-label", expanded ? "فتح القائمة" : "إغلاق القائمة");
    nav?.classList.toggle("is-open", !expanded);
  });

  document.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-engagement-action]");
    if (!button || button.disabled) return;
    const controls = button.closest(".session-engagement-controls");
    const key = controls?.dataset.sessionKey;
    if (!key) return;
    const action = button.dataset.engagementAction;
    button.disabled = true;
    try {
      if (action === "like") {
        const currentlyLiked = engagement.get(key)?.liked || false;
        const result = await api("like", { key, liked: !currentlyLiked });
        if (result.session) updateEngagementControls(result.session);
      } else if (action === "share") {
        const [photographer, session] = key.split("/");
        const url = new URL(`/photographers/${encodeURIComponent(photographer)}/sessions/${encodeURIComponent(session)}/`, location.origin).href;
        let shared = false;
        if (navigator.share) {
          try {
            await navigator.share({ title: document.querySelector("#session-title")?.textContent || "جلسة تصوير على أماكن", text: "شاهد هذه الجلسة على دليل أماكن", url });
            shared = true;
          } catch (error) {
            if (error?.name === "AbortError") return;
            throw error;
          }
        } else {
          try {
            await navigator.clipboard.writeText(url);
            shared = true;
          } catch {
            const temporary = document.createElement("textarea");
            temporary.value = url;
            temporary.setAttribute("readonly", "");
            temporary.style.position = "fixed";
            temporary.style.opacity = "0";
            document.body.append(temporary);
            temporary.select();
            shared = document.execCommand("copy");
            temporary.remove();
            if (!shared) window.prompt("انسخ رابط الجلسة", url);
          }
        }
        if (shared) {
          const result = await api("share", { key });
          if (result.session) updateEngagementControls(result.session);
        }
      }
      if (collection) rerenderCollection();
      reorderPhotographerSessions();
    } catch (error) {
      console.warn("تعذّر تسجيل التفاعل الآن.", error);
    } finally {
      button.disabled = false;
    }
  });

  function reorderPhotographerSessions() {
    document.querySelectorAll(".session-card-grid").forEach((container) => {
      const cards = [...container.querySelectorAll(":scope > [data-engagement-key]")];
      cards.sort((a, b) => sessionScore(b.dataset.engagementKey) - sessionScore(a.dataset.engagementKey));
      cards.forEach((card) => container.append(card));
    });
  }

  api("summary").then((result) => {
    for (const totals of result.sessions || []) updateEngagementControls(totals);
    if (collection) rerenderCollection();
    reorderPhotographerSessions();
  }).catch(() => {
    // The directory remains usable if the engagement service is unavailable.
  });

  const bookingForm = document.querySelector(".session-booking-form");
  if (bookingForm) {
    const dateInput = bookingForm.querySelector('[name="date"]');
    const status = bookingForm.querySelector(".session-form-status");
    if (dateInput) {
      const today = new Date();
      dateInput.min = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    }
    bookingForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const nameInput = bookingForm.querySelector('[name="name"]');
      const name = nameInput?.value.trim() || "";
      const date = dateInput?.value || "";
      const time = bookingForm.querySelector('[name="time"]')?.value || "";
      const phone = String(bookingForm.dataset.whatsappPhone || "").replace(/\D/g, "");
      if (!name) {
        nameInput?.setCustomValidity("من فضلك اكتب اسمك.");
        nameInput?.reportValidity();
        return;
      }
      nameInput?.setCustomValidity("");
      if (!date || !time || !/^\d{8,15}$/.test(phone)) {
        if (status) status.textContent = "تعذّر تجهيز الطلب الآن. تحقق من البيانات وحاول مرة أخرى.";
        return;
      }
      const [year, month, day] = date.split("-").map(Number);
      const [hour, minute] = time.split(":").map(Number);
      const dateText = new Intl.DateTimeFormat("ar-EG", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date(year, month - 1, day, 12));
      const timeText = new Intl.DateTimeFormat("ar-EG", { hour: "numeric", minute: "2-digit", hourCycle: "h12" }).format(new Date(2000, 0, 1, hour, minute));
      const message = [
        `مرحبًا أستاذ إبراهيم، أرغب في حجز موعد لجلسة التصوير: ${bookingForm.dataset.sessionName || "جلسة التصوير"}.`,
        `الاسم: ${name}`,
        `تاريخ المناسبة: ${dateText}`,
        `الساعة المناسبة للتصوير: ${timeText}`,
        `الموقع: ${bookingForm.dataset.sessionAddress || "فلامنجو لوكيشن، شبرا"}`
      ].join("\n");
      const whatsappUrl = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
      const opened = window.open(whatsappUrl, "_blank", "noopener,noreferrer");
      if (!opened) window.location.assign(whatsappUrl);
    });
  }

  const lightbox = document.querySelector(".photo-lightbox");
  const lightboxImage = lightbox?.querySelector(".lightbox-image");
  const lightboxCaption = lightbox?.querySelector(".lightbox-caption");
  const lightboxCounter = lightbox?.querySelector(".lightbox-counter");
  const photos = [...document.querySelectorAll("[data-lightbox-index]")]
    .map((button) => ({ index: Number(button.dataset.lightboxIndex), src: button.dataset.lightboxSrc, alt: button.dataset.lightboxAlt || "صورة من جلسة التصوير" }))
    .filter((photo) => Number.isInteger(photo.index) && photo.src)
    .sort((a, b) => a.index - b.index);
  let currentPhotoIndex = 0;

  function preloadAdjacent(index) {
    for (const adjacentIndex of [index - 1, index + 1]) {
      const photo = photos[adjacentIndex];
      if (!photo?.src) continue;
      const preload = new Image();
      preload.src = photo.src;
    }
  }

  function showPhoto(index) {
    if (!photos.length || !lightboxImage) return;
    currentPhotoIndex = (index + photos.length) % photos.length;
    const photo = photos[currentPhotoIndex];
    lightboxImage.src = photo.src;
    lightboxImage.alt = photo.alt;
    if (lightboxCaption) lightboxCaption.textContent = photo.alt;
    if (lightboxCounter) lightboxCounter.textContent = `${formatCount(currentPhotoIndex + 1)} / ${formatCount(photos.length)}`;
    const previous = lightbox?.querySelector(".lightbox-prev");
    const next = lightbox?.querySelector(".lightbox-next");
    if (previous) previous.disabled = photos.length < 2;
    if (next) next.disabled = photos.length < 2;
    preloadAdjacent(currentPhotoIndex);
  }

  document.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-lightbox-index]");
    if (!trigger) return;
    const index = Number(trigger.dataset.lightboxIndex);
    if (!lightbox || !lightboxImage || typeof lightbox.showModal !== "function") {
      if (trigger.dataset.lightboxSrc) window.open(trigger.dataset.lightboxSrc, "_blank", "noopener,noreferrer");
      return;
    }
    showPhoto(index);
    lightbox.showModal();
  });
  lightbox?.querySelector(".lightbox-prev")?.addEventListener("click", () => showPhoto(currentPhotoIndex - 1));
  lightbox?.querySelector(".lightbox-next")?.addEventListener("click", () => showPhoto(currentPhotoIndex + 1));
  lightbox?.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight") { event.preventDefault(); showPhoto(currentPhotoIndex + 1); }
    if (event.key === "ArrowLeft") { event.preventDefault(); showPhoto(currentPhotoIndex - 1); }
    if (event.key === "Home") { event.preventDefault(); showPhoto(0); }
    if (event.key === "End") { event.preventDefault(); showPhoto(photos.length - 1); }
  });
  lightbox?.addEventListener("click", (event) => {
    if (event.target === lightbox) lightbox.close();
  });

  let pointerStartX = null;
  lightboxImage?.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "touch") pointerStartX = event.clientX;
  }, { passive: true });
  lightboxImage?.addEventListener("pointerup", (event) => {
    if (pointerStartX === null) return;
    const delta = event.clientX - pointerStartX;
    pointerStartX = null;
    if (Math.abs(delta) > 48) showPhoto(currentPhotoIndex + (delta < 0 ? 1 : -1));
  }, { passive: true });
  lightboxImage?.addEventListener("pointercancel", () => { pointerStartX = null; }, { passive: true });
})();
