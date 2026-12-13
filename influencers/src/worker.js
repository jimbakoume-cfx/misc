// Confiance influencer links.
//   /<code>          an influencer's link: counts the click, then sends iPhones to the App Store and Android phones to
//                    Google Play. Computers, link previews and unknown codes get the download page instead.
//   /qr/<code>.svg   the QR code of that link
//   /admin           the dashboard (static files), /api/* its API, /api/v1/install for the mobile app
import { renderSVG } from "uqr";
import { api } from "./api.js";
import { landingPage } from "./landing.js";
import { BY_CODE, RESERVED, SLUG_RE, androidUrl, clientIp, dayOf, detectOS, ensureSecret, fail, iosUrl, isBot, isPrefetch, linkBase, settingsFrom, sha, sourceOf, tzOf } from "./lib.js";

const PAGE_HEADERS = { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "referrer-policy": "strict-origin-when-cross-origin", "x-content-type-options": "nosniff", "x-frame-options": "DENY" };
const ADMIN_CSP = "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";

export default {
  async fetch(request, env, ctx) {
    try {
      return await route(request, env, ctx);
    } catch (err) {
      console.error(err?.stack || err);
      return new URL(request.url).pathname.startsWith("/api/") ? fail(500, "server_error") : new Response("Service indisponible, réessayez dans un instant.", { status: 500 });
    }
  },
};

async function route(request, env, ctx) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || "/";
  if (path.startsWith("/api/")) return api(request, env, url, path);

  const qr = path.match(/^\/qr\/([a-z0-9-]+)\.svg$/);
  if (qr) {
    const svg = renderSVG(`${linkBase(env, url)}/${qr[1]}?s=qr`, { border: 2, ecc: "M", blackColor: "#081A51" });
    return new Response(svg, { headers: { "content-type": "image/svg+xml", "cache-control": "public, max-age=3600" } });
  }

  const first = path.slice(1).split("/")[0].toLowerCase();
  if (path !== "/" && (RESERVED.has(first) || path.indexOf("/", 1) > 0 || first.includes("."))) {
    const res = await env.ASSETS.fetch(request);
    if (first !== "admin") return res;
    const out = new Response(res.body, res);
    out.headers.set("content-security-policy", ADMIN_CSP);
    out.headers.set("x-frame-options", "DENY");
    out.headers.set("referrer-policy", "same-origin");
    out.headers.set("x-content-type-options", "nosniff");
    out.headers.set("cache-control", "no-cache");
    return out;
  }
  if (request.method !== "GET" && request.method !== "HEAD") return new Response("Method not allowed", { status: 405 });
  return link(request, env, ctx, url, SLUG_RE.test(first) ? first : "");
}

async function link(request, env, ctx, url, slug) {
  const ua = request.headers.get("user-agent") || "";
  const [setRes, infRes] = await env.DB.batch([
    env.DB.prepare("SELECT key, value FROM settings"),
    env.DB.prepare(`SELECT id, slug, name, active FROM influencers WHERE ${BY_CODE}`).bind(slug),
  ]);
  const s = settingsFrom(setRes.results);
  const inf = infRes.results[0] || null;
  const code = inf ? inf.slug : "";
  const stores = { ios: iosUrl(s.ios_url, code, s.apple_pt), android: androidUrl(s.android_url, code) };
  const preview = request.method === "HEAD" || isBot(ua) || isPrefetch(request);
  const os = detectOS(ua);
  const counted = inf && inf.active && !preview;

  // The download page: for computers, link previews, and the bare address.
  if (preview || os === "other" || url.pathname === "/") {
    if (counted) ctx.waitUntil(logClick(env, request, url, s, inf, os, "landing"));
    const lang = /^\s*en/i.test(request.headers.get("accept-language") || "") ? "en" : "fr";
    return new Response(landingPage({ lang, origin: linkBase(env, url), slug: code, name: inf ? inf.name : "", stores }), { headers: PAGE_HEADERS });
  }
  if (counted) ctx.waitUntil(logClick(env, request, url, s, inf, os, os === "ios" ? "appstore" : "play"));
  return new Response(null, { status: 302, headers: { location: stores[os], "cache-control": "no-store", "referrer-policy": "no-referrer" } });
}

async function logClick(env, request, url, s, inf, os, dest) {
  try {
    const salt = s.salt || (await ensureSecret(env, "salt"));
    const ip = clientIp(request), ua = request.headers.get("user-agent") || "";
    const [visitor, ipHash] = await Promise.all([sha(`${salt}|${ip}|${ua}`), sha(`${salt}|${ip}`)]);
    const now = Date.now(), cf = request.cf || {};
    await env.DB.prepare("INSERT INTO clicks (influencer_id, ts, day, os, dest, source, country, city, visitor, ip_hash) VALUES (?,?,?,?,?,?,?,?,?,?)")
      .bind(inf.id, Math.floor(now / 1000), dayOf(now, tzOf(env)), os, dest, sourceOf(ua, request.headers.get("referer") || "", [url.hostname, env.LINK_HOST], url.searchParams.get("s")), cf.country || null, cf.city || null, visitor.slice(0, 16), ipHash.slice(0, 24))
      .run();
  } catch (err) {
    console.error("click not recorded", err?.stack || err);
  }
}
