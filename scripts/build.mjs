import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { routes, pageBody, renderHeader, renderFooter, clientScriptData } from "./site.js";
import registeredSessionKeys from "../functions/session-keys.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const output = path.join(root, "dist");
const esc = (value = "") => String(value).replace(/[&<>"']/g, (character) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
}[character]));
const allowedKinds = new Set(["place", "photographer", "service"]);
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function isWebUrl(value) {
  try { return ["http:", "https:"].includes(new URL(value).protocol); }
  catch { return false; }
}

function validateSiteUrl(value) {
  if (!value) return "";
  try {
    const parsed = new URL(value);
    if (!["http:", "https:"].includes(parsed.protocol) || parsed.pathname !== "/" || parsed.search || parsed.hash) throw new Error();
    return parsed.origin;
  } catch {
    throw new Error("SITE_URL must be an absolute http(s) origin, for example https://example.org");
  }
}

// Card and gallery previews use bounded responsive variants; the source image
// remains available at full resolution in the lightbox.
const responsiveWidths = [360, 720, 1200];

async function generateResponsiveVariants(listings) {
  const sources = new Set();
  for (const listing of listings) {
    for (const image of listing.images || []) if (image.src?.startsWith("/images/")) sources.add(image.src);
    for (const session of listing.sessions || []) {
      for (const image of session.images || []) if (image.src?.startsWith("/images/")) sources.add(image.src);
    }
  }

  const variantsBySource = new Map();
  const optimizedDirectory = path.join(output, "images", "_optimized");
  await mkdir(optimizedDirectory, { recursive: true });
  let generatedFiles = 0;
  let originalBytes = 0;
  let derivativeBytes = 0;
  const sourceList = [...sources];
  let cursor = 0;

  async function processSource(src) {
    const publicDirectory = path.join(root, "public");
    const sourcePath = path.resolve(publicDirectory, `.${src}`);
    const relativePath = path.relative(publicDirectory, sourcePath);
    if (relativePath.startsWith("..") || path.isAbsolute(relativePath)) throw new Error(`Unsafe image path: ${src}`);
    const sourceBuffer = await readFile(sourcePath);
    const metadata = await sharp(sourceBuffer).metadata();
    if (!metadata.width || !metadata.height) throw new Error(`Unable to read image dimensions: ${src}`);

    const widths = [...new Set([...responsiveWidths.filter((width) => width < metadata.width), metadata.width <= 1200 ? metadata.width : 1200])];
    const fingerprint = createHash("sha256").update(src).update("\0").update(sourceBuffer).digest("hex").slice(0, 16);
    const variants = { avif: [], webp: [] };

    for (const width of widths) {
      const stem = `${fingerprint}-${width}`;
      const avifPath = path.join(optimizedDirectory, `${stem}.avif`);
      const webpPath = path.join(optimizedDirectory, `${stem}.webp`);
      const [avifInfo, webpInfo] = await Promise.all([
        sharp(sourceBuffer).rotate().resize({ width, withoutEnlargement: true }).avif({ quality: 50, effort: 4 }).toFile(avifPath),
        sharp(sourceBuffer).rotate().resize({ width, withoutEnlargement: true }).webp({ quality: 76, effort: 4 }).toFile(webpPath)
      ]);
      variants.avif.push({ src: `/images/_optimized/${stem}.avif`, width: avifInfo.width });
      variants.webp.push({ src: `/images/_optimized/${stem}.webp`, width: webpInfo.width });
      derivativeBytes += avifInfo.size + webpInfo.size;
      generatedFiles += 2;
    }

    originalBytes += sourceBuffer.byteLength;
    variantsBySource.set(src, variants);
  }

  await Promise.all(Array.from({ length: Math.min(4, sourceList.length) }, async () => {
    while (cursor < sourceList.length) {
      const src = sourceList[cursor++];
      await processSource(src);
    }
  }));

  console.log(`Generated ${generatedFiles} responsive image variants for ${sourceList.length} source images; sources ${(originalBytes / 1048576).toFixed(1)} MiB, variants ${(derivativeBytes / 1048576).toFixed(1)} MiB.`);
  return variantsBySource;
}

function safeImages(images) {
  return Array.isArray(images)
    ? images
      .filter((image) => image?.permissionGranted === true && typeof image.src === "string" && (/^\/(?!\/)/.test(image.src) || isWebUrl(image.src)))
      .map((image) => {
        const { source_id, source_name, sourceId, sourceName, ...publicImage } = image;
        return publicImage;
      })
    : [];
}

