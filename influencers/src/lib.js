// Shared helpers: who is asking (phone type, bot, where they came from), hashing, store links, small HTTP helpers.

export const DEFAULTS = {
  ios_url: "https://apps.apple.com/cm/app/confiance-vtc-premium/id6798350341",
  android_url: "https://play.google.com/store/apps/details?id=com.confiance.rider",
  apple_pt: "",
};

// An influencer by link code: the current code, or an earlier one that was changed since.
export const BY_CODE = "slug = ?1 OR id = (SELECT influencer_id FROM aliases WHERE slug = ?1)";

// First path segments that are never a link code.
export const RESERVED = new Set(["admin", "api", "assets", "qr", "app", "go", "login", "setup", "static", "cdn-cgi", "index", "download", "favicon.ico", "robots.txt"]);
export const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])$/;
export const NETWORKS = ["instagram", "tiktok", "facebook", "youtube", "snapchat", "x", "whatsapp", "other"];

// Link previews (WhatsApp, iMessage, Facebook...), crawlers and scripts: they get the page, they are not a click.
// "(?<!cu)bot" keeps Cubot phones out of it.
const BOT_RE = /(?<!cu)bot\b|crawl|spider|slurp|preview|facebookexternalhit|facebot|whatsapp\/|skypeuri|slack-img|embedly|vkshare|google-inspectiontool|headless|lighthouse|pingdom|uptime|monitor|curl\/|wget|python|go-http-client|okhttp|axios|node-fetch|undici|java\/|libwww|scrapy|httpclient|^$/i;
export const isBot = (ua) => BOT_RE.test(ua || "");
export const isPrefetch = (request) => /prefetch|preview|prerender/i.test(`${request.headers.get("sec-purpose") || ""} ${request.headers.get("purpose") || ""} ${request.headers.get("x-purpose") || ""}`);

export function detectOS(ua) {
  if (/android/i.test(ua)) return "android";
  if (/iphone|ipad|ipod/i.test(ua)) return "ios";
  return "other";
}

const HOSTS = [
  [/(^|\.)instagram\.com$/, "instagram"], [/(^|\.)(facebook\.com|fb\.com|fb\.me|messenger\.com)$/, "facebook"],
  [/(^|\.)tiktok\.com$/, "tiktok"], [/(^|\.)(t\.co|twitter\.com|x\.com)$/, "x"], [/(^|\.)(youtube\.com|youtu\.be)$/, "youtube"],
  [/(^|\.)snapchat\.com$/, "snapchat"], [/(^|\.)(wa\.me|whatsapp\.com)$/, "whatsapp"], [/(^|\.)(t\.me|telegram\.org)$/, "telegram"],
  [/(^|\.)(linkedin\.com|lnkd\.in)$/, "linkedin"], [/(^|\.)google\.[a-z.]+$/, "google"],
];
// Where the click came from: the app whose built-in browser opened the link, else the referring site.
export function sourceOf(ua, referer, selfHosts, hint) {
  if (hint === "qr") return "qr";
  if (/instagram/i.test(ua)) return "instagram";
  if (/tiktok|musical_ly|bytedance/i.test(ua)) return "tiktok";
  if (/FBAN|FBAV|FB_IAB|FB4A/.test(ua)) return "facebook";
  if (/snapchat/i.test(ua)) return "snapchat";
  if (/twitter/i.test(ua)) return "x";
  if (/linkedinapp/i.test(ua)) return "linkedin";
  let host = "";
  try { host = new URL(referer).hostname.toLowerCase(); } catch { /* no referrer */ }
  if (!host || selfHosts.includes(host)) return "direct";
  for (const [re, name] of HOSTS) if (re.test(host)) return name;
  return host.replace(/^www\./, "").slice(0, 60);
}

export function iosUrl(base, slug, pt) {
  const u = new URL(base);
  if (slug) { u.searchParams.set("ct", slug.slice(0, 40)); u.searchParams.set("mt", "8"); if (pt) u.searchParams.set("pt", pt); }
  return u.toString();
}
export function androidUrl(base, slug) {
  const u = new URL(base);
  if (slug) u.searchParams.set("referrer", `utm_source=influencer&utm_medium=link&utm_campaign=${slug}`);
  return u.toString();
}

export const tzOf = (env) => env.TIMEZONE || "Africa/Douala";
const fmts = new Map();
// YYYY-MM-DD of a moment in the business time zone.
export function dayOf(ms, tz) {
  let f = fmts.get(tz);
  if (!f) fmts.set(tz, f = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }));
  return f.format(new Date(ms));
}

const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
export const sha = async (text) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
export const randomHex = (bytes = 16) => hex(crypto.getRandomValues(new Uint8Array(bytes)));
export function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

const PBKDF2_ROUNDS = 100000; // the most Workers allows
async function pbkdf2(password, saltHex, rounds) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const salt = new Uint8Array(saltHex.match(/../g).map((h) => parseInt(h, 16)));
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: rounds }, key, 256));
}
export async function hashPassword(password) {
  const salt = randomHex(16);
  return `pbkdf2$${PBKDF2_ROUNDS}$${salt}$${await pbkdf2(password, salt, PBKDF2_ROUNDS)}`;
}
export async function checkPassword(password, stored) {
  const [kind, rounds, salt, hash] = String(stored).split("$");
  if (kind !== "pbkdf2" || !salt || !hash) return false;
  return safeEqual(await pbkdf2(password, salt, Number(rounds)), hash);
}

export function settingsFrom(rows) {
  const s = { ...DEFAULTS };
  for (const r of rows) s[r.key] = r.value;
  return s;
}
// A random value kept in settings (the hashing salt, the app key): created the first time it is needed.
export async function ensureSecret(env, key) {
  await env.DB.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)").bind(key, randomHex(key === "salt" ? 32 : 20)).run();
  return (await env.DB.prepare("SELECT value FROM settings WHERE key = ?").bind(key).first()).value;
}

// The address influencer links are shared under: the short one (LINK_HOST) when there is one, else the address the request came to.
export const linkBase = (env, url) => (env.LINK_HOST ? `https://${env.LINK_HOST}` : url.origin);
export const clientIp = (request) => request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for") || "";
export const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers } });
export const fail = (status, error, extra = {}) => json({ error, ...extra }, status);
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
