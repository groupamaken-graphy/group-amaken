(() => {
  const dataElement = document.getElementById("listings-data");
  let listings = [];
  try { listings = JSON.parse(dataElement?.textContent || "[]"); } catch { listings = []; }

  const page = document.querySelector("main[data-page]");
  const collection = page && ["home", "explore", "places", "photographers", "services"].includes(page.dataset.page);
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
    const kindNames = { place: "مكان تصوير", photographer: "مصور", service: "خدمة تصوير", session: "جلسة تصوير" };
    const esc = (value = "") => String(value).replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" })[character]);
    const parsePrice = (value) => {
      const digits = String(value).replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit))).replace(/[٬,]/g, "").replace("٫", ".");
      return digits.trim() ? Number(digits) : null;
    };

    [...new Set(listings.map((item) => item.district).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ar")).forEach((district) => {
      const option = document.createElement("option"); option.value = district; option.textContent = district; areaSelect?.append(option);
    });

    function card(item) {
      const displayTitle = item.kind === "session" ? (item.placeName || item.title) : item.title;
      const location = [item.district, item.city].filter(Boolean).map(esc).join("، ");
      const image = item.kind === "session"
        ? (item.images || []).find((entry) => entry?.permissionGranted === true && entry.src === item.cover) || item.images?.find((entry) => entry?.permissionGranted === true)
        : Array.isArray(item.images) && item.images.find((entry) => entry?.permissionGranted === true && entry.src && (/^\/(?!\/)/.test(entry.src) || /^https?:\/\//i.test(entry.src)));
      const imageHtml = image ? `<img src="${esc(image.src)}" alt="${esc(image.alt || displayTitle)}" loading="lazy">` : `<span class="card-art" aria-hidden="true"><span>أ.</span></span>`;
      const from = Number.isFinite(item.priceFrom) && item.priceFrom >= 0 ? new Intl.NumberFormat("ar").format(item.priceFrom) : "";
      const to = Number.isFinite(item.priceTo) && item.priceTo >= item.priceFrom ? new Intl.NumberFormat("ar").format(item.priceTo) : "";
      const price = from ? `<span class="card-price">${to && to !== from ? `من ${from} إلى ${to}` : `يبدأ من ${from}`}${item.currency ? ` ${esc(item.currency)}` : ""}</span>` : "";
      const offer = item.offer && item.offerText ? `<span class="card-offer">${esc(item.offerText)}</span>` : "";
      const kind = esc(item.kindLabel || kindNames[item.kind] || "إدراج موثّق");
      const href = item.kind === "session"
        ? `/photographers/${encodeURIComponent(item.photographerSlug || "ibrahim-matar")}/sessions/${encodeURIComponent(item.slug)}/`
        : `/listing/${encodeURIComponent(item.slug)}/`;
      if (item.kind === "session") {
        const count = new Intl.NumberFormat("ar-EG").format(item.imageCount || item.images?.length || 0);
        return `<article class="listing-card session-listing-card"><a class="session-listing-visual" href="${href}" aria-label="استكشف ${esc(displayTitle)}">${imageHtml}<span class="session-listing-count">${count} صورة</span><span class="session-listing-title">${esc(displayTitle)}</span><span class="session-listing-arrow" aria-hidden="true">↗</span></a></article>`;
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
      const filtered = listings.filter((item) => {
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
      if (grid) grid.innerHTML = filtered.map(card).join("");
      if (count) count.textContent = `${new Intl.NumberFormat("ar").format(filtered.length)} ${filtered.length === 1 ? "إدراج" : "إدراجات"}`;
      if (empty) {
        empty.hidden = filtered.length !== 0;
        const title = document.getElementById("empty-title");
        const copy = document.getElementById("empty-copy");
        const noData = listings.length === 0;
        if (title) title.textContent = noData ? "لا توجد إدراجات منشورة بعد" : "لا توجد نتائج مطابقة";
        if (copy) copy.textContent = noData ? "نضيف الأماكن والخدمات بعد مراجعة التفاصيل والتأكد من الإذن باستخدام المعلومات والصور." : "جرّب تغيير كلمة البحث أو مسح بعض المرشحات للعثور على ما تبحث عنه.";
      }
    }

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

  const toggle = document.querySelector(".menu-toggle");
  const nav = document.getElementById("primary-nav");
  toggle?.addEventListener("click", () => {
    const expanded = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!expanded));
    toggle.setAttribute("aria-label", expanded ? "فتح القائمة" : "إغلاق القائمة");
    nav?.classList.toggle("is-open", !expanded);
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
  document.querySelectorAll(".session-gallery-item").forEach((button) => {
    button.addEventListener("click", () => {
      const src = button.dataset.lightboxSrc;
      if (!src || !lightbox || !lightboxImage) {
        if (src) window.open(src, "_blank", "noopener,noreferrer");
        return;
      }
      const alt = button.dataset.lightboxAlt || "صورة من جلسة التصوير";
      lightboxImage.src = src;
      lightboxImage.alt = alt;
      if (lightboxCaption) lightboxCaption.textContent = alt;
      if (typeof lightbox.showModal === "function") lightbox.showModal();
      else window.open(src, "_blank", "noopener,noreferrer");
    });
  });
  lightbox?.addEventListener("click", (event) => {
    if (event.target === lightbox) lightbox.close();
  });
})();