function safeListings(listings) {
  if (!Array.isArray(listings)) throw new Error("content/listings.json must contain a JSON array");
  const slugs = new Set();
  const approved = [];
  for (const item of listings) {
    if (!item || item.approved !== true) continue;
    if (typeof item.slug !== "string" || !slugPattern.test(item.slug)) {
      console.warn(`Skipping approved listing with invalid slug: ${String(item.slug)}`);
      continue;
    }
    if (!allowedKinds.has(item.kind) || typeof item.title !== "string" || !item.title.trim() || !isWebUrl(item.originalSource?.url)) {
      console.warn(`Skipping approved listing '${item.slug}' without a supported type, title, and original source URL`);
      continue;
    }
    if (slugs.has(item.slug)) throw new Error(`Duplicate listing slug: ${item.slug}`);
    slugs.add(item.slug);

    const clean = { ...item };
    if (clean.kind === "photographer") delete clean.originalSource;
    if (!Number.isFinite(clean.priceFrom) || clean.priceFrom < 0) delete clean.priceFrom;
    if (!(clean.offer === true && typeof clean.offerText === "string" && clean.offerText.trim())) {
      clean.offer = false;
      delete clean.offerText;
    }
    clean.images = safeImages(clean.images);
    clean.sessions = Array.isArray(clean.sessions) ? clean.sessions.filter((session) => session && typeof session.slug === "string" && slugPattern.test(session.slug) && typeof session.title === "string" && session.title.trim()).map((session) => {
      const safeSession = { ...session, images: safeImages(session.images) };
      if (!safeSession.images.length) return null;
      if (!safeSession.images.some((image) => image.src === safeSession.cover)) safeSession.cover = safeSession.images[0].src;
      delete safeSession.locationSources;
      delete safeSession.locationNote;
      delete safeSession.locationStatus;
      if (!isWebUrl(safeSession.locationUrl)) delete safeSession.locationUrl;
      if (isWebUrl(safeSession.mapEmbedUrl)) {
        const mapHost = new URL(safeSession.mapEmbedUrl).hostname;
        if (!(["maps.google.com", "www.google.com", "google.com"].includes(mapHost) && safeSession.mapEmbedUrl.includes("output=embed"))) delete safeSession.mapEmbedUrl;
      } else {
        delete safeSession.mapEmbedUrl;
      }
      delete safeSession.sourceUrl;
      if (!/^\d{8,15}$/.test(String(safeSession.whatsappPhone || ""))) delete safeSession.whatsappPhone;
      return safeSession;
    }).filter(Boolean) : [];
    if (clean.contact?.url && !/^(mailto:|tel:|https?:\/\/)/i.test(clean.contact.url) && !/^\/(?!\/)/.test(clean.contact.url)) delete clean.contact;
    approved.push(clean);
  }
  return approved;
}

function metadata(page, listing, siteUrl) {
  const title = listing ? `${listing.title} | تفاصيل في دليل أماكن التصوير` : `${page.title} | أماكن: دليل التصوير والخدمات`;
  let description = listing
    ? (listing.metaDescription || listing.description || `تفاصيل ${listing.title} في دليل أماكن التصوير والخدمات.`)
    : page.description;
  if (description.length < 50) description += " تعرّف على التفاصيل المعتمدة ومصدر المعلومات في الدليل.";
  if (description.length > 160) description = `${description.slice(0, 157).trimEnd()}…`;
  const pageUrl = siteUrl ? siteUrl + page.path : "";
  const canonical = siteUrl ? `\n  <link rel="canonical" href="${esc(pageUrl)}">\n  <meta property="og:url" content="${esc(pageUrl)}">` : "";
  const permittedImage = listing?.images?.find((image) => image.permissionGranted === true)?.src;
  const imagePath = permittedImage || "/images/hero-amaken-web.jpg";
  const imageUrl = siteUrl ? (/^https?:\/\//i.test(imagePath) ? imagePath : siteUrl + imagePath) : "";
  const socialImage = siteUrl ? `\n  <meta property="og:image" content="${esc(imageUrl)}">\n  <meta name="twitter:image" content="${esc(imageUrl)}">` : "";
  return `  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <meta name="keywords" content="أماكن تصوير، مصورون، خدمات تصوير، استوديوهات تصوير، دليل تصوير">
  <meta property="og:locale" content="ar_AR">
  <meta property="og:type" content="${listing ? "article" : "website"}">
  <meta property="og:site_name" content="أماكن">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(description)}">${canonical}${socialImage}`;
}

function documentHtml(page, listings, siteUrl, listing = null, imageVariants = new Map()) {
  const active = page.navActive || page.path;
  const body = pageBody(page, listings, listing, imageVariants);
  const json = clientScriptData(listings, imageVariants);
  const imagePreload = page.key === "home" ? '  <link rel="preload" as="image" href="/images/hero-amaken-web.jpg" fetchpriority="high">\n' : "";
  const html = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#315B47">
${metadata(page, listing, siteUrl)}
${imagePreload}  <link rel="stylesheet" href="/styles.css">
  <link rel="stylesheet" href="/sessions.css">
  ${listing?.kind === "photographer" || page.key === "session" ? '  <link rel="stylesheet" href="/photographer.css">\n' : ""}  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Ccircle cx='20' cy='20' r='19' fill='%23F0E8D8'/%3E%3Cpath d='m7 27 11-15 5 7 4-6 8 14H7Z' fill='none' stroke='%23315B47' stroke-width='2'/%3E%3C/svg%3E">
</head>
<body>
  <a class="skip-link" href="#main-content">انتقل إلى المحتوى</a>
  ${renderHeader(active)}
  ${body}
  ${renderFooter()}
  ${json}
  <script src="/app.js" defer></script>
</body>
</html>
`;
  return html.replace(/[ \t]+$/gm, "");
}

const descriptions = {
  home: "دليل عربي لاكتشاف أماكن التصوير والمصورين والخدمات الإبداعية. ابحث حسب المنطقة ونوع الخدمة والسعر والعروض.",
  explore: "استكشف أماكن التصوير والمصورين وخدمات التصوير، وابحث حسب المنطقة والسعر والعروض.",
  places: "تصفّح أماكن التصوير والاستوديوهات والمساحات مع تفاصيل ومصادر موثوقة.",
  photographers: "اكتشف المصورين وخدماتهم من خلال إدراجات واضحة ومراجعة.",
  services: "دليل خدمات التصوير المرتبطة بجلسات التصوير والإنتاج الإبداعي.",
  policy: "تعرّف على سياسة أماكن لمراجعة الإدراجات ومصادرها واحترام أذونات الصور والمعلومات."
};
const sitemapPaths = [...routes.map((page) => page.path)];

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
const rawListings = JSON.parse(await readFile(path.join(root, "content/listings.json"), "utf8"));
const listings = safeListings(rawListings);
const siteUrl = validateSiteUrl(process.env.SITE_URL || "https://group-amaken.pages.dev");
const contentSessionKeys = listings.flatMap((photographer) => (photographer.sessions || []).map((session) => `${photographer.slug}/${session.slug}`)).sort();
if (JSON.stringify([...registeredSessionKeys].sort()) !== JSON.stringify(contentSessionKeys)) {
  throw new Error("functions/session-keys.js must match every approved session in content/listings.json before building.");
}
await cp(path.join(root, "public"), output, { recursive: true });
await rm(path.join(output, "images/hero-amaken.jpg"), { force: true });
const imageVariants = await generateResponsiveVariants(listings);
await mkdir(path.join(output, "data"), { recursive: true });
await writeFile(path.join(output, "data/listings.json"), `${JSON.stringify(listings, null, 2)}\n`);

for (const sourcePage of routes) {
  const page = { ...sourcePage, description: descriptions[sourcePage.key] };
  const directory = sourcePage.path === "/" ? output : path.join(output, sourcePage.path.slice(1));
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, "index.html"), documentHtml(page, listings, siteUrl, null, imageVariants), "utf8");
}

for (const listing of listings) {
  const page = {
    key: "detail",
    path: `/listing/${listing.slug}/`,
    title: `${listing.title} — تفاصيل الإدراج`,
    description: listing.metaDescription || listing.description || `تفاصيل ${listing.title} في دليل أماكن التصوير والخدمات.`,
    navActive: "/explore/"
  };
  const directory = path.join(output, "listing", listing.slug);
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, "index.html"), documentHtml(page, listings, siteUrl, listing, imageVariants), "utf8");
  sitemapPaths.push(page.path);
}

for (const photographer of listings.filter((item) => item.kind === "photographer")) {
  for (const session of photographer.sessions || []) {
    const page = {
      key: "session",
      path: `/photographers/${photographer.slug}/sessions/${session.slug}/`,
      title: session.title,
      description: session.metaDescription || session.description || `صور جلسة تصوير من أعمال ${photographer.title}.`,
      navActive: "/photographers/"
    };
    const sessionListing = { ...session, kind: "session", photographerName: photographer.title, photographerSlug: photographer.slug };
    const directory = path.join(output, "photographers", photographer.slug, "sessions", session.slug);
    await mkdir(directory, { recursive: true });
    await writeFile(path.join(directory, "index.html"), documentHtml(page, listings, siteUrl, sessionListing, imageVariants), "utf8");
    sitemapPaths.push(page.path);
  }
}

if (siteUrl) {
  const entries = sitemapPaths.map((route) => `  <url><loc>${esc(siteUrl + route)}</loc></url>`).join("\n");
  await writeFile(path.join(output, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`);
  await writeFile(path.join(output, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`);
} else {
  await writeFile(path.join(output, "robots.txt"), "User-agent: *\nAllow: /\n");
}

console.log(`Built ${routes.length} static pages and ${listings.length} approved listing detail page(s) in dist/.`);
console.log(siteUrl ? `SEO canonical URLs and sitemap generated for ${siteUrl}.` : "SITE_URL not set; canonical tags and sitemap omitted until the production domain is known.");
