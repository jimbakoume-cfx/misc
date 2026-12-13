"use strict";
/* Confiance Kiosk console. No framework: small, fast, and CSP-friendly (no inline scripts). Strings live in i18n.js. */

// ---------- helpers ----------
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// The console may be served under a prefix (e.g. /functions/v1/kiosk/), so every address is relative to the page,
// unless <meta name="kiosk-api"> names the API (static hosting elsewhere): then a bearer token replaces the cookie.
const API_META = (document.querySelector('meta[name="kiosk-api"]')?.content ?? "").trim().replace(/\/$/, "");
const BASE = API_META ? API_META + "/" : new URL(".", location.href).pathname;
const CROSS = !!API_META && new URL(BASE, location.href).origin !== location.origin;
const api_ = (p) => BASE + p.replace(/^\//, "");
// The session token lives in sessionStorage (gone when the tab closes); it is kept in localStorage only when the
// person ticks "stay signed in", so a shared computer does not keep an open session by default.
const tokenStore = {
  get: () => { try { return sessionStorage.getItem("kiosk.token") || localStorage.getItem("kiosk.token") || ""; } catch { return ""; } },
  set: (v, persist = !!localStorage.getItem("kiosk.token")) => { try {
    if (!v) { sessionStorage.removeItem("kiosk.token"); localStorage.removeItem("kiosk.token"); return; }
    sessionStorage.setItem("kiosk.token", v); if (persist) localStorage.setItem("kiosk.token", v); else localStorage.removeItem("kiosk.token");
  } catch { /* private mode */ } },
};
const ICONS = {
  grid: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
  phone: '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M12 18h.01"/>',
  layers: '<path d="M12 2 2 7l10 5 10-5-10-5Z"/><path d="m2 17 10 5 10-5"/><path d="m2 12 10 5 10-5"/>',
  qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/>',
  pkg: '<path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
  sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  check: '<path d="m5 12 5 5L20 7"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>',
  alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8Z"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-2.6-6.4M21 3v6h-6"/>', trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>', download: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>', shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/>',
  wifi: '<path d="M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M2 9a14.5 14.5 0 0 1 20 0"/><path d="M12 20h.01"/>',
  signal: '<path d="M2 20h.01M7 20v-4M12 20v-8M17 20V8M22 4v16"/>',
  nonet: '<path d="M2 2l20 20M8.5 16a5 5 0 0 1 7 0M5 12.5a10 10 0 0 1 5.2-2.7M12 20h.01M16.4 9.4A10 10 0 0 1 19 12.5"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10 21a2 2 0 0 0 4 0"/>',
  pin: '<path d="M12 22s7-7.6 7-12a7 7 0 1 0-14 0c0 4.4 7 12 7 12Z"/><circle cx="12" cy="10" r="2.5"/>',
  car: '<path d="M5 17h14M5 17a2 2 0 1 0 0 .1M19 17a2 2 0 1 0 0 .1M3 12l2-5h14l2 5v5H3Z"/>',
  bolt: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8Z"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20a15 15 0 0 1 0-20"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
};
const ic = (n, cls = "") => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] ?? ""}</svg>`;
const ago = (ts) => { if (!ts) return t("common.never"); const s = Math.max(0, (Date.now() - ts) / 1000); return s < 90 ? t("common.justnow") : s < 3600 ? t("common.minago", { n: Math.round(s / 60) }) : s < 86400 ? t("common.hago", { n: Math.round(s / 3600) }) : t("common.dago", { n: Math.round(s / 86400) }); };
const when = (ts) => ts ? new Date(ts).toLocaleString(LOCALE(), { dateStyle: "medium", timeStyle: "short" }) : "—";
const hhmm = (ts) => new Date(ts).toLocaleTimeString(LOCALE(), { hour: "2-digit", minute: "2-digit" });
const initials = (e) => (e || "?").split(/[@.\s_-]/).filter(Boolean).slice(0, 2).map((x) => x[0].toUpperCase()).join("") || "?";
const canWrite = () => me?.role === "admin";
const ro = () => (canWrite() ? "" : "disabled");
const nf = (n, d = 0) => Number(n ?? 0).toLocaleString(LOCALE(), { maximumFractionDigits: d, minimumFractionDigits: 0 });
const fmtBytes = (b) => { b = Number(b) || 0; if (b < 1048576) return `${nf(b / 1024)} ${t("bytes.kb")}`; if (b < 1073741824) return `${nf(b / 1048576, b < 10 * 1048576 ? 1 : 0)} ${t("bytes.mb")}`; return `${nf(b / 1073741824, 2)} ${t("bytes.gb")}`; };
const fmtMb = (mb) => fmtBytes((Number(mb) || 0) * 1048576);
const fmtGbFromMb = (mb) => mb == null ? "—" : mb >= 1024 ? `${nf(mb / 1024, 1)} ${t("bytes.gb")}` : `${nf(mb)} ${t("bytes.mb")}`;
const MODELS = { "SM-A175": "Galaxy A17", "SM-A176": "Galaxy A17 5G", "SM-A165": "Galaxy A16", "SM-A166": "Galaxy A16 5G", "SM-A155": "Galaxy A15", "SM-A156": "Galaxy A15 5G", "SM-A145": "Galaxy A14", "SM-A065": "Galaxy A06", "SM-A057": "Galaxy A05s", "SM-A055": "Galaxy A05", "SM-A266": "Galaxy A26", "SM-A356": "Galaxy A35", "SM-A366": "Galaxy A36", "SM-A556": "Galaxy A55", "SM-A566": "Galaxy A56" };
function modelName(m) {
  if (!m) return "—";
  const code = /SM-[A-Z]\d{3}/.exec(m)?.[0];
  if (code && MODELS[code]) return `Samsung ${MODELS[code]}`;
  const gen = /SM-A(\d{2})\d/.exec(m); if (gen) return `Samsung Galaxy A${gen[1]}`;
  return m.replace(/^(\w)(\w*)\s+\1\w*/i, (s) => s).replace(/^samsung/i, "Samsung").replace(/^(\w)/, (c) => c.toUpperCase());
}
const NET_ICON = { wifi: "wifi", cellular: "signal", ethernet: "globe", none: "nonet", other: "globe" };
const netLabel = (n) => n ? t(`net.${n}`) : "—";
const netPill = (d) => d.network ? `<span class="net ${d.network}" title="${esc(netLabel(d.network))}">${ic(NET_ICON[d.network] ?? "globe")}<span>${esc(netLabel(d.network))}</span></span>` : `<span class="muted">—</span>`;
const androidShort = (v) => (v || "").replace(/^Android\s*/, "").replace(/\s*\(API.*\)$/, "");

// ---------- loading bar ----------
let inflight = 0, barTimer = null;
function barStart() {
  const b = $("#loadbar"), i = $("#loadbar i");
  if (inflight++ === 0) { i.style.width = "0"; b.classList.add("on"); requestAnimationFrame(() => (i.style.width = "70%")); clearTimeout(barTimer); barTimer = setTimeout(() => (i.style.width = "88%"), 900); }
}
function barEnd() {
  if (--inflight > 0) return;
  const b = $("#loadbar"), i = $("#loadbar i");
  clearTimeout(barTimer); i.style.width = "100%";
  setTimeout(() => { b.classList.remove("on"); setTimeout(() => (i.style.width = "0"), 220); }, 180);
}

// ---------- api ----------
let me = null, tab = "overview", pageData = {}, refreshTimer = null;
const cache = new Map(); // GET url -> last response (shown instantly, then refreshed)
// The API runs next to its database when asked to (Supabase executes the function in that region); from far away a
// page then takes a few hundred milliseconds instead of a few seconds, because every request opens a new connection.
const API_REGION = "eu-west-3";
async function api(method, url, body, raw) {
  barStart();
  try {
    // The session token is always sent as a bearer header: it works through any proxy (Netlify, GitHub Pages) and
    // does not depend on the API's cookie reaching this origin. The cookie remains a fallback for same-origin setups.
    const tok = tokenStore.get();
    // On a slow or unstable connection a request must neither hang for ever nor fail at the first hiccup: reads give up
    // after 30 s and are asked once more, changes after 60 s (never repeated: the first one may have arrived), and
    // file uploads have no limit.
    const ask = () => fetch(api_(url), {
      method, credentials: CROSS ? "omit" : "same-origin",
      headers: { "x-requested-with": "confiance-dashboard", "x-region": API_REGION, ...(tok ? { authorization: `Bearer ${tok}` } : {}), ...(raw ? { "content-type": "application/octet-stream" } : body ? { "content-type": "application/json" } : {}) },
      body: raw ?? (body ? JSON.stringify(body) : undefined),
      signal: raw ? undefined : AbortSignal.timeout(method === "GET" ? 30_000 : 60_000),
    });
    let res;
    try { res = await ask(); }
    catch (e) {
      if (method !== "GET") throw new Error(t("net.slow"));
      await new Promise((r) => setTimeout(r, 1500));
      try { res = await ask(); } catch { throw new Error(t("net.slow")); }
    }
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 && url !== "/api/login") { tokenStore.set(""); showLogin(); throw new Error("Signed out"); }
    if (data.token && /^\/api\/(login|me\/password|me\/2fa\/enable)$/.test(url)) tokenStore.set(data.token, url === "/api/login" ? !!$("#remember")?.checked : undefined);
    if (!res.ok) { const e = new Error(data.error || `HTTP ${res.status}`); e.data = data; throw e; }
    if (data.need2faSetup) { location.hash = "#/account"; }
    if (method === "GET") cache.set(url, data); else setupAt = 0;
    return data;
  } finally { barEnd(); }
}
const get = (url) => api("GET", url);

// ---------- ui primitives ----------
function toast(msg, kind = "ok") {
  const el = document.createElement("div");
  el.className = `toast ${kind === "err" ? "err" : ""}`;
  el.innerHTML = `${ic(kind === "err" ? "alert" : "check")}<span>${esc(msg)}</span>`;
  $("#toasts").appendChild(el);
  setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 300); }, kind === "err" ? 6000 : 3200);
}
const fail = (e) => { if (e.message !== "Signed out") toast(e.message, "err"); };
function ask({ title, body = "", ok = t("common.confirm"), danger = false, input = null }) {
  return new Promise((resolve) => {
    const dlg = $("#cfm");
    $("#cfmBody").innerHTML = `<div class="hd"><h2>${esc(title)}</h2></div><div class="bd">${body ? `<p style="margin:0;color:var(--text-2)">${esc(body)}</p>` : ""}${input ? `<div class="field"><label for="cfmIn">${esc(input.label)}</label><input id="cfmIn" placeholder="${esc(input.placeholder ?? "")}" autocomplete="off"></div>` : ""}</div>
      <div class="ft"><button class="btn ${danger ? "danger" : ""}" id="cfmOk">${esc(ok)}</button><button class="btn ghost" id="cfmNo">${esc(t("common.cancel"))}</button></div>`;
    dlg.showModal();
    const done = (v) => { dlg.close(); resolve(v); };
    $("#cfmOk").onclick = () => done(input ? $("#cfmIn").value : true);
    $("#cfmNo").onclick = () => done(false);
    dlg.oncancel = (e) => { e.preventDefault(); done(false); };
    (input ? $("#cfmIn") : $("#cfmNo")).focus();
  });
}
async function busy(btn, fn) {
  btn?.classList.add("busy");
  try { return await fn(); } catch (e) { fail(e); } finally { btn?.classList.remove("busy"); }
}
function closeDlg() { $("#dlg").close(); }
function openDlg(html, drawer = false) {
  const dlg = $("#dlg"); dlg.className = drawer ? "drawer" : "";
  $("#dlgBody").innerHTML = html;
  if (!dlg.open) dlg.showModal();
  $$("[data-close]", dlg).forEach((b) => (b.onclick = closeDlg));
  return dlg;
}
const skCards = (n = 4) => `<div class="grid g4">${Array.from({ length: n }, () => `<div class="card stat"><div class="sk t" style="width:50%"></div><div class="sk h"></div><div class="sk t" style="width:70%"></div></div>`).join("")}</div>`;
const skTable = (rows = 7) => `<div class="card tablecard"><div class="pad"><div class="sk t" style="width:30%;height:34px"></div></div>${Array.from({ length: rows }, () => `<div class="sk row"></div>`).join("")}</div>`;
const skForm = () => `<div class="grid g2">${[0, 1].map(() => `<div class="card pad"><div class="sk t" style="width:40%"></div><div class="sk t"></div><div class="sk t"></div><div class="sk h" style="width:100%"></div></div>`).join("")}</div>`;

// ---------- navigation ----------
// Ordered by how often each page is used: daily work first, rules next, the technical corner last. "My account"
// lives on the name at the bottom of the menu.
const NAV = [
  [null, [["overview", "nav.overview", "grid"], ["devices", "nav.devices", "phone"], ["live", "nav.live", "pin"], ["provision", "nav.provision", "plus"]]],
  ["nav.rules", [["apps", "nav.apps", "layers"]]],
  ["nav.system", [["releases", "nav.releases", "pkg"], ["settings", "nav.settings", "sliders"], ["audit", "nav.audit", "activity"]]],
];
function buildNav() {
  $("#nav").innerHTML = NAV.map(([g, items]) => (g ? `<div class="navgroup">${t(g)}</div>` : "") + items.map(([k, l, i]) => `<button data-tab="${k}">${ic(i)}<span>${t(l)}</span><span class="badge warn hidden" id="nb-${k}"></span></button>`).join("")).join("");
}
function showLogin() { clearInterval(refreshTimer); $("#app").classList.add("hidden"); $("#login").classList.remove("hidden"); cache.clear(); pageData = {}; }
const prefetchedAt = {};
function prefetch(tn) {
  if (!pages[tn]?.load || Date.now() - (prefetchedAt[tn] ?? 0) < 15000) return Promise.resolve();
  prefetchedAt[tn] = Date.now();
  return pages[tn].load().then((d) => { pageData[tn] = d; }).catch(() => {});
}
const ALIAS = { groups: "apps" }; // old address of the groups page
const routeFromHash = () => { let r = location.hash.replace(/^#\/?/, ""); r = ALIAS[r] ?? r; return pages[r] ? r : "overview"; };
// A dashboard left open keeps running the code it loaded, so a tab opened before an update misses it (and shows
// limits or labels that no longer apply). The published app.js is compared with the one this tab runs: once it has
// changed, the next page change reloads, and a person who stays on the page is offered a button.
let builtWith = null, stale = false, versionAt = 0;
async function checkVersion() {
  if (stale || Date.now() - versionAt < 60_000) return;
  versionAt = Date.now();
  try {
    const r = await fetch(new URL("app.js", document.baseURI), { method: "HEAD", cache: "no-store" });
    const v = r.ok ? r.headers.get("etag") || r.headers.get("last-modified") : null;
    if (!v) return;
    if (!builtWith) builtWith = v;
    else if (v !== builtWith) {
      stale = true;
      const el = document.createElement("div"); el.className = "toast";
      el.innerHTML = `${ic("refresh")}<span>${esc(t("app.stale"))}</span><button class="btn sm ghost">${esc(t("app.reload"))}</button>`;
      el.querySelector("button").onclick = () => location.reload();
      $("#toasts").appendChild(el);
    }
  } catch { /* offline: try again later */ }
}
checkVersion(); setInterval(checkVersion, 5 * 60_000);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") checkVersion(); });
window.addEventListener("hashchange", () => { if (stale) return location.reload(); checkVersion(); go(routeFromHash()); });
function setHead(p, data) {
  $("#pageTitle").textContent = t(p.title);
  $("#pageSub").textContent = typeof p.sub === "function" ? p.sub(data) : p.sub ? t(p.sub) : "";
  $("#pageActions").innerHTML = p.actions ? p.actions(data) : "";
}
function paint(tn, data) {
  const p = pages[tn];
  setHead(p, data);
  $("#view").innerHTML = p.render(data);
  p.bind?.(data);
  updateBadges(data, tn);
}
let followA = null, followB = null;
async function go(tn, { quiet = false, follow = !quiet } = {}) {
  const p = pages[tn]; if (!p) return;
  const changed = tab !== tn; tab = tn;
  $$("#nav button").forEach((b) => b.classList.toggle("active", b.dataset.tab === tn));
  $("#side").classList.remove("open"); $("#scrim").classList.remove("open");
  if (changed) { window.scrollTo(0, 0); if (pageData[tn]) paint(tn, pageData[tn]); else { setHead(p); $("#view").innerHTML = p.skeleton ? p.skeleton() : ""; } }
  clearInterval(refreshTimer);
  try {
    const data = p.load ? await p.load() : null;
    if (tab !== tn) return;
    pageData[tn] = data;
    if (!quiet || !isTyping()) paint(tn, data);
  } catch (e) { if (!quiet) fail(e); }
  // Live pages: opening one makes the server ping every phone, so look again once the answers are in (5 s) and once the
  // silent ones are marked (14 s), then every 20 s while the tab is visible.
  if (p.live) {
    const again = () => { if (tab === tn && document.visibilityState === "visible" && !$("#dlg").open) go(tn, { quiet: true, follow: false }); };
    if (follow) { clearTimeout(followA); clearTimeout(followB); followA = setTimeout(again, 5000); followB = setTimeout(again, 14000); }
    refreshTimer = setInterval(again, 20_000);
  }
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && pages[tab]?.live && !$("#dlg").open) go(tab, { quiet: true }); });
const isTyping = () => { const a = document.activeElement; return a && $("#view").contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && a.id !== "q"; };
const refresh = () => go(tab, { quiet: false });
function updateBadges(data, tn) {
  if (tn === "overview") { const n = (data?.[0]?.pendingApproval ?? 0) + (data?.[0]?.alerts?.length ?? 0); const b = $("#nb-devices"); if (b) { b.textContent = n; b.classList.toggle("hidden", !n); } }
}

// ---------- shared renderers ----------
const statePill = (d) => d.state === "online" ? `<span class="pill ok">${t("state.online")}</span>` : d.state === "stale" ? `<span class="pill warn">${t("state.stale")}</span>` : `<span class="pill bad">${t("state.offline")}</span>`;
const battery = (d) => { if (d.battery == null || d.battery < 0) return `<span class="muted">—</span>`; const c = d.battery <= 20 ? "low" : d.battery <= 50 ? "mid" : ""; return `<span class="meter ${c}"><i><b style="width:${d.battery}%"></b></i>${d.battery}%${d.charging ? ` <span title="Charging" style="color:var(--ok)">${ic("zap")}</span>` : ""}</span>`; };
const stat = ({ label, value, sub = "", icon, tone = "", go: g, filter }) => `<div class="card stat ${tone} ${g ? "link" : ""}" ${g ? `data-go="${g}" ${filter ? `data-filter="${filter}"` : ""} tabindex="0" role="button"` : ""}><div class="k"><span class="ico">${ic(icon)}</span>${label}</div><div class="v">${value}</div><div class="d">${sub}</div></div>`;
const check = (id, label, hint, on, extra = "") => `<label class="check"><input type="checkbox" id="${id}" ${on ? "checked" : ""} ${extra}><span>${label}${hint ? `<small>${hint}</small>` : ""}</span></label>`;
/** Cellular vs Wi-Fi split for one phone this month; red when over budget. */
function dataCell(d, budgetMb) {
  const u = d.dataMonth; if (!u || (!u.mobileBytes && !u.wifiBytes)) return `<span class="muted">—</span>`;
  const budget = (budgetMb || 0) * 1048576, over = budget && u.mobileBytes > budget;
  const total = u.mobileBytes + u.wifiBytes, pm = total ? (u.mobileBytes / total) * 100 : 0;
  return `<span class="datacell ${over ? "over" : ""}" title="${esc(t("d.data.mobile"))} ${fmtBytes(u.mobileBytes)} · ${esc(t("d.data.wifi"))} ${fmtBytes(u.wifiBytes)}"><b>${fmtBytes(u.mobileBytes)}</b><i><em class="m" style="width:${pm}%"></em><em class="w" style="width:${100 - pm}%"></em></i></span>`;
}
const alertKind = (k) => t(`alert.${k}`) === `alert.${k}` ? k.replace(/_/g, " ") : t(`alert.${k}`);
/** Alert texts are stored in English with the numbers inside; show them in the console language. */
function alertMsg(a) {
  const nums = (a.message.match(/\d+/g) ?? []).map(Number);
  switch (a.kind) {
    case "data_budget": return nums.length >= 2 ? t("alert.data_budget.msg", { used: fmtMb(nums[0]), budget: fmtMb(nums[1]) }) : a.message;
    case "battery": return nums.length ? t("alert.battery.msg", { n: nums[0] }) : a.message;
    case "offline": return nums.length ? t("alert.offline.msg", { n: nums[0] }) : a.message;
    case "sim_changed": { const op = /\(([^)]+)\)/.exec(a.message)?.[1]; return op && op !== "?" ? t("alert.sim_changed.msg", { op }) : ""; }
    case "unmanaged": return /Released/.test(a.message) ? t("alert.unmanaged.released") : t("alert.unmanaged.msg");
    default: return a.message;
  }
}
const alertWho = (a) => a.driverName || a.deviceName || "";
const ALERT_TONE = { data_budget: "warn", sim_changed: "bad", unmanaged: "bad", battery: "warn", offline: "bad", problem: "info" };
const ALERT_ICON = { data_budget: "signal", sim_changed: "shield", unmanaged: "alert", battery: "zap", offline: "phone", problem: "bell" };
const alertRow = (a, withDevice = true) => `<div class="todo" data-alert="${a.id}"><div class="ic ${ALERT_TONE[a.kind] ?? "info"}">${ic(ALERT_ICON[a.kind] ?? "bell")}</div><div class="tx"><b>${withDevice && alertWho(a) ? `${esc(alertWho(a))} · ` : ""}${esc(alertKind(a.kind))}</b><span>${alertMsg(a) ? `${esc(alertMsg(a))} · ` : ""}${ago(a.ts)}</span></div>${a.deviceId ? `<button class="btn ghost sm" data-open="${a.deviceId}">${t("common.view")}</button>` : ""}${canWrite() ? `<button class="btn quiet sm icon" data-dismiss="${a.id}" title="${esc(t("common.dismiss"))}" aria-label="${esc(t("common.dismiss"))}">${ic("x")}</button>` : ""}</div>`;
function bindAlertRows(root = document) {
  $$("[data-dismiss]", root).forEach((b) => b.onclick = (e) => { e.stopPropagation(); busy(b, async () => { await api("POST", `/api/alerts/${b.dataset.dismiss}/dismiss`); b.closest("[data-alert]")?.remove(); }); });
  $$("[data-open]", root).forEach((b) => b.onclick = (e) => { e.stopPropagation(); openDevice(+b.dataset.open); });
}

// =====================================================================
// pages
// =====================================================================
const pages = {};

// ---------- Overview ----------
// Setup checklist: what a new fleet still has to do. Fetched with the overview and kept for five minutes.
let setupInfo = null, setupAt = 0;
const setupHidden = () => { try { return localStorage.getItem("kiosk.setup.hide") === "1"; } catch { return false; } };
async function loadSetup() {
  if (setupHidden() || !canWrite()) return null;
  if (setupInfo && Date.now() - setupAt < 300_000) return setupInfo;
  try { const [st, ds] = await Promise.all([get("/api/settings"), get("/api/devices")]); setupInfo = { st, ds }; setupAt = Date.now(); } catch { /* the checklist is optional */ }
  return setupInfo;
}
function setupSteps(o, info) {
  if (!info) return [];
  const { st, ds } = info, named = ds.filter((d) => d.driverName).length;
  return [
    { done: o.total > 0, t: t("su.phone"), d: t("su.phone.d"), go: "provision" },
    { done: ds.length > 0 && named === ds.length, t: t("su.drivers"), d: t("su.drivers.d", { n: named, total: ds.length }), go: "devices", filter: "all" },
    { done: (st.allowedApps ?? []).length > 0, t: t("su.apps"), d: t("su.apps.d"), go: "apps" },
    { done: !!st.dispatchPhone, t: t("su.dispatch"), d: t("su.dispatch.d"), go: "settings", stab: "phones" },
    { done: !!me.twoFactor, t: t("su.2fa"), d: t("su.2fa.d"), go: "account" },
    { done: !!st.alertEmails, t: t("su.alerts"), d: t("su.alerts.d"), go: "settings", stab: "alerts" },
  ];
}
/** Lines of the activity log that are noise on a summary: sign-ins, setup beacons, downloads. */
const isNoise = (a) => /^setup:|apk-download|^login|^logout|recovery-code/.test(a.action);

// The page answers three questions in this order: is anything wrong, what does it cost, what happened.
pages.overview = {
  title: "ov.title", sub: "ov.sub", live: true,
  skeleton: () => `<div class="card pad"><div class="sk t" style="width:45%"></div><div class="sk t"></div></div><div class="section">${skCards(3)}</div>`,
  load: () => Promise.all([get("/api/overview"), get("/api/audit?limit=40"), loadSetup()]),
  render([o, audit, info]) {
    const total = o.total || 0, pct = (n) => (total ? Math.round((n / total) * 100) : 0);
    const items = [];
    if (o.pendingApproval) items.push({ tone: "warn", icon: "shield", t: t("ov.pending", { n: o.pendingApproval }), d: t("ov.pending.d"), go: "devices", filter: "pending", cta: t("common.review") });
    if (o.lost) items.push({ tone: "bad", icon: "pin", t: t("ov.lost", { n: o.lost }), d: t("ov.lost.d"), go: "devices", filter: "lost", cta: t("common.view") });
    if (o.offline) items.push({ tone: "bad", icon: "phone", t: t("ov.offline", { n: o.offline }), d: t("ov.offline.d"), go: "devices", filter: "offline", cta: t("common.view") });
    if (o.stale) items.push({ tone: "warn", icon: "nonet", t: t("ov.stale", { n: o.stale }), d: t("ov.stale.d"), go: "devices", filter: "offline", cta: t("common.view") });
    if (o.lowBattery) items.push({ tone: "warn", icon: "zap", t: t("ov.lowbat", { n: o.lowBattery }), d: t("ov.lowbat.d"), go: "devices", filter: "all", cta: t("common.view") });
    if (o.outdated) items.push({ tone: "info", icon: "pkg", t: t("ov.outdated", { n: o.outdated }), d: t("ov.outdated.d", { v: o.currentVersion ?? "—" }), go: "releases", cta: t("common.update") });
    const alerts = o.alerts ?? [];
    const issues = items.filter((a) => a.tone !== "info").length + alerts.length;
    const bad = items.some((a) => a.tone === "bad") || alerts.some((a) => ALERT_TONE[a.kind] === "bad");
    const tone = bad ? "bad" : issues ? "warn" : "ok";
    const headline = issues ? t("ov.hero.issues", { n: issues }) : t("ov.hero.ok", { n: total });
    const budget = o.data?.budgetMb || 0, fleetBudget = budget * total * 1048576, used = o.data?.mobileBytes ?? 0, usedPct = fleetBudget ? Math.round((used / fleetBudget) * 100) : 0;
    const steps = setupSteps(o, info), done = steps.filter((x) => x.done).length;
    const setup = steps.length && done < steps.length ? `<div class="card section setup">
        <div class="hd"><div><h3>${t("su.h")}</h3><p>${t("su.p", { done, n: steps.length })}</p></div><button class="btn quiet sm" id="setupHide">${t("su.hide")}</button></div>
        <div class="setupbar"><i style="width:${Math.round((done / steps.length) * 100)}%"></i></div>
        ${steps.map((x) => `<div class="todo ${x.done ? "done" : ""}"><div class="ic ${x.done ? "ok" : "neutral"}">${ic(x.done ? "check" : "chevron")}</div><div class="tx"><b>${x.t}</b><span>${x.d}</span></div>${x.done ? "" : `<button class="btn ghost sm" data-go="${x.go}" ${x.filter ? `data-filter="${x.filter}"` : ""} ${x.stab ? `data-stab="${x.stab}"` : ""}>${t("su.go")}</button>`}</div>`).join("")}
      </div>` : "";
    const feed = audit.filter((a) => !isNoise(a)).slice(0, 6);
    if (o.total === 0) return `<div class="card empty"><div class="ico">${ic("phone")}</div><h3>${t("ov.empty.h")}</h3><p>${t("ov.empty.p")}</p>${canWrite() ? `<button class="btn" data-go="provision">${ic("plus")} ${t("ov.empty.btn")}</button>` : ""}</div>${setup}`;
    return `
    <div class="card hero ${tone}">
      <div class="heromain">
        <div class="heroic">${ic(tone === "ok" ? "check" : "alert")}</div>
        <div class="grow"><h2>${headline}</h2><p>${o.push ? t("ov.push.on") : t("ov.push.off", { min: Math.round(o.intervalSec / 60) })}</p></div>
        <div class="row heroact"><button class="btn ghost" data-go="devices" data-filter="all">${ic("phone")} ${t("ov.hero.view")}</button>${canWrite() ? `<button class="btn" data-go="provision">${ic("plus")} ${t("ov.hero.add")}</button>` : ""}</div>
      </div>
      <div class="herobar">
        <div class="split" aria-hidden="true"><i class="on" style="width:${pct(o.online)}%"></i><i class="st" style="width:${pct(o.stale)}%"></i><i class="off" style="width:${pct(o.offline)}%"></i></div>
        <div class="legend"><span><i class="dot on"></i><b>${o.online}</b> ${t("ov.online.n")}</span><span><i class="dot st"></i><b>${o.stale}</b> ${t("ov.stale.n")}</span><span><i class="dot off"></i><b>${o.offline}</b> ${t("ov.offline.n")}</span>${alerts.length && canWrite() ? `<span class="grow"></span><button class="btn quiet sm" id="dismissAll">${t("common.dismissAll")}</button>` : ""}</div>
      </div>
      ${items.map((a) => `<div class="todo"><div class="ic ${a.tone}">${ic(a.icon)}</div><div class="tx"><b>${a.t}</b><span>${a.d}</span></div><button class="btn ghost sm" data-go="${a.go}" ${a.filter ? `data-filter="${a.filter}"` : ""}>${a.cta}</button></div>`).join("")}
      ${alerts.map((a) => alertRow(a)).join("")}
    </div>
    ${setup}
    <div class="tiles section">
      <div class="card stat link wide ${budget && usedPct > 100 ? "bad" : ""}" data-go="devices" data-filter="all" tabindex="0" role="button"><div class="k"><span class="ico">${ic("signal")}</span>${t("ov.data")}</div><div class="v">${fmtBytes(used)}</div>
        ${fleetBudget ? `<div class="budget"><i style="width:${Math.min(100, Math.max(1, usedPct))}%" class="${usedPct > 100 ? "over" : usedPct > 80 ? "warn" : ""}"></i></div><div class="d">${t("ov.data.fleet", { pct: usedPct, budget: fmtBytes(fleetBudget), per: fmtGbFromMb(budget) })}</div>` : `<div class="d">${t("ov.data.nobudget", { wifi: fmtBytes(o.data?.wifiBytes ?? 0) })}</div>`}</div>
      ${stat({ label: t("ov.live"), value: `${o.live}<small> / ${total}</small>`, sub: t("ov.live.sub"), icon: "zap", tone: o.live === total ? "ok" : "warn", go: "devices", filter: "all" })}
      ${stat({ label: t("ov.version"), value: esc(o.currentVersion ?? "—"), sub: o.outdated ? t("ov.version.old", { n: o.outdated }) : t("ov.version.ok"), icon: "pkg", tone: o.outdated ? "warn" : "ok", go: "releases" })}
    </div>
    <div class="grid g2 section">
      <div class="card">
        <div class="hd"><div><h3>${t("ov.top")}</h3><p>${t("ov.top.sub")}</p></div></div>
        ${o.data?.top?.length ? `<div class="toplist">${o.data.top.map((x) => { const max = o.data.top[0].mobileBytes || 1; return `<div class="topitem" data-open="${x.id}" tabindex="0" role="button"><span class="nm">${esc(x.driverName || x.name)}</span><i><b style="width:${Math.max(4, (x.mobileBytes / max) * 100)}%"></b></i><span class="val ${budget && x.mobileBytes > budget * 1048576 ? "over" : ""}">${fmtBytes(x.mobileBytes)}</span></div>`; }).join("")}</div>` : `<div class="pad muted sm">${t("ov.top.none")}</div>`}
      </div>
      <div class="card">
        <div class="hd"><div><h3>${t("ov.recent")}</h3><p>${t("ov.recent.sub")}</p></div><button class="btn quiet sm" data-go="audit">${t("ov.viewall")} ${ic("chevron")}</button></div>
        <div class="feed">${feed.map((a) => `<div class="it"><time title="${esc(when(a.ts))}">${ago(a.ts)}</time><span><b>${esc(a.actor.split("@")[0])}</b> ${esc(actionLabel(a.action).toLowerCase())} ${esc(a.detail)}</span></div>`).join("") || `<div class="it"><span class="muted">${t("ov.nothing")}</span></div>`}</div>
      </div>
    </div>`;
  },
  bind() {
    bindAlertRows();
    $$(".topitem").forEach((el) => el.onclick = () => openDevice(+el.dataset.open));
    $("#dismissAll")?.addEventListener("click", (e) => busy(e.currentTarget, async () => { if (await ask({ title: t("common.dismissAll") + "?" })) { await api("POST", "/api/alerts/dismiss-all"); refresh(); } }));
    $("#setupHide")?.addEventListener("click", () => { try { localStorage.setItem("kiosk.setup.hide", "1"); } catch { /* private mode */ } setupInfo = null; paint("overview", [pageData.overview[0], pageData.overview[1], null]); });
  },
};

// ---------- Devices ----------
const dev = { q: "", group: "", status: "all", selected: new Set() , map: (() => { try { return localStorage.getItem("kiosk.fleetmap") === "1"; } catch { return false; } })() };
let devAll = [], devGroups = [], devBudget = 0;
pages.devices = {
  title: "dev.title", live: true,
  sub: ([all] = [[]]) => t("dev.sub", { n: all?.length ?? 0 }),
  skeleton: () => skTable(8),
  load: () => Promise.all([get("/api/devices"), get("/api/groups"), get("/api/settings").catch(() => ({}))]),
  actions: () => `<button class="btn ghost" id="fleetMapBtn" aria-pressed="${dev.map ? "true" : "false"}" title="${esc(t("dev.map"))}">${ic("pin")}<span class="lbl">${t("dev.map")}</span></button><button class="btn ghost" id="csv" title="${esc(t("common.export"))}">${ic("download")}<span class="lbl">${t("common.export")}</span></button>${canWrite() ? `<button class="btn" data-go="provision" title="${esc(t("dev.add"))}">${ic("plus")}<span class="lbl">${t("dev.add")}</span></button>` : ""}`,
  render([all, groups, settings]) {
    devAll = all; devGroups = groups; devBudget = settings?.dataBudgetMb || 0;
    const c = { all: all.length, online: all.filter((d) => d.state === "online").length, offline: all.filter((d) => d.state !== "online").length, pending: all.filter((d) => !d.approved).length,
      unmanaged: all.filter((d) => !d.deviceOwner).length, lost: all.filter((d) => d.lostMode).length, alerts: all.filter(hasAlert).length };
    if ((dev.status === "pending" && !c.pending) || (dev.status === "unmanaged" && !c.unmanaged) || (dev.status === "lost" && !c.lost) || (dev.status === "alerts" && !c.alerts)) dev.status = "all";
    const seg = (k, l, n) => `<button data-st="${k}" class="${dev.status === k ? "on" : ""}">${l}<small>${n}</small></button>`;
    return `
    <div class="toolbar">
      <div class="search">${ic("search")}<input id="q" placeholder="${esc(t("dev.search"))}" value="${esc(dev.q)}" autocomplete="off"></div>
      <div class="seg">${seg("all", t("dev.seg.all"), c.all)}${seg("online", t("dev.seg.online"), c.online)}${seg("offline", t("dev.seg.offline"), c.offline)}${c.alerts ? seg("alerts", t("dev.seg.alerts"), c.alerts) : ""}${c.pending ? seg("pending", t("dev.seg.pending"), c.pending) : ""}${c.unmanaged ? seg("unmanaged", t("dev.seg.unmanaged"), c.unmanaged) : ""}${c.lost ? seg("lost", t("dev.seg.lost"), c.lost) : ""}</div>
      <select id="fg" aria-label="${esc(t("th.group"))}"><option value="">${t("dev.groups.all")}</option><option value="none" ${dev.group === "none" ? "selected" : ""}>${t("dev.groups.none")}</option>${groups.map((g) => `<option value="${g.id}" ${String(dev.group) === String(g.id) ? "selected" : ""}>${esc(g.name)}</option>`).join("")}</select>
    </div>
    ${dev.map ? `<div class="mapcard fleet" style="margin-bottom:14px"><div id="fleetMap"></div><div class="mapft"><span>${ic("pin")} ${t("dev.map.n", { n: all.filter((d) => d.location).length, total: all.length })}</span></div></div>` : ""}
    <div class="card tablecard devtable"><div class="tablewrap"><table>
      <thead><tr><th class="chk"><input type="checkbox" id="all" aria-label="Select all"></th><th>${t("th.phone")}</th><th>${t("th.status")}</th><th>${t("th.battery")}</th><th>${t("th.network")}</th><th>${t("th.data")}</th><th>${t("th.group")}</th><th>${t("th.seen")}</th><th></th></tr></thead>
      <tbody id="rows"></tbody></table></div></div>
    <div class="devcards" id="cards"></div>`;
  },
  bind() {
    drawRows(); $("#csv")?.addEventListener("click", exportCsv);
    $("#fleetMapBtn")?.addEventListener("click", () => { dev.map = !dev.map; try { localStorage.setItem("kiosk.fleetmap", dev.map ? "1" : ""); } catch { /* ignore */ } paint("devices", pageData.devices); });
    drawFleetMap(devAll);
  },
};
const hasAlert = (d) => d.lostMode || !!d.problem || !d.deviceOwner || d.released || (devBudget && d.dataMonth && d.dataMonth.mobileBytes > devBudget * 1048576);
function visibleDevices() {
  const q = dev.q.trim().toLowerCase();
  return devAll.filter((d) =>
    (!q || [d.name, d.driverName, d.vehicle, d.model, modelName(d.model), d.serial, d.imei, d.notes].some((x) => String(x ?? "").toLowerCase().includes(q))) &&
    (!dev.group || String(d.groupId ?? "none") === String(dev.group)) &&
    (dev.status === "all" || (dev.status === "online" && d.state === "online") || (dev.status === "offline" && d.state !== "online") || (dev.status === "pending" && !d.approved) ||
      (dev.status === "unmanaged" && !d.deviceOwner) || (dev.status === "lost" && d.lostMode) || (dev.status === "alerts" && hasAlert(d))));
}
const devTitle = (d) => d.driverName ? `${esc(d.driverName)}` : esc(d.name);
const devSubtitle = (d) => [d.driverName ? d.name : null, d.vehicle || null, modelName(d.model)].filter(Boolean).map(esc).join(" · ");
const flags = (d) => `${d.live ? `<span class="pill info plain" title="${esc(t("state.live.title"))}">${ic("zap")} ${t("state.live")}</span>` : ""}${!d.approved ? `<span class="pill warn">${t("state.pending")}</span>` : ""}${!d.deviceOwner ? `<span class="pill bad">${t("state.unmanaged")}</span>` : ""}${d.lostMode ? `<span class="pill bad">${ic("pin")} ${t("state.lost")}</span>` : ""}${d.problem ? `<span class="pill info">${t("state.problem")}</span>` : ""}${d.removing ? `<span class="pill warn">${t("state.removing")}</span>` : ""}${d.released ? `<span class="pill bad">${t("state.released")}</span>` : ""}`;
function drawRows() {
  const list = visibleDevices(), gname = (id) => devGroups.find((g) => g.id === id)?.name;
  const body = $("#rows"); if (!body) return;
  body.innerHTML = list.map((d) => `<tr class="clickable ${d.lostMode ? "lostrow" : ""}" data-id="${d.id}">
    <td class="chk"><input type="checkbox" class="sel" data-id="${d.id}" ${dev.selected.has(d.id) ? "checked" : ""} aria-label="Select ${esc(d.name)}"></td>
    <td><div class="dev"><div class="ph">${ic(d.driverName ? "user" : "phone")}</div><div><b>${devTitle(d)}</b><span>${devSubtitle(d)}</span></div></div></td>
    <td><div class="row" style="gap:6px">${statePill(d)}${flags(d)}</div></td>
    <td>${battery(d)}</td>
    <td>${netPill(d)}</td>
    <td>${dataCell(d, devBudget)}</td>
    <td>${gname(d.groupId) ? esc(gname(d.groupId)) : `<span class="muted">—</span>`}${d.hasOverride ? ` <span class="pill plain">${t("state.custom")}</span>` : ""}</td>
    <td class="nowrap muted">${ago(d.lastSeen)}</td><td style="text-align:right;color:var(--text-3)">${ic("chevron")}</td></tr>`).join("") ||
    `<tr><td colspan="9"><div class="empty"><div class="ico">${ic("phone")}</div><h3>${devAll.length ? t("dev.nomatch") : t("dev.none")}</h3><p>${devAll.length ? t("dev.nomatch.p") : t("dev.none.p")}</p>${devAll.length || !canWrite() ? "" : `<button class="btn" data-go="provision">${ic("plus")} ${t("dev.add")}</button>`}</div></td></tr>`;
  // phone-sized screens get cards instead of a wide table
  const cards = $("#cards"); if (cards) cards.innerHTML = list.map((d) => `<div class="card devcard clickable ${d.lostMode ? "lostrow" : ""}" data-id="${d.id}" tabindex="0" role="button">
    <div class="row between"><div class="dev"><div class="ph">${ic(d.driverName ? "user" : "phone")}</div><div><b>${devTitle(d)}</b><span>${devSubtitle(d)}</span></div></div>${statePill(d)}</div>
    <div class="row" style="gap:6px;margin-top:8px">${flags(d)}</div>
    <div class="devmeta">${battery(d)}${netPill(d)}${dataCell(d, devBudget)}<span class="muted">${ago(d.lastSeen)}</span></div></div>`).join("");
  const all = $("#all"); if (all) { all.checked = list.length > 0 && list.every((d) => dev.selected.has(d.id)); }
  renderBulk();
}
function renderBulk() {
  const n = dev.selected.size, b = $("#bulk");
  const pend = devAll.filter((d) => dev.selected.has(d.id) && !d.approved).length;
  b.classList.toggle("show", n > 0 && tab === "devices" && canWrite());
  b.innerHTML = `<b>${t("dev.selected", { n })}</b>${pend ? `<button class="btn" data-bulk="approve">${ic("check")} ${t("bulk.approve", { n: pend })}</button>` : ""}<button class="btn" data-bulk="refresh">${ic("refresh")} ${t("bulk.refresh")}</button><button class="btn" data-bulk="lock">${t("bulk.lock")}</button><button class="btn" data-bulk="reboot">${t("bulk.reboot")}</button><button class="btn quiet" data-bulk="clear">${t("bulk.clear")}</button>`;
}
function exportCsv() {
  const gname = (id) => devGroups.find((g) => g.id === id)?.name ?? "";
  const cols = ["name", "driverName", "driverPhone", "vehicle", "model", "serial", "imei", "simOperator", "state", "battery", "network", "dataMobileMB", "dataWifiMB", "group", "agentVersion", "lastSeen"];
  const rows = visibleDevices().map((d) => ({ ...d, model: modelName(d.model), dataMobileMB: Math.round((d.dataMonth?.mobileBytes ?? 0) / 1048576), dataWifiMB: Math.round((d.dataMonth?.wifiBytes ?? 0) / 1048576), group: gname(d.groupId), lastSeen: d.lastSeen ? new Date(d.lastSeen).toISOString() : "" }));
  const cell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = [cols.join(";"), ...rows.map((r) => cols.map((c) => cell(r[c])).join(";"))].join("\r\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" })); a.download = `confiance-phones-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); URL.revokeObjectURL(a.href);
}

// --- usage chart: 30 days of cellular (blue) and Wi-Fi (orange) per phone ---
const CHART = { mobile: "#2a78d6", wifi: "#eb6834" };
function usageChart(u) {
  const days = u.days ?? [];
  if (!days.length) return `<p class="hint">${t("d.data.none")}</p>`;
  const W = 600, H = 150, padL = 44, padB = 22, padT = 8, n = Math.max(days.length, 14);
  const max = Math.max(1, ...days.map((d) => d.mobileBytes + d.wifiBytes));
  const unit = max >= 1073741824 ? 1073741824 : 1048576, unitLabel = max >= 1073741824 ? t("bytes.gb") : t("bytes.mb");
  const step = niceStep(max / unit); const top = Math.ceil(max / unit / step) * step * unit;
  const bw = (W - padL - 8) / n, inner = Math.max(2, bw - 3), y = (v) => padT + (H - padT - padB) * (1 - v / top);
  const bars = days.map((d, i) => {
    const x = padL + i * bw + (bw - inner) / 2, yM = y(d.mobileBytes), yW = y(d.mobileBytes + d.wifiBytes);
    const gap = d.mobileBytes && d.wifiBytes ? 2 : 0;
    return `<g class="bar" data-i="${i}"><rect x="${x.toFixed(1)}" y="${yM.toFixed(1)}" width="${inner.toFixed(1)}" height="${Math.max(0, y(0) - yM).toFixed(1)}" fill="${CHART.mobile}" rx="2"/>
      <rect x="${x.toFixed(1)}" y="${yW.toFixed(1)}" width="${inner.toFixed(1)}" height="${Math.max(0, yM - yW - gap).toFixed(1)}" fill="${CHART.wifi}" rx="2"/>
      <rect class="hit" x="${(padL + i * bw).toFixed(1)}" y="0" width="${bw.toFixed(1)}" height="${H}" fill="transparent"><title>${esc(dayLabel(d.day, true))}: ${esc(t("d.data.mobile"))} ${fmtBytes(d.mobileBytes)} · ${esc(t("d.data.wifi"))} ${fmtBytes(d.wifiBytes)}</title></rect></g>`;
  }).join("");
  const ticks = []; for (let v = 0; v <= top / unit + 1e-9; v += step) ticks.push(v);
  const grid = ticks.map((v) => `<line x1="${padL}" x2="${W - 8}" y1="${y(v * unit).toFixed(1)}" y2="${y(v * unit).toFixed(1)}" class="grid"/><text x="${padL - 6}" y="${(y(v * unit) + 4).toFixed(1)}" class="tick" text-anchor="end">${nf(v, step < 1 ? 1 : 0)}</text>`).join("");
  const every = days.length > 20 ? 5 : days.length > 10 ? 3 : 1;
  const xl = days.map((d, i) => i % every === 0 || i === days.length - 1 ? `<text x="${(padL + i * bw + bw / 2).toFixed(1)}" y="${H - 6}" class="tick" text-anchor="middle">${esc(dayLabel(d.day))}</text>` : "").join("");
  return `<div class="chartwrap"><svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="${esc(t("d.data.h"))}">${grid}${bars}<line x1="${padL}" x2="${W - 8}" y1="${y(0)}" y2="${y(0)}" class="axis"/>${xl}</svg>
    <div class="legend chartlegend"><span><i style="background:${CHART.mobile}"></i>${t("d.data.mobile")}</span><span><i style="background:${CHART.wifi}"></i>${t("d.data.wifi")}</span><span class="muted">${esc(unitLabel)}</span></div></div>`;
}
const niceStep = (range) => { const raw = range / 4 || 1, p = 10 ** Math.floor(Math.log10(raw)), m = raw / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; };
const dayLabel = (day, long = false) => { const d = new Date(day + "T12:00:00"); return d.toLocaleDateString(LOCALE(), long ? { weekday: "short", day: "numeric", month: "short" } : { day: "numeric", month: "short" }); };
const usageTable = (u) => `<div class="card tablecard" style="margin-top:10px"><table><thead><tr><th>${t("d.data.day")}</th><th>${t("d.data.mobile")}</th><th>${t("d.data.wifi")}</th></tr></thead><tbody>${[...(u.days ?? [])].reverse().map((d) => `<tr><td>${esc(dayLabel(d.day, true))}</td><td>${fmtBytes(d.mobileBytes)}</td><td>${fmtBytes(d.wifiBytes)}</td></tr>`).join("")}</tbody></table></div>`;
const minutes = (m) => m >= 60 ? t("d.data.h.short", { h: Math.floor(m / 60), m: m % 60 }) : t("d.data.min", { n: m });

// --- device drawer ---
// ---------- phone map (Leaflet + OpenStreetMap tiles, both free; Leaflet is bundled under vendor/) ----------
let devMap = null, fleetMap = null;
let devTab = "main", devTabFor = 0; // pane shown in the phone drawer, kept while the same phone is re-opened
const OSM = () => L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, referrerPolicy: "strict-origin-when-cross-origin", attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' });
/** Every phone with a known position on one map: green live/online, amber stale, grey offline, red lost. */
function drawFleetMap(all) {
  const el = $("#fleetMap");
  // A background refresh redraws the page: keep the view the person had instead of jumping back to the whole fleet.
  let keep = null;
  if (fleetMap) { try { keep = { c: fleetMap.getCenter(), z: fleetMap.getZoom() }; } catch { /* map not ready */ } fleetMap.remove(); fleetMap = null; }
  if (!el || !window.L) return;
  const pts = all.filter((d) => d.location && Number.isFinite(Number(d.location.lat)));
  const map = L.map(el, { zoomControl: true, scrollWheelZoom: false }); OSM().addTo(map);
  const colour = (d) => d.lostMode ? "#b42318" : d.state === "online" ? "#067647" : d.state === "stale" ? "#b54708" : "#667085";
  for (const d of pts) {
    const m = L.circleMarker([Number(d.location.lat), Number(d.location.lon)], { radius: 9, color: "#fff", weight: 2, fillColor: colour(d), fillOpacity: 0.95 }).addTo(map);
    m.bindTooltip(`<b>${esc(d.driverName || d.name)}</b><br>${esc(t("state." + d.state))} · ${esc(ago(d.location.at))}`, { direction: "top", offset: [0, -8] });
    m.on("click", () => openDevice(d.id));
  }
  if (keep) map.setView(keep.c, keep.z, { animate: false });
  else if (pts.length) map.fitBounds(L.latLngBounds(pts.map((d) => [Number(d.location.lat), Number(d.location.lon)])).pad(0.2), { maxZoom: 15 });
  else map.setView([3.87, 11.52], 6);
  fleetMap = map; setTimeout(() => map.invalidateSize(), 50);
}
function mapCard(d, id) {
  const L_ = d.location, locating = locateWatch?.id === id;
  const btn = canWrite() ? `<button class="btn ${L_ ? "ghost" : ""} sm ${locating ? "busy" : ""}" data-cmd="locate">${L_ ? ic("refresh") + " " : ""}${locating ? t("d.map.locating") : L_ ? t("d.map.locate") : t("cmd.locate")}</button>` : "";
  if (!L_) return `<div class="mapcard empty" id="devMapEmpty" data-dev="${id}">${ic("pin")}<div class="t"><b>${t("d.map.none")}</b><span>${locating ? t("d.map.locating.p") : t("d.map.none.p")}</span></div>${btn}</div>`;
  const lat = Number(L_.lat), lon = Number(L_.lon);
  return `<div class="mapcard"><div id="devMap" data-dev="${id}" data-lat="${lat}" data-lon="${lon}" data-acc="${Number(L_.accuracy) || 0}"></div>
    <div class="mapft"><span>${ic("pin")} ${locating ? t("d.map.locating.p") : t("d.map.at", { ago: ago(L_.at) })}${L_.accuracy && !locating ? ` <span class="muted">· ±${Math.round(L_.accuracy)} m</span>` : ""}</span>
    ${btn}<a class="btn quiet sm" href="https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=16/${lat}/${lon}" target="_blank" rel="noopener">${t("d.map.open")}</a></div></div>`;
}
/** Redraws the map card of the open phone page in place (no full reload). */
function refreshMapCard(d, id) {
  const slot = $("#mapSlot"); if (!slot || !$("#dlg").open) return;
  slot.innerHTML = mapCard(d, id);
  $$("[data-cmd=locate]", slot).forEach((b) => b.onclick = () => busy(b, () => $("#dlg")._locate?.()));
  drawDeviceMap(d);
}
function drawDeviceMap(d) {
  const el = $("#devMap");
  if (devMap) { devMap.remove(); devMap = null; }
  if (!el || !window.L || !d.location) return;
  const lat = Number(el.dataset.lat), lon = Number(el.dataset.lon), acc = Number(el.dataset.acc) || 0;
  const map = L.map(el, { zoomControl: true, attributionControl: true, scrollWheelZoom: false });
  // OpenStreetMap's tile policy requires a Referer; the dashboard's own Referrer-Policy is "no-referrer", so the tile
  // images carry their own policy (origin only).
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, referrerPolicy: "strict-origin-when-cross-origin", attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' }).addTo(map);
  const label = esc(d.driverName || d.name);
  if (acc > 0) L.circle([lat, lon], { radius: acc, color: "#175cd3", weight: 1, fillColor: "#175cd3", fillOpacity: 0.12 }).addTo(map);
  L.marker([lat, lon], { icon: L.divIcon({ className: "locdot-wrap", html: `<span class="locdot"><i></i></span>`, iconSize: [22, 22], iconAnchor: [11, 11] }), title: label }).addTo(map)
    .bindTooltip(label, { direction: "top", offset: [0, -12] });
  if (acc > 60) map.fitBounds(L.latLng(lat, lon).toBounds(acc * 2.4), { maxZoom: 17 }); else map.setView([lat, lon], 16);
  devMap = map;
  setTimeout(() => map.invalidateSize(), 50);
}
// After "Locate", the phone answers at its next check-in (a few seconds when it is live): the map card shows
// "Locating…", a newer fix is polled for every 1.5 s for up to two minutes, and the card redraws in place when it lands.
let locateWatch = null;
function watchLocation(id, before, d) {
  if (locateWatch) clearInterval(locateWatch.iv);
  const t0 = Date.now();
  let polling = false;
  locateWatch = { id, iv: setInterval(async () => {
    const open = $("#mapSlot [data-dev]")?.dataset.dev === String(id) && $("#dlg").open;
    if (!open || Date.now() - t0 > 120_000) { clearInterval(locateWatch.iv); locateWatch = null; if (open) { toast(t("d.map.timeout"), "err"); refreshMapCard(d, id); } return; }
    if (polling) return; polling = true;
    const nd = await get(`/api/devices/${id}`).catch(() => null); polling = false;
    if (nd?.location && (nd.location.at ?? 0) > (before ?? 0)) { clearInterval(locateWatch.iv); locateWatch = null; toast(t("d.map.updated")); refreshMapCard(nd, id); }
  }, 1500) };
  refreshMapCard(d, id);
}

async function openDevice(id) {
  const row = devAll.find((d) => d.id === id);
  openDlg(`<div class="hd"><div class="grow"><h2>${esc(row?.driverName || row?.name || "")}</h2></div><button class="btn quiet icon" data-close aria-label="${esc(t("common.close"))}">${ic("x")}</button></div><div class="bd"><div class="sk t" style="width:40%"></div><div class="sk t"></div><div class="sk t"></div><div class="sk h" style="width:100%"></div></div>`, true);
  let d, apps, gs, usage, managed;
  try { [d, apps, gs, usage, managed] = await Promise.all([get(`/api/devices/${id}`), get("/api/apps"), get("/api/groups"), get(`/api/devices/${id}/usage?days=30`), get("/api/managed-apps")]); } catch (e) { closeDlg(); return fail(e); }
  const everyone = apps.filter((a) => a.allowed);
  const eff = d.effective.allowedApps.map((a) => a.pkg);
  const known = new Map(apps.filter((a) => !a.allowed).map((a) => [a.pkg, a.label])); d.effective.allowedApps.forEach((a) => { if (!everyone.some((x) => x.pkg === a.pkg)) known.set(a.pkg, a.label); });
  const kv = (k, v) => `<dt>${k}</dt><dd>${v}</dd>`;
  const budget = usage.budgetMb || 0, overPct = budget ? Math.round((usage.month.mobileBytes / (budget * 1048576)) * 100) : 0;
  const today = usage.days.find((x) => x.day === usage.today);
  const appUsage = today ? Object.entries(today.appUsage ?? {}).sort((a, b) => b[1] - a[1]) : [];
  if (devTabFor !== id) { devTab = "main"; devTabFor = id; }
  const outdated = pageData.overview?.[0]?.currentVersionCode && d.agentVersionCode && d.agentVersionCode < pageData.overview[0].currentVersionCode;
  const fact = (k, v, sub = "") => `<div class="fact"><span class="k">${k}</span><div class="v">${v}</div>${sub ? `<span class="s">${sub}</span>` : ""}</div>`;
  const dangerBtn = (attrs, icon, label) => `<button class="btn ghost danger-o" ${attrs}>${ic(icon)} ${label}</button>`;
  // Three panes, most used first: what the phone is doing and what you can do to it; who drives it and which apps it
  // may open; the technical record. Every pane stays in the page (hidden), so unsaved edits survive a tab switch.
  const dlg = openDlg(`
    <div class="hd"><div class="dev"><div class="ph">${ic(d.driverName ? "user" : "phone")}</div><div class="grow"><h2>${esc(d.driverName || d.name)}</h2><span class="muted sm">${[d.driverName ? d.name : null, d.vehicle, modelName(d.model)].filter(Boolean).map(esc).join(" · ")}</span></div></div><span class="grow"></span>${statePill(d)}<button class="btn quiet icon" data-close aria-label="${esc(t("common.close"))}">${ic("x")}</button></div>
    <div class="dtabs" role="tablist">${[["main", "d.tab.main"], ["config", "d.tab.config"], ["tech", "d.tab.tech"]].map(([k, l]) => `<button role="tab" data-pane-tab="${k}">${t(l)}</button>`).join("")}</div>
    <div class="bd">
      ${d.lostMode ? `<div class="banner bad" style="margin-bottom:16px">${ic("pin")}<div class="t"><b>${t("d.lost.h")}</b><span>${esc(t("d.lost.p", { msg: d.lostMessage || d.effective.lostMode?.message || "", phone: d.effective.lostMode?.phone || "—" }))}</span></div>${canWrite() ? `<button class="btn sm" data-cmd="found">${t("d.lost.found")}</button>` : ""}</div>` : ""}
      ${d.problem ? `<div class="banner info" style="margin-bottom:16px">${ic("bell")}<div class="t"><b>${t("d.problem.h")}</b><span>“${esc(d.problem)}” · ${ago(d.problemAt)}</span></div>${canWrite() ? `<button class="btn ghost sm" id="clearProblem">${t("d.problem.resolve")}</button>` : ""}</div>` : ""}
      ${!d.deviceOwner ? `<div class="banner bad" style="margin-bottom:16px">${ic("alert")}<div class="t"><b>${t("d.unmanaged.h")}</b><span>${t("d.unmanaged.p")}</span></div></div>` : ""}
      ${!d.approved ? `<div class="banner warn" style="margin-bottom:16px">${ic("shield")}<div class="t"><b>${t("d.pending.h")}</b><span>${t("d.pending.p")}</span></div></div>` : ""}

      <section data-pane="main">
        <div class="facts">
          ${fact(t("d.k.battery"), battery(d))}
          ${fact(t("d.k.network"), netPill(d), [d.signal != null && d.signal >= 0 ? `${Math.min(4, d.signal)}/4` : "", esc(d.simOperator || "")].filter(Boolean).join(" · "))}
          ${fact(t("d.k.seen"), ago(d.lastSeen), d.live ? `${ic("zap")} ${t("state.live")}` : t("d.k.live.no"))}
          ${fact(t("d.data.mobile.month"), `<span class="${budget && overPct > 100 ? "over" : ""}">${fmtBytes(usage.month.mobileBytes)}</span>`, budget ? t("d.data.budget", { b: fmtGbFromMb(budget), pct: overPct }) : "")}
        </div>

        ${canWrite() ? `<h3 class="sech">${t("d.controls")}</h3><p class="hint" style="margin:0">${d.live ? t("d.controls.live") : t("d.controls.poll")}</p>
        <div class="cmdgrid main">
          <button class="btn ghost" data-cmd="locate">${ic("pin")} ${t("cmd.locate")}</button><button class="btn ghost" data-cmd="ring">${ic("bell")} ${t("cmd.ring")}</button>
          <button class="btn ghost" data-cmd="lock">${ic("lock")} ${t("cmd.lock")}</button><button class="btn ghost" data-cmd="refresh">${ic("refresh")} ${t("cmd.refresh")}</button>
        </div>
        <div class="cmdgrid"><button class="btn quiet sm" data-cmd="reboot">${t("cmd.reboot")}</button><button class="btn quiet sm" data-cmd="${d.released ? "relock" : "release"}">${d.released ? t("cmd.relock") : t("cmd.release")}</button></div>` : ""}

        <h3 class="sech">${t("d.map.h")}</h3>
        <div id="mapSlot">${mapCard(d, id)}</div>

        <h3 class="sech">${t("d.data.h")} <span class="muted sm" style="font-weight:400">· ${t("d.data.month")}</span></h3>
        <div class="datasum">
          <div><span class="k"><i style="background:${CHART.mobile}"></i>${t("d.data.mobile")}</span><b class="${budget && overPct > 100 ? "over" : ""}">${fmtBytes(usage.month.mobileBytes)}</b>${budget ? `<div class="budget"><i style="width:${Math.min(100, overPct)}%" class="${overPct > 100 ? "over" : overPct > 80 ? "warn" : ""}"></i></div><span class="hint">${t("d.data.budget", { b: fmtGbFromMb(budget), pct: overPct })}</span>` : ""}</div>
          <div><span class="k"><i style="background:${CHART.wifi}"></i>${t("d.data.wifi")}</span><b>${fmtBytes(usage.month.wifiBytes)}</b></div>
          <div><span class="k">${t("d.data.today")}</span><b>${fmtBytes((today?.mobileBytes ?? 0) + (today?.wifiBytes ?? 0))}</b></div>
        </div>
        <div class="row between" style="margin-top:12px"><span></span><div class="seg sm"><button class="on" data-uview="chart">${t("d.data.chart")}</button><button data-uview="table">${t("d.data.table")}</button></div></div>
        <div id="uchart">${usageChart(usage)}</div><div id="utable" class="hidden">${usageTable(usage)}</div>
        ${appUsage.length ? `<h4 class="subh">${t("d.data.apps")}</h4><div class="apptime">${appUsage.slice(0, 8).map(([pkg, m]) => `<div><span>${esc(known.get(pkg) ?? pkg)}</span><i><b style="width:${Math.min(100, (m / Math.max(1, appUsage[0][1])) * 100)}%"></b></i><span class="nowrap">${minutes(m)}</span></div>`).join("")}</div>` : ""}

        ${canWrite() ? `<div class="dangerzone"><h3>${t("d.danger")}</h3><p class="hint" style="margin:2px 0 0">${t("d.danger.p")}</p>
          <div class="cmdgrid">
            ${d.lostMode ? `<button class="btn" data-cmd="found">${t("cmd.found")}</button>` : dangerBtn('id="lostBtn"', "pin", t("cmd.lost"))}
            ${dangerBtn('id="wipeBtn"', "trash", t("cmd.wipe"))}
            ${dangerBtn('id="del"', "trash", t("d.remove"))}
          </div></div>` : ""}
      </section>

      <section data-pane="config" hidden>
        <h3 class="sech first">${t("d.who")}</h3>
        <div class="grid g2" style="gap:0 14px">
          <div class="field"><label for="dDriver">${t("d.f.driver")}</label><input id="dDriver" value="${esc(d.driverName)}" ${ro()}></div>
          <div class="field"><label for="dDriverPhone">${t("d.f.driverPhone")}</label><input id="dDriverPhone" value="${esc(d.driverPhone)}" ${ro()}></div>
          <div class="field"><label for="dVehicle">${t("d.f.vehicle")}</label><input id="dVehicle" value="${esc(d.vehicle)}" placeholder="Toyota Prado · LT 452 AB" ${ro()}></div>
          <div class="field"><label for="dName">${t("d.f.name")}</label><input id="dName" value="${esc(d.name)}" ${ro()}></div>
        </div>
        <div class="field"><label for="dNotes">${t("d.f.notes")}</label><textarea id="dNotes" rows="2" ${ro()}>${esc(d.notes)}</textarea></div>

        <h3 class="sech">${t("d.f.apps")}</h3>
        <div class="field" style="margin-top:0"><label for="dGroup">${t("d.f.group")}</label><select id="dGroup" ${ro()}><option value="">${t("d.f.group.none")}</option>${gs.map((g) => `<option value="${g.id}" ${g.id === d.groupId ? "selected" : ""}>${esc(g.name)}</option>`).join("")}</select></div>
        ${everyone.length ? `<p class="hint">${t("a.also", { list: everyone.map((a) => esc(a.label)).join(", ") })}</p>` : ""}
        <div class="field">
          ${check("dOverride", t("d.f.override"), t("d.f.override.h"), !!d.allowedOverride, ro())}
          <div class="apps ${d.allowedOverride ? "" : "hidden"}" id="dApps">${[...known].map(([p, l]) => `<label><input type="checkbox" value="${esc(p)}" data-label="${esc(l)}" ${eff.includes(p) ? "checked" : ""} ${ro()}> ${esc(l)} <small>${esc(p)}${managed.some((m) => m.pkg === p) ? ` · ${ic("pkg")}` : ""}</small></label>`).join("") || `<label class="muted">${t("d.f.noapps")}</label>`}</div></div>
        <div class="field"><label for="dMsg">${t("d.f.msg")} <span class="muted">${t("common.optional")}</span></label><input id="dMsg" value="${esc(d.messageOverride ?? "")}" placeholder="${esc(t("d.f.msg.ph"))}" ${ro()}></div>
      </section>

      <section data-pane="tech" hidden>
        <dl class="kv">
          ${kv(t("d.k.app"), `${esc(d.agentVersion ?? "—")}${outdated ? ` <span class="pill warn plain">${t("d.outdated")}</span>` : ""}`)}
          ${kv(t("d.k.mgmt"), d.deviceOwner ? `<span class="pill ok">${t("d.managed")}</span>` : `<span class="pill bad">${t("d.notmanaged")}</span>`)}
          ${kv(t("d.k.live"), d.live ? `<span class="pill info plain">${ic("zap")} ${t("state.live")}</span>` : `<span class="muted">${t("d.k.live.no")}</span>`)}
          ${kv(t("d.f.name"), esc(d.name))}
          ${kv(t("d.k.model"), esc(modelName(d.model)) || "—")}
          ${kv(t("d.k.android"), `${esc(androidShort(d.osVersion)) || "—"}${d.securityPatch ? ` <span class="muted sm">· ${t("d.k.patch")} ${esc(d.securityPatch)}</span>` : ""}`)}
          ${kv(t("d.k.storage"), fmtGbFromMb(d.freeStorageMb))}${d.serial ? kv(t("d.k.serial"), esc(d.serial)) : ""}${d.imei ? kv(t("d.k.imei"), esc(d.imei)) : ""}
          ${d.phoneNumber ? kv(t("d.k.sim"), esc(d.phoneNumber)) : ""}
          ${kv(t("d.k.usage"), d.usageAccess ? `<span class="pill ok plain">${t("common.on")}</span>` : `<span class="muted">${t("d.k.usage.no")}</span>`)}
          ${d.autoBlocker ? kv(t("d.k.autoblocker"), /^off/.test(d.autoBlocker) ? `<span class="pill ok plain">${t("d.k.autoblocker.off")}</span>` : /^not found/.test(d.autoBlocker) ? `<span class="muted">${t("d.k.autoblocker.none")}</span>` : `<span class="pill warn plain">${t("d.k.autoblocker.on")}</span> <span class="muted sm">· ${esc(d.autoBlocker)}</span>`) : ""}
          ${kv(t("d.k.enrolled"), when(d.enrolledAt))}
        </dl>
        ${d.lastError ? `<h3 class="sech">${t("d.error")}</h3>${/VERIFICATION_FAILURE|Install not allowed/i.test(d.lastError) ? `<div class="banner warn" style="margin-bottom:10px">${ic("alert")}<div class="t"><b>${t("d.error.autoblocker")}</b><span>${t("d.error.autoblocker.p")}</span></div></div>` : ""}<pre class="box">${esc(d.lastError)}</pre>` : ""}
        ${d.lastCrash ? `<h3 class="sech">${t("d.crash")}</h3><pre class="box">${esc(d.lastCrash)}</pre>` : ""}
        <h3 class="sech">${t("d.cmds")}</h3>
        <div class="card tablecard"><table><tbody>${d.commands.map((c) => `<tr><td><b>${esc(t(`cmd.${c.type}`) === `cmd.${c.type}` ? c.type : t(`cmd.${c.type}`).replace(/…$/, ""))}</b></td><td>${c.status === "done" ? `<span class="pill ok">${t("cmd.done")}</span>` : c.status === "failed" ? `<span class="pill bad">${t("cmd.failed")}</span>` : `<span class="pill warn">${esc(c.status)}</span>`}${c.error ? ` <span class="muted sm">${esc(c.error)}</span>` : ""}</td><td class="muted sm nowrap">${ago(c.created_at)}</td></tr>`).join("") || `<tr><td class="muted">${t("d.cmds.none")}</td></tr>`}</tbody></table></div>
      </section>
    </div>
    ${canWrite() ? `<div class="ft" id="dFt"><button class="btn" id="save">${t("d.save")}</button>${d.approved ? "" : `<button class="btn" id="approveOne">${t("d.approve")}</button>`}</div>` : ""}`, true);
  const showPane = (k) => {
    devTab = k;
    $$("[data-pane]", dlg).forEach((x) => { x.hidden = x.dataset.pane !== k; });
    $$("[data-pane-tab]", dlg).forEach((x) => { const on = x.dataset.paneTab === k; x.classList.toggle("on", on); x.setAttribute("aria-selected", on); });
    $("#save", dlg)?.classList.toggle("hidden", k !== "config");
    $("#dFt", dlg)?.classList.toggle("hidden", k !== "config" && d.approved);
    $(".bd", dlg).scrollTop = 0;
    if (k === "main" && devMap) setTimeout(() => devMap?.invalidateSize(), 40);
  };
  $$("[data-pane-tab]", dlg).forEach((b) => b.onclick = () => showPane(b.dataset.paneTab));
  $("#dOverride", dlg)?.addEventListener("change", (e) => $("#dApps", dlg).classList.toggle("hidden", !e.target.checked));
  $$("[data-uview]", dlg).forEach((b) => b.onclick = () => { $$("[data-uview]", dlg).forEach((x) => x.classList.toggle("on", x === b)); $("#uchart").classList.toggle("hidden", b.dataset.uview !== "chart"); $("#utable").classList.toggle("hidden", b.dataset.uview !== "table"); });
  drawDeviceMap(d);
  showPane(devTab);
  const reopen = () => openDevice(id);
  const send = async (type, body = {}, msgOk = true) => {
    if (type === "locate") {
      // Stays on the page: the map card shows "Locating…" and redraws itself the moment the phone answers.
      if (locateWatch?.id === id) return;
      await api("POST", `/api/devices/${id}/commands`, { type });
      watchLocation(id, d.location?.at ?? 0, d);
      return;
    }
    await api("POST", `/api/devices/${id}/commands`, { type, ...body }); if (msgOk) toast(d.live ? t("cmd.sent.live") : t("cmd.sent.poll")); reopen(); refresh();
  };
  dlg._locate = () => send("locate");
  $$("[data-cmd]", dlg).forEach((b) => b.onclick = () => busy(b, async () => {
    const type = b.dataset.cmd;
    const desc = { reboot: "cmd.reboot.d", lock: "cmd.lock.d", release: "cmd.release.d", relock: "cmd.relock.d", ring: "cmd.ring.d" }[type];
    if (desc && !(await ask({ title: t("cmd.ask", { action: b.textContent.trim() }), body: t(desc), ok: b.textContent.trim() }))) return;
    await send(type);
  }));
  if (!canWrite()) return;
  $("#clearProblem")?.addEventListener("click", (e) => busy(e.currentTarget, async () => { await api("POST", `/api/devices/${id}/problem/clear`); reopen(); refresh(); }));
  $("#lostBtn")?.addEventListener("click", () => lostDialog(d, send));
  $("#wipeBtn")?.addEventListener("click", async () => {
    const typed = await ask({ title: t("wipe.title"), body: t("wipe.p"), ok: t("wipe.go"), danger: true, input: { label: t("d.f.name"), placeholder: d.name } });
    if (typed === false) return;
    if (String(typed).trim() !== d.name) return toast(t("wipe.mismatch"), "err");
    await send("wipe").catch(fail);
  });
  $("#approveOne")?.addEventListener("click", (e) => busy(e.currentTarget, async () => { await api("POST", `/api/devices/${id}/approve`); toast(t("d.approved")); reopen(); refresh(); }));
  $("#save").onclick = (e) => busy(e.currentTarget, async () => {
    const override = $("#dOverride").checked ? $$("#dApps input:checked").map((i) => ({ pkg: i.value, label: i.dataset.label })) : null;
    await api("PATCH", `/api/devices/${id}`, { name: $("#dName").value, driverName: $("#dDriver").value, driverPhone: $("#dDriverPhone").value, vehicle: $("#dVehicle").value, groupId: $("#dGroup").value ? +$("#dGroup").value : null, allowedOverride: override, messageOverride: $("#dMsg").value || null, notes: $("#dNotes").value });
    toast(t("common.saved")); reopen(); refresh();
  });
  $("#del").onclick = (e) => busy(e.currentTarget, async () => {
    if (!(await ask({ title: t("d.remove.ask"), body: t("d.remove.p"), ok: t("d.remove"), danger: true }))) return;
    const r = await api("DELETE", `/api/devices/${id}`);
    toast(r.removed ? t("d.removed") : t("d.remove.sent"));
    closeDlg(); refresh();
  });
  if (d.removing) $("#del").insertAdjacentHTML("afterend", ` <button class="btn ghost" id="delNow">${t("d.removeNow")}</button>`);
  $("#delNow")?.addEventListener("click", async () => { if (!(await ask({ title: t("d.delnow.ask"), body: t("d.delnow.p"), ok: t("d.removeNow"), danger: true }))) return; await api("DELETE", `/api/devices/${id}?force=1`).catch(fail); closeDlg(); refresh(); });
}
function lostDialog(d, send) {
  const dispatch = pageData.settings?.[0]?.dispatchPhone ?? "";
  const dlg = $("#cfm");
  $("#cfmBody").innerHTML = `<div class="hd"><h2>${t("lost.title")}</h2></div><div class="bd"><p style="margin:0 0 8px;color:var(--text-2)">${t("lost.p")}</p>
    <div class="field"><label for="lMsg">${t("lost.msg")}</label><textarea id="lMsg" rows="3">${esc(t("lost.msg.default"))}</textarea></div>
    <div class="field"><label for="lPhone">${t("lost.phone")}</label><input id="lPhone" value="${esc(dispatch)}" placeholder="+237 6 00 00 00 00"></div></div>
    <div class="ft"><button class="btn danger" id="lGo">${ic("pin")} ${t("lost.go")}</button><button class="btn ghost" id="lNo">${t("common.cancel")}</button></div>`;
  dlg.showModal();
  $("#lNo").onclick = () => dlg.close();
  $("#lGo").onclick = (e) => busy(e.currentTarget, async () => { await send("lost", { message: $("#lMsg").value, phone: $("#lPhone").value }); dlg.close(); });
}

// Apps the Galaxy phones ship with, so they can be allowed before any phone has reported its list.
const SYSTEM_APPS = [
  ["com.samsung.android.dialer", "Phone"], ["com.samsung.android.messaging", "Messages"], ["com.samsung.android.app.contacts", "Contacts"],
  ["com.sec.android.app.camera", "Camera"], ["com.sec.android.gallery3d", "Gallery"], ["com.android.chrome", "Chrome"],
  ["com.sec.android.app.sbrowser", "Samsung Internet"], ["com.google.android.apps.maps", "Google Maps"], ["com.waze", "Waze"],
  ["com.whatsapp", "WhatsApp"], ["com.google.android.gm", "Gmail"], ["com.google.android.youtube", "YouTube"],
  ["com.sec.android.app.clockpackage", "Clock"], ["com.sec.android.app.popupcalculator", "Calculator"], ["com.samsung.android.calendar", "Calendar"],
  ["com.sec.android.app.myfiles", "My Files"], ["com.google.android.googlequicksearchbox", "Google"], ["com.android.vending", "Play Store"],
  ["com.android.settings", "Settings"],
];
function appCatalogue(apps) {
  const m = new Map(apps.map((a) => [a.pkg, { ...a }]));
  for (const [pkg, label] of SYSTEM_APPS) { const cur = m.get(pkg); if (cur) cur.system = true; else m.set(pkg, { pkg, label, devices: 0, system: true, allowed: false }); }
  return [...m.values()].sort((a, b) => (b.allowed - a.allowed) || (b.devices > 0) - (a.devices > 0) || a.label.localeCompare(b.label));
}

// ---------- Allowed apps: what drivers may open (everyone, then per group) ----------
const ap = { seg: "all", more: false };
pages.apps = {
  title: "ap.title", sub: "ap.sub",
  actions: () => (ap.seg === "groups" && canWrite() ? `<button class="btn" id="newGroup" title="${esc(t("g.new"))}">${ic("plus")}<span class="lbl">${t("g.new")}</span></button>` : ""),
  skeleton: () => skTable(6),
  load: () => Promise.all([get("/api/apps"), get("/api/groups"), get("/api/managed-apps")]),
  render([apps, gs, managed]) {
    const seg = `<div class="toolbar"><div class="seg"><button data-apseg="all" class="${ap.seg === "all" ? "on" : ""}">${t("ap.seg.all")}</button><button data-apseg="groups" class="${ap.seg === "groups" ? "on" : ""}">${t("ap.seg.groups")}<small>${gs.length}</small></button></div></div>`;
    if (ap.seg === "groups") return seg + `<p class="lead">${t("ap.groups.p")}</p>` + (gs.length ? `<div class="grid g3">${gs.map((g) => `<div class="card pad"><div class="row between"><h3>${esc(g.name)}</h3><span class="pill plain">${t("common.phones", { n: g.devices })}</span></div>
      <p class="muted" style="margin:10px 0 14px;min-height:40px">${g.allowedApps.length ? g.allowedApps.map((a) => esc(a.label)).join(", ") : t("g.noapps")}</p>
      ${g.message ? `<p class="sm" style="margin:0 0 12px;color:var(--text-2)">“${esc(g.message)}”</p>` : ""}
      ${canWrite() ? `<button class="btn ghost sm" data-edit="${g.id}">${t("g.edit")}</button>` : ""}</div>`).join("")}</div>`
      : `<div class="card empty"><div class="ico">${ic("layers")}</div><h3>${t("g.empty.h")}</h3><p>${t("g.empty.p")}</p>${canWrite() ? `<button class="btn" id="newGroup2">${ic("plus")} ${t("g.create")}</button>` : ""}</div>`);
    const installed = new Set(managed.map((m) => m.pkg));
    const cat = appCatalogue(apps), on = cat.filter((a) => a.allowed), off = cat.filter((a) => !a.allowed);
    const row = (a, extra = "") => `<label class="approw ${extra}" data-q="${esc((a.label + " " + a.pkg).toLowerCase())}"><input type="checkbox" class="aAllow" value="${esc(a.pkg)}" data-label="${esc(a.label)}" ${a.allowed ? "checked" : ""} ${ro()}>
      <span class="nm"><b>${esc(a.label)}</b><small>${esc(a.pkg)}</small></span>${installed.has(a.pkg) ? `<span class="pill info plain">${t("a.managed")}</span>` : ""}${a.system ? `<span class="pill plain">${t("a.system")}</span>` : ""}
      <span class="where">${a.devices ? t("common.phones", { n: a.devices }) : t("a.notyet")}</span></label>`;
    return seg + `<div id="aRows">
      <div class="card"><div class="hd"><div><h3>${t("ap.on.h", { n: on.length })}</h3><p>${t("ap.on.p")}</p></div></div>
        ${on.map((a) => row(a)).join("") || `<div class="pad muted">${t("ap.on.none")}</div>`}</div>
      <div class="card section"><div class="hd"><div><h3>${t("ap.off.h", { n: off.length })}</h3><p>${t("ap.off.p")}</p></div><div class="search" style="max-width:240px">${ic("search")}<input id="aSearch" placeholder="${esc(t("a.search"))}" autocomplete="off"></div></div>
        <div id="aOff" class="${ap.more ? "" : "collapsed"}">${off.map((a, n) => row(a, n >= 8 ? "extra" : "")).join("")}</div>
        ${off.length > 8 ? `<div class="pad morebar"><button class="btn quiet sm" id="aMore">${ap.more ? t("ap.less") : t("ap.more", { n: off.length - 8 })}</button></div>` : ""}
      </div></div>
      ${canWrite() ? `<details class="card adv section"><summary>${t("ap.add.h")}</summary><div class="pad row" style="gap:8px;flex-wrap:wrap"><input id="aPkg" placeholder="com.company.app" style="flex:2;min-width:180px"><input id="aLabel" placeholder="${esc(t("m.label"))}" style="flex:1;min-width:140px"><button class="btn ghost" id="aAdd">${t("g.pkg.add")}</button><span class="hint" style="flex-basis:100%">${t("a.hint")}</span></div></details>` : ""}`;
  },
  bind([apps, gs]) {
    $$("[data-apseg]").forEach((b) => b.onclick = () => { ap.seg = b.dataset.apseg; paint("apps", pageData.apps); });
    const open = (g) => groupDialog(g, apps);
    $("#newGroup")?.addEventListener("click", () => open(null)); $("#newGroup2")?.addEventListener("click", () => open(null));
    $$("[data-edit]").forEach((b) => b.onclick = () => open(gs.find((g) => g.id === +b.dataset.edit)));
    const checked = () => $$("#aRows .aAllow:checked").map((i) => ({ pkg: i.value, label: i.dataset.label }));
    $$("#aRows .aAllow").forEach((i) => i.addEventListener("change", async (e) => {
      try { await api("PUT", "/api/settings", { allowedApps: checked() }); toast(e.target.checked ? t("ap.allowed", { app: e.target.dataset.label }) : t("ap.blocked", { app: e.target.dataset.label })); refresh(); }
      catch (err) { e.target.checked = !e.target.checked; fail(err); }
    }));
    $("#aSearch")?.addEventListener("input", (e) => { const q = e.target.value.trim().toLowerCase(); $("#aOff").classList.toggle("searching", !!q); $$("#aOff .approw").forEach((r) => r.classList.toggle("hidden", !!q && !r.dataset.q.includes(q))); });
    $("#aMore")?.addEventListener("click", () => { ap.more = !ap.more; paint("apps", pageData.apps); });
    $("#aAdd")?.addEventListener("click", (e) => busy(e.currentTarget, async () => {
      const p = $("#aPkg").value.trim(); if (!/^[A-Za-z0-9_.]+$/.test(p)) return toast(t("g.pkg.bad"), "err");
      const list = checked().filter((a) => a.pkg !== p); list.push({ pkg: p, label: $("#aLabel").value.trim() || p });
      await api("PUT", "/api/settings", { allowedApps: list }); toast(t("a.saved")); refresh();
    }));
  },
};
function groupDialog(g, apps) {
  const sel = (g?.allowedApps ?? []).map((a) => a.pkg);
  const everyone = apps.filter((a) => a.allowed);
  const known = new Map(apps.filter((a) => !a.allowed).map((a) => [a.pkg, a.label])); (g?.allowedApps ?? []).forEach((a) => { if (!everyone.some((x) => x.pkg === a.pkg)) known.set(a.pkg, a.label); });
  openDlg(`<div class="hd"><div class="grow"><h2>${g ? t("g.edit") : t("g.new")}</h2></div><button class="btn quiet icon" data-close aria-label="${esc(t("common.close"))}">${ic("x")}</button></div>
    <div class="bd">
      <div class="field"><label for="gName">${t("g.name")}</label><input id="gName" value="${esc(g?.name ?? "")}" placeholder="${esc(t("g.name.ph"))}"></div>
      <div class="field"><label>${t("g.apps")}</label><div class="apps" id="gApps">${[...known].map(([p, l]) => `<label><input type="checkbox" value="${esc(p)}" data-label="${esc(l)}" ${sel.includes(p) ? "checked" : ""}> ${esc(l)} <small>${esc(p)}</small></label>`).join("") || `<label class="muted">${t("g.noapps.yet")}</label>`}</div>
        <p class="hint">${t("g.apps.hint")}${everyone.length ? ` ${t("a.also", { list: everyone.map((a) => esc(a.label)).join(", ") })}` : ""}</p></div>
      <div class="field"><label for="gPkg">${t("g.pkg")}</label><div class="row"><input id="gPkg" placeholder="com.company.app" style="flex:1"><button class="btn ghost" id="gAdd">${t("g.pkg.add")}</button></div></div>
      <div class="field"><label for="gMsg">${t("g.msg")}</label><input id="gMsg" value="${esc(g?.message ?? "")}"></div>
    </div>
    <div class="ft"><button class="btn" id="gSave">${t("g.save")}</button><button class="btn ghost" data-close>${t("common.cancel")}</button>${g ? `<span class="grow"></span><button class="btn danger" id="gDel">${ic("trash")} ${t("common.delete")}</button>` : ""}</div>`);
  $("#gAdd").onclick = () => { const p = $("#gPkg").value.trim(); if (!/^[A-Za-z0-9_.]+$/.test(p)) return toast(t("g.pkg.bad"), "err"); $("#gApps").insertAdjacentHTML("beforeend", `<label><input type="checkbox" value="${esc(p)}" data-label="${esc(p)}" checked> ${esc(p)}</label>`); $("#gPkg").value = ""; };
  $("#gSave").onclick = (e) => busy(e.currentTarget, async () => {
    const body = { name: $("#gName").value, message: $("#gMsg").value, allowedApps: $$("#gApps input:checked").map((i) => ({ pkg: i.value, label: i.dataset.label })) };
    g ? await api("PATCH", `/api/groups/${g.id}`, body) : await api("POST", "/api/groups", body);
    closeDlg(); toast(t("g.saved")); refresh();
  });
  if (g) $("#gDel").onclick = async () => { if (!(await ask({ title: t("g.del.ask"), body: t("g.del.p"), ok: t("g.del"), danger: true }))) return; await api("DELETE", `/api/groups/${g.id}`).catch(fail); closeDlg(); refresh(); };
}

// ---------- Add phones ----------
let provMethod = "usb";
pages.provision = {
  title: "p.title", sub: "p.sub",
  skeleton: () => skForm(),
  load: () => Promise.all([get("/api/enroll-tokens"), get("/api/groups")]),
  render([tokens, gs]) {
    const valid = tokens.filter((tk) => tk.expiresAt > Date.now() && tk.uses < tk.maxUses), cur = valid[0];
    const step = (h, d) => `<li><div><b>${h}</b><div class="muted sm">${d}</div></div></li>`;
    const form = `<div class="field"><label for="tLabel">${t("p.label")}</label><input id="tLabel" value="Driver"><p class="hint" id="tHint">${t("p.label.h", { l: "Driver" })}</p></div>
        <div class="field"><label for="tGroup">${t("p.group")}</label><select id="tGroup"><option value="">${t("dev.groups.none")}</option>${gs.map((g) => `<option value="${g.id}">${esc(g.name)}</option>`).join("")}</select></div>
        <div class="row" style="margin-top:14px"><div class="field" style="margin:0;flex:1"><label for="tDays">${t("p.days")}</label><input id="tDays" type="number" value="365" min="1" max="365"></div><div class="field" style="margin:0;flex:1"><label for="tMax">${t("p.max")}</label><input id="tMax" type="number" value="200" min="1"></div></div>
        <button class="btn" id="tCreate" style="margin-top:18px">${ic("qr")} ${t("p.create")}</button>`;
    return `
    <div class="grid g2" style="align-items:start">
      <div class="card pad"><div class="row between" style="flex-wrap:wrap;gap:10px"><h3>${t("p.how")}</h3>
          <div class="seg sm"><button data-pm="usb" class="${provMethod === "usb" ? "on" : ""}">${t("p.m.usb")}</button><button data-pm="qr" class="${provMethod === "qr" ? "on" : ""}">${t("p.m.qr")}</button></div></div>
        <p class="hint" style="margin:6px 0 0">${provMethod === "usb" ? t("p.m.usb.p") : t("p.m.qr.p")}</p>
        ${provMethod === "usb" ? `<ol class="steps" style="margin-top:16px">
          ${step(t("p.u1"), t("p.u1.d"))}${step(t("p.u2"), t("p.u2.d"))}
          <li><div><b>${t("p.u3")}</b><div class="muted sm">${t("p.u3.d")}</div>
            <div class="row" style="margin-top:10px;flex-wrap:wrap;gap:8px"><a class="btn ghost sm" href="${BASE}setup/setup-phone.cmd" download>${ic("download")} setup-phone.cmd</a><a class="btn ghost sm" href="${BASE}setup/setup-phone.ps1" download>${ic("download")} setup-phone.ps1</a><a class="btn quiet sm" href="${BASE}setup/setup-phone.sh" download>${t("p.usb.mac")}</a></div></div></li>
          ${step(t("p.u4"), t("p.u4.d"))}${step(t("p.s4"), t("p.s4.d"))}
        </ol>` : `<ol class="steps" style="margin-top:16px">
          ${step(t("p.s1"), t("p.s1.d"))}${step(t("p.s2"), t("p.s2.d"))}${step(t("p.s3"), t("p.s3.d"))}${step(t("p.s4"), t("p.s4.d"))}
        </ol>`}
      </div>
      <div class="card pad">
        ${cur ? `<h3>${t("p.cur.h")}</h3><p class="hint" style="margin-top:4px">${t("p.cur.p", { n: cur.devices ?? 0, date: when(cur.expiresAt) })}</p>
          <div class="codebox"><code>${esc(cur.code)}</code><button class="btn ghost sm" data-copy="${esc(cur.code)}">${ic("copy")} ${t("p.copy")}</button><button class="btn ghost sm" data-qr="${esc(cur.token)}">${ic("qr")} ${t("p.showqr")}</button></div>
          ${canWrite() ? `<details class="adv inline"><summary>${t("p.new")}</summary><p class="hint" style="margin-top:4px">${t("p.new.p")}</p>${form}</details>` : ""}`
        : `<h3>${t("p.new")}</h3><p class="hint" style="margin-top:4px">${tokens.length ? t("p.cur.none") : t("p.new.p")}</p>${canWrite() ? form : ""}`}
      </div>
    </div>
    ${tokens.length > 1 || (tokens.length && !cur) ? `<h3 style="margin:28px 0 12px">${t("p.codes")}</h3>
    <div class="card tablecard"><div class="tablewrap"><table><thead><tr><th>${t("th.name")}</th><th>${t("th.code")}</th><th>${t("th.group")}</th><th>${t("th.used")}</th><th>${t("th.expires")}</th><th></th></tr></thead><tbody>
      ${tokens.map((tk) => `<tr><td><b>${esc(tk.label)}</b></td><td><code style="font-size:13.5px;letter-spacing:.05em">${esc(tk.code)}</code> <button class="btn quiet sm icon" data-copy="${esc(tk.code)}" title="${esc(t("p.copy"))}" aria-label="${esc(t("p.copy"))}">${ic("copy")}</button></td><td>${esc(tk.groupName ?? "—")}</td><td><b>${tk.devices ?? 0}</b> <span class="muted sm">· ${t("p.setups", { n: tk.uses })}</span></td><td class="muted">${when(tk.expiresAt)}${tk.expiresAt < Date.now() ? ` <span class="pill bad plain">${t("p.expired")}</span>` : ""}</td>
        <td style="text-align:right" class="nowrap"><button class="btn ghost sm" data-qr="${esc(tk.token)}">${ic("qr")} ${t("p.showqr")}</button>${canWrite() ? ` <button class="btn quiet sm icon" data-rm="${esc(tk.token)}" title="${esc(t("p.del"))}" aria-label="${esc(t("p.del"))}">${ic("trash")}</button>` : ""}</td></tr>`).join("")}
    </tbody></table></div></div>` : ""}`;
  },
  bind() {
    const showQr = async (token, btn) => {
      await busy(btn, async () => {
        const r = await get(`/api/provisioning/${encodeURIComponent(token)}`);
        openDlg(`<div class="hd"><div class="grow"><h2>${t("p.qr.h")}</h2></div><button class="btn quiet icon" data-close aria-label="${esc(t("common.close"))}">${ic("x")}</button></div><div class="bd qr"><img src="${r.qr}" alt="Setup QR code"><p class="hint" style="margin-top:14px">${t("p.qr.p")}</p></div>
          <div class="ft" style="justify-content:center"><button class="btn" id="qPrint">${t("common.print")}</button><button class="btn ghost" data-close>${t("common.close")}</button></div>`);
        $("#qPrint").onclick = () => window.print();
      });
    };
    $$("[data-pm]").forEach((b) => b.onclick = () => { provMethod = b.dataset.pm; paint("provision", pageData.provision); });
    $("#tLabel")?.addEventListener("input", (e) => { $("#tHint").textContent = t("p.label.h", { l: e.target.value || "Driver" }); });
    $("#tCreate")?.addEventListener("click", (e) => busy(e.currentTarget, async () => {
      const r = await api("POST", "/api/enroll-tokens", { label: $("#tLabel").value, groupId: $("#tGroup").value ? +$("#tGroup").value : null, days: +$("#tDays").value, maxUses: +$("#tMax").value });
      pageData.provision = await pages.provision.load(); paint("provision", pageData.provision); showQr(r.token);
    }));
    $$("[data-copy]").forEach((b) => b.onclick = async () => { try { await navigator.clipboard.writeText(b.dataset.copy); toast(t("common.copied")); } catch { toast(b.dataset.copy); } });
    $$("[data-qr]").forEach((b) => b.onclick = () => showQr(b.dataset.qr, b));
    $$("[data-rm]").forEach((b) => b.onclick = async () => { if (await ask({ title: t("p.del.ask"), body: t("p.del.p"), ok: t("common.delete"), danger: true })) { await api("DELETE", `/api/enroll-tokens/${encodeURIComponent(b.dataset.rm)}`).catch(fail); refresh(); } });
  },
};

// ---------- Live map: where every phone is, one position a second while the page is open ----------
// The page draws itself once, then moves the markers in place: redrawing it would reset the map under the person's
// hand. Two questions are asked: every few seconds "who is in the fleet and how are they" (this is also what keeps
// the phones sending, so it stops when the page is left or the tab is hidden, and the phones go back to their normal
// rhythm within a minute), and every second "where is everybody" on the direct feed. A GPS gives one position a
// second at best, so each marker glides to its new position during that second instead of jumping.
const lv = { map: null, timer: null, feedTimer: null, marks: new Map(), rings: new Map(), trails: new Map(), follow: null, data: null, busy: false, feedBusy: false, lost: false, sig: "" };
const LIVE_FRESH_S = 20, LIVE_EVERY_MS = 8000, LIVE_FEED_MS = 1000;
const lvPos = (d) => (d.location && Number.isFinite(Number(d.location.lat)) && Number.isFinite(Number(d.location.lon)) ? [Number(d.location.lat), Number(d.location.lon)] : null);
const lvAge = (d, now) => (d.location?.at ? Math.max(0, (now - Math.max(d.location.at, d.posSeen ?? 0)) / 1000) : Infinity);
const lvKind = (d, now) => !lvPos(d) ? "none" : d.lostMode ? "lost" : lvAge(d, now) < LIVE_FRESH_S ? "live" : lvAge(d, now) < 900 ? "recent" : "old";
const lvName = (d) => d.driverName || d.name;
function liveStop() {
  clearInterval(lv.timer); lv.timer = null; clearInterval(lv.feedTimer); lv.feedTimer = null; lv.feedBusy = false; lv.sig = "";
  if (lv.map) { try { lv.map.remove(); } catch { /* already gone */ } lv.map = null; }
  lv.marks.clear(); lv.rings.clear(); lv.trails.clear(); lv.follow = null; lv.busy = false;
}
function liveStart(d) {
  liveStop();
  const el = $("#liveMap"); if (!el || !window.L) return;
  lv.map = L.map(el, { zoomControl: true }); OSM().addTo(lv.map);
  lv.map.on("dragstart", () => { if (lv.follow != null) { lv.follow = null; liveList(true); } });
  // Zooming re-places every marker at once: that must not be animated like a movement.
  lv.map.on("zoomstart", () => el.classList.add("lvzoom")); lv.map.on("zoomend", () => setTimeout(() => el.classList.remove("lvzoom"), 80));
  const pts = d.devices.map(lvPos).filter(Boolean);
  if (pts.length) lv.map.fitBounds(L.latLngBounds(pts).pad(0.25), { maxZoom: 15, animate: false }); else lv.map.setView([5.6, 12.3], 6);
  setTimeout(() => lv.map?.invalidateSize(), 60);
  liveDraw(d);
  lv.timer = setInterval(liveTick, d.feed ? LIVE_EVERY_MS : 5000);
  lv.feedTimer = setInterval(liveFeed, LIVE_FEED_MS);
}
/** Once a second: the newest position of every phone, straight from the database's REST address. */
async function liveFeed() {
  if (tab !== "live" || !$("#liveMap")) return liveStop();
  const f = lv.data?.feed;
  if (!f || document.visibilityState !== "visible" || lv.feedBusy) return;
  lv.feedBusy = true;
  try {
    const r = await fetch(f.url, { method: "POST", headers: { apikey: f.key, "content-type": "application/json" }, body: JSON.stringify({ key: f.token }), signal: AbortSignal.timeout(4000) });
    if (r.status === 403) { lv.data.feed = null; liveTick(); return; } // the map was closed meanwhile: ask for a new key
    if (!r.ok) return;
    const j = await r.json(); if (tab !== "live" || !lv.map || !lv.data) return;
    for (const p of j.positions ?? []) {
      const dev = lv.data.devices.find((x) => x.id === p.id);
      if (!dev || !p.loc) continue;
      if ((p.loc.at ?? 0) >= (dev.location?.at ?? 0)) dev.location = p.loc;
      dev.posSeen = Math.max(dev.posSeen ?? 0, p.seen ?? 0);
    }
    lv.data.now = j.now ?? Date.now(); lv.lost = false;
    liveDraw(lv.data);
  } catch { /* a missed second is not worth a message: the next one follows */ }
  finally { lv.feedBusy = false; }
}
async function liveTick() {
  if (tab !== "live" || !$("#liveMap")) return liveStop();
  if (document.visibilityState !== "visible" || lv.busy) return;
  lv.busy = true;
  try {
    const d = await api("GET", "/api/live"); lv.lost = false;
    if (tab !== "live" || !lv.map) return;
    // keep a position the one-second feed delivered after this answer was prepared
    for (const dev of d.devices) { const was = lv.data?.devices.find((x) => x.id === dev.id), cur = was?.location; if (cur && (cur.at ?? 0) > (dev.location?.at ?? 0)) dev.location = cur; if (was?.posSeen) dev.posSeen = was.posSeen; }
    liveDraw(d);
  }
  catch { lv.lost = true; liveChip(); }
  finally { lv.busy = false; }
}
function liveDraw(d) {
  lv.data = d; pageData.live = d;
  const seen = new Set();
  for (const dev of d.devices) {
    const p = lvPos(dev); if (!p) continue;
    seen.add(dev.id);
    const kind = lvKind(dev, d.now), html = `<span class="lvpin ${kind}"><i></i><b>${esc(lvName(dev))}</b></span>`;
    let m = lv.marks.get(dev.id);
    if (!m) {
      m = L.marker(p, { icon: L.divIcon({ className: "lvmark", html, iconSize: [0, 0] }), keyboard: false }).addTo(lv.map);
      m.on("click", () => liveSelect(dev.id)); m._html = html; lv.marks.set(dev.id, m);
    } else { m.setLatLng(p); if (m._html !== html) { m.setIcon(L.divIcon({ className: "lvmark", html, iconSize: [0, 0] })); m._html = html; } }
    m.setZIndexOffset(kind === "live" ? 500 : 0);
    // how precise the position is, shown only while it is live
    const acc = Number(dev.location.accuracy) || 0; let ring = lv.rings.get(dev.id);
    if (kind === "live" && acc > 15) { if (ring) { ring.setLatLng(p); ring.setRadius(acc); } else lv.rings.set(dev.id, L.circle(p, { radius: acc, color: "#175cd3", weight: 1, fillColor: "#175cd3", fillOpacity: 0.1, interactive: false }).addTo(lv.map)); }
    else if (ring) { ring.remove(); lv.rings.delete(dev.id); }
    // the path travelled since this page was opened
    if (kind === "live") {
      let tr = lv.trails.get(dev.id);
      if (!tr) { tr = L.polyline([p], { color: "#175cd3", weight: 3, opacity: 0.55, interactive: false }).addTo(lv.map); lv.trails.set(dev.id, tr); }
      else { const pts = tr.getLatLngs(), last = pts[pts.length - 1]; if (lv.map.distance(last, p) > 8) { tr.addLatLng(p); if (pts.length > 600) tr.setLatLngs(tr.getLatLngs().slice(-500)); } }
    }
  }
  for (const [id, m] of lv.marks) if (!seen.has(id)) { m.remove(); lv.marks.delete(id); lv.rings.get(id)?.remove(); lv.rings.delete(id); lv.trails.get(id)?.remove(); lv.trails.delete(id); }
  if (lv.follow != null) { const f = d.devices.find((x) => x.id === lv.follow), p = f && lvPos(f); if (p) lv.map.panTo(p, { animate: true, duration: 1, easeLinearity: 1 }); else lv.follow = null; }
  liveList(); liveChip();
}
function liveChip() {
  const chip = $("#lvChip"); if (!chip || !lv.data) return;
  const n = lv.data.devices.filter((x) => lvKind(x, lv.data.now) === "live").length;
  chip.className = `livechip ${lv.lost ? "bad" : n ? "on" : ""}`;
  $("#lvChipT").textContent = lv.lost ? t("lv.chip.lost") : !lv.data.reportLocation ? t("lv.chip.off") : n ? t("lv.chip.live", { n }) : t("lv.chip.none");
}
function liveSelect(id) {
  const d = lv.data?.devices.find((x) => x.id === id), p = d && lvPos(d); if (!p || !lv.map) return;
  lv.follow = id; lv.map.flyTo(p, Math.max(lv.map.getZoom(), 16), { duration: 0.6 }); liveList(true);
}
/** The list is rebuilt only when its shape changes; in between, only the status lines are rewritten (once a second). */
function liveList(force = false) {
  const box = $("#lvList"), d = lv.data; if (!box || !d) return;
  const order = { live: 0, lost: 1, recent: 2, old: 3, none: 4 };
  const rows = d.devices.map((x) => ({ x, k: lvKind(x, d.now) })).sort((a, b) => order[a.k] - order[b.k] || lvName(a.x).localeCompare(lvName(b.x)));
  const sig = JSON.stringify([rows.map((r) => [r.x.id, r.k, r.x.state, r.x.approved, lvName(r.x), r.x.vehicle]), lv.follow, d.reportLocation, me?.role]);
  const line = ({ x, k }) => {
    if (k === "live") { const v = Number(x.location.speed); return `<b class="lvlive">${t("lv.st.live")}</b>${Number.isFinite(v) ? ` · ${v * 3.6 >= 3 ? t("lv.st.moving", { n: Math.round(v * 3.6) }) : t("lv.st.stopped")}` : ""}`; }
    if (k !== "none") return (k === "lost" ? `<b style="color:var(--bad)">${t("state.lost")}</b> · ` : "") + t("lv.st.last", { ago: ago(x.location.at) });
    return !x.approved ? t("lv.st.pending") : x.state === "offline" ? t("lv.st.offline") : !d.reportLocation ? t("lv.st.off") : t("lv.st.wait");
  };
  const text = (r) => line(r) + (r.k !== "none" && r.x.state === "offline" ? ` · ${t("state.offline").toLowerCase()}` : "");
  if (!force && sig === lv.sig) { for (const r of rows) { const el = box.querySelector(`[data-lvline="${r.x.id}"]`); const h = text(r); if (el && el.innerHTML !== h) el.innerHTML = h; } return; }
  lv.sig = sig;
  const stale = rows.filter(({ x }) => x.state !== "offline" && !x.canLive).length;
  box.innerHTML = `<div class="lvhead">${t("lv.head", { live: rows.filter((r) => r.k === "live").length, located: rows.filter((r) => r.k !== "none").length, total: rows.length })}</div>` +
    (rows.map((r) => `<div class="lvrow ${r.k} ${lv.follow === r.x.id ? "sel" : ""}" data-lv="${r.x.id}" role="button" tabindex="0">
      <span class="lvdot ${r.k}"></span>
      <span class="nm"><b>${esc(lvName(r.x))}</b><small data-lvline="${r.x.id}">${text(r)}</small>${r.x.driverName || r.x.vehicle ? `<small class="muted">${esc([r.x.driverName ? r.x.name : "", r.x.vehicle].filter(Boolean).join(" · "))}</small>` : ""}</span>
      ${lv.follow === r.x.id ? `<span class="pill info plain">${t("lv.follow")}</span>` : ""}
      <button class="btn quiet sm icon" data-lvopen="${r.x.id}" title="${esc(t("lv.details"))}" aria-label="${esc(t("lv.details"))}">${ic("chevron")}</button></div>`).join("") || `<div class="pad muted">${t("lv.none")}</div>`) +
    (stale && d.reportLocation ? `<p class="hint lvnote">${ic("info")} ${t("lv.oldapp", { n: stale })}</p>` : "");
  $$("[data-lv]", box).forEach((r) => { const pick = () => liveSelect(+r.dataset.lv); r.onclick = pick; r.onkeydown = (e) => { if (e.key === "Enter") pick(); }; });
  $$("[data-lvopen]", box).forEach((b) => b.onclick = (e) => { e.stopPropagation(); openDevice(+b.dataset.lvopen); });
}
pages.live = {
  title: "lv.title", sub: "lv.sub",
  actions: () => `<span class="livechip" id="lvChip"><i></i><span id="lvChipT">${t("lv.connecting")}</span></span><button class="btn ghost" id="lvFit" title="${esc(t("lv.fit"))}">${ic("pin")}<span class="lbl">${t("lv.fit")}</span></button>`,
  skeleton: () => skTable(3),
  load: () => api("GET", "/api/live"),
  render(d) {
    const off = d.reportLocation ? "" : `<div class="banner warn" style="margin-bottom:14px">${ic("info")}<div class="t"><b>${t("lv.off.h")}</b><span>${t(canWrite() ? "lv.off.p" : "lv.off.viewer")}</span></div>${canWrite() ? `<button class="btn" id="lvOn">${t("lv.off.go")}</button>` : ""}</div>`;
    return `${off}<div class="livewrap ${d.reportLocation ? "" : "withbanner"}"><div class="card livelist" id="lvList"></div><div class="card livemap"><div id="liveMap"></div></div></div>`;
  },
  bind(d) {
    liveStart(d);
    $("#lvFit")?.addEventListener("click", () => { const pts = (lv.data?.devices ?? []).map(lvPos).filter(Boolean); lv.follow = null; if (pts.length && lv.map) lv.map.flyToBounds(L.latLngBounds(pts).pad(0.25), { maxZoom: 15, duration: 0.6 }); liveList(true); });
    $("#lvOn")?.addEventListener("click", async () => {
      if (!(await ask({ title: t("lv.off.ask"), body: t("lv.off.ask.p"), ok: t("lv.off.go") }))) return;
      try { await api("PUT", "/api/settings", { reportLocation: true }); toast(t("lv.on.done")); refresh(); } catch (e) { fail(e); }
    });
  },
};

// ---------- reading and sending an APK ----------
const ONE_PIECE = 45 * 1048576; // the storage refuses files over 50 MB: bigger ones are sent in pieces of PIECE bytes
const PIECE = 40 * 1048576, MAX_APK = 600 * 1048576;
const mb = (n) => (n / 1048576).toFixed(n >= 100 * 1048576 ? 0 : 1);
/** SHA-256 of a file, as hex (phones verify it before installing). */
async function fileSha256(file) {
  const d = new Uint8Array(await crypto.subtle.digest("SHA-256", await file.arrayBuffer()));
  return Array.from(d, (x) => x.toString(16).padStart(2, "0")).join("");
}
/** Sends a file (in pieces when it is big) and returns what POST /api/managed-apps needs to find it again. */
async function sendApk(file, show) {
  const step = (sent) => show(sent / file.size, t("m.step.send", { pct: Math.floor(sent / file.size * 100), sent: mb(sent), total: mb(file.size) }));
  if (file.size <= ONE_PIECE) {
    const up = await api("POST", "/api/uploads", {});
    await putFile(up.url, file, (r, sent) => step(sent));
    return { key: up.key };
  }
  show(0, t("m.step.hash"));
  const sha256 = await fileSha256(file), keys = [];
  for (let off = 0; off < file.size; off += PIECE) {
    const piece = file.slice(off, Math.min(off + PIECE, file.size));
    // An upload address is asked for each piece, just before it is used, and a piece that fails is sent again.
    for (let attempt = 1; ; attempt++) {
      try {
        const up = await api("POST", "/api/uploads", {});
        await putFile(up.url, piece, (r, sent) => step(off + sent));
        keys.push(up.key); break;
      } catch (e) { if (attempt >= 4) throw e; show(off / file.size, t("m.step.retry")); await new Promise((r) => setTimeout(r, 2500 * attempt)); }
    }
  }
  return { keys, sha256, size: file.size };
}
/** What a zip holds, from its table of contents at the end of the file (nothing is unpacked). Null when not a zip. */
async function zipEntries(file) {
  const u8 = async (a, b) => new Uint8Array(await file.slice(a, b).arrayBuffer());
  const tail = await u8(Math.max(0, file.size - 66000), file.size), tv = new DataView(tail.buffer);
  let e = -1; for (let n = tail.length - 22; n >= 0; n--) if (tv.getUint32(n, true) === 0x06054b50) { e = n; break; }
  if (e < 0) return null;
  const cdSize = tv.getUint32(e + 12, true), cdOff = tv.getUint32(e + 16, true);
  const cd = await u8(cdOff, cdOff + cdSize), cv = new DataView(cd.buffer), out = new Map();
  let q = 0;
  while (q + 46 <= cd.length && cv.getUint32(q, true) === 0x02014b50) {
    const nameLen = cv.getUint16(q + 28, true), extra = cv.getUint16(q + 30, true), comment = cv.getUint16(q + 32, true);
    out.set(new TextDecoder().decode(cd.subarray(q + 46, q + 46 + nameLen)), { method: cv.getUint16(q + 10, true), csize: cv.getUint32(q + 20, true), usize: cv.getUint32(q + 24, true), off: cv.getUint32(q + 42, true) });
    q += 46 + nameLen + extra + comment;
  }
  return out;
}
/** Where one entry's bytes start in the file. */
async function zipStart(file, entry) {
  const lv = new DataView(await file.slice(entry.off, entry.off + 30).arrayBuffer());
  return entry.off + 30 + lv.getUint16(26, true) + lv.getUint16(28, true);
}
/** One small entry, unpacked. */
async function zipRead(file, entry) {
  const start = await zipStart(file, entry);
  const data = new Uint8Array(await file.slice(start, start + entry.csize).arrayBuffer());
  if (entry.method === 0) return data;
  if (entry.method !== 8) throw new Error("unsupported compression");
  return new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());
}
const APK_ABIS = ["arm64_v8a", "armeabi_v7a", "armeabi", "x86", "x86_64"];
const BUNDLE_MIN_KIOSK = 33; // version code of kiosk 1.4.20, the first that installs .apkm bundles
/**
 * Package name and version of an app file, read in the browser (nothing is uploaded). Null when unreadable.
 * An .apk carries them in its manifest. An .apkm (APKMirror) is a zip of several APK pieces: they are read from the
 * base piece when it is stored as is, else from the bundle's own info.json; `bundle`, `pieces` and `abis` describe it.
 */
async function readApk(file) {
  try {
    const entries = await zipEntries(file); if (!entries) return null;
    const man = entries.get("AndroidManifest.xml");
    if (man) return parseManifest(await zipRead(file, man));
    const apks = [...entries.keys()].filter((n) => /\.apk$/i.test(n));
    if (!apks.length) return null;
    const out = { bundle: true, pieces: apks.length, abis: APK_ABIS.filter((a) => apks.some((n) => n.replace(/\.apk$/i, "").endsWith("config." + a))) };
    const baseName = apks.find((n) => /(^|\/)base\.apk$/i.test(n)) ?? apks.find((n) => !/config\./.test(n));
    const base = baseName && entries.get(baseName);
    if (base && base.method === 0) {
      const start = await zipStart(file, base), inner = await readApk(file.slice(start, start + base.csize));
      if (inner?.pkg) Object.assign(out, { pkg: inner.pkg, versionCode: inner.versionCode, versionName: inner.versionName });
    }
    const info = entries.get("info.json");
    if (info && info.usize < 300000) {
      try {
        const j = JSON.parse(new TextDecoder().decode(await zipRead(file, info)));
        out.pkg ??= j.pname; out.versionCode ??= Number(j.versioncode) || undefined; out.versionName ??= j.release_version;
        out.label = j.app_name || j.apk_title || undefined;
      } catch { /* the base piece, or the person, gives the details */ }
    }
    return out;
  } catch { return null; }
}
/** Android's binary XML: the string pool, then the first tag (<manifest>) with package, versionCode and versionName. */
function parseManifest(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (v.getUint16(0, true) !== 0x0003) return null;
  const strings = [], resIds = [];
  let q = v.getUint16(2, true);
  while (q + 8 <= b.length) {
    const type = v.getUint16(q, true), hsize = v.getUint16(q + 2, true), size = v.getUint32(q + 4, true);
    if (size < 8) break;
    if (type === 0x0001) {
      const count = v.getUint32(q + 8, true), utf8 = !!(v.getUint32(q + 16, true) & 0x100), sStart = v.getUint32(q + 20, true);
      for (let k = 0; k < count; k++) {
        let o = q + sStart + v.getUint32(q + hsize + k * 4, true);
        if (utf8) { if (b[o++] & 0x80) o++; let len = b[o++]; if (len & 0x80) len = ((len & 0x7f) << 8) | b[o++]; strings.push(new TextDecoder().decode(b.subarray(o, o + len))); }
        else { let len = v.getUint16(o, true); o += 2; if (len & 0x8000) { len = ((len & 0x7fff) << 16) | v.getUint16(o, true); o += 2; } strings.push(new TextDecoder("utf-16le").decode(b.subarray(o, o + len * 2))); }
      }
    } else if (type === 0x0180) { for (let o = q + hsize; o + 4 <= q + size; o += 4) resIds.push(v.getUint32(o, true)); }
    else if (type === 0x0102) {
      if (strings[v.getUint32(q + 20, true)] !== "manifest") return null;
      const aStart = v.getUint16(q + 24, true), aSize = v.getUint16(q + 26, true), n = v.getUint16(q + 28, true), out = {};
      for (let k = 0; k < n; k++) {
        const a = q + 16 + aStart + k * aSize, ni = v.getUint32(a + 4, true), raw = v.getInt32(a + 8, true), dt = b[a + 15], dv = v.getUint32(a + 16, true);
        const name = strings[ni] || { 0x0101021b: "versionCode", 0x0101021c: "versionName" }[resIds[ni]] || "";
        const text = dt === 0x03 ? strings[dv] : raw >= 0 ? strings[raw] : String(dv);
        if (name === "package") out.pkg = text; else if (name === "versionCode") out.versionCode = dt === 0x03 ? Number(text) : dv; else if (name === "versionName") out.versionName = text;
      }
      return out.pkg ? out : null;
    }
    q += size;
  }
  return null;
}
/** Sends a file straight to storage and reports progress (0..1). The API is not in the way: it gives up after 150 s. */
function putFile(url, file, onProgress) {
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest();
    x.open("PUT", url);
    x.setRequestHeader("content-type", "application/vnd.android.package-archive");
    x.setRequestHeader("x-upsert", "true");
    x.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(e.loaded / e.total, e.loaded); };
    x.onload = () => (x.status >= 200 && x.status < 300 ? resolve() : reject(new Error(t("up.failed", { code: x.status }))));
    x.onerror = () => reject(new Error(t("up.network")));
    x.send(file);
  });
}

// ---------- Install & update (the kiosk app's versions + the apps installed for the drivers) ----------
pages.releases = {
  title: "r.title", sub: "r.sub",
  skeleton: () => skTable(4),
  load: () => Promise.all([get("/api/releases"), get("/api/overview"), get("/api/groups"), get("/api/managed-apps"), get("/api/apps")]),
  render([rs, o, gs, managed, apps]) {
    const latest = new Map(); for (const m of managed) if (!latest.has(m.pkg)) latest.set(m.pkg, m);
    const everyone = new Set(apps.filter((a) => a.allowed).map((a) => a.pkg)), cur = rs[0];
    return `
    <div class="card hero ${o.outdated ? "warn" : "ok"}">
      <div class="heromain"><div class="heroic">${ic(o.outdated ? "alert" : "check")}</div>
        <div class="grow"><h2>${cur ? t("r.cur.h", { v: esc(cur.versionName) }) : t("r.none.h")}</h2><p>${!cur ? t("r.none.p") : o.outdated ? t("r.push.n", { n: o.outdated }) : t("r.push.ok")}</p></div>
        ${canWrite() && o.outdated ? `<div class="row heroact">${gs.length ? `<select id="rollGroup" aria-label="${esc(t("r.push.which"))}"><option value="">${t("r.push.all")}</option>${gs.map((g) => `<option value="${g.id}">${esc(g.name)}</option>`).join("")}</select>` : ""}<button class="btn" id="rollAll">${t("r.push.go")}</button></div>` : ""}
      </div>
    </div>

    <div class="card section"><div class="hd"><div><h3>${t("m.h")}</h3><p>${t("m.p")}</p></div></div>
      ${canWrite() ? `<div class="pad uploader">
        <label class="filepick" for="mFile">${ic("download")}<span><b id="mPickT">${t("m.pick")}</b><small id="mPickS">${t("m.pick.h")}</small></span><input type="file" id="mFile" accept=".apk,.apkm"></label>
        <div id="mForm" class="hidden">
          <div class="banner bad hidden" id="mErr" style="margin-top:12px">${ic("alert")}<div class="t"><b id="mErrT"></b><span id="mErrP"></span></div></div>
          <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:0 12px">
            <div class="field"><label for="mLabel">${t("m.label")}</label><input id="mLabel" placeholder="Confiance Driver"></div>
            <div class="field"><label for="mPkg">${t("m.pkg")}</label><input id="mPkg" placeholder="com.confiance.driver"></div>
            <div class="field"><label for="mVName">${t("r.vname")}</label><input id="mVName" placeholder="2.3.0"></div>
            <div class="field"><label for="mVCode">${t("r.vcode")}</label><input id="mVCode" type="number" placeholder="120"></div>
          </div>
          <p class="hint" id="mAuto"></p>
          <div class="banner hidden" id="mBundle" style="margin-top:12px">${ic("layers")}<div class="t"><b id="mBundleT"></b><span id="mBundleP"></span></div></div>
          <div class="banner warn hidden" id="mLarge" style="margin-top:12px">${ic("info")}<div class="t"><b id="mLargeT"></b><span id="mLargeP"></span></div></div>
          ${check("mAllow", t("m.allow"), t("m.allow.h"), true)}
          <div class="progress hidden" id="mProg"><i></i></div><p class="hint hidden" id="mProgT"></p>
          <button class="btn" id="mUpload" style="margin-top:14px">${ic("download")} ${t("m.go")}</button>
        </div></div>` : ""}
      <div class="tablewrap"><table><thead><tr><th>${t("m.label")}</th><th>${t("th.version")}</th><th>${t("m.who")}</th><th>${t("th.size")}</th><th>${t("th.uploaded")}</th><th></th></tr></thead><tbody>
        ${[...latest.values()].map((m) => { const n = managed.filter((x) => x.pkg === m.pkg).length; return `<tr><td><b>${esc(m.label)}</b><div class="muted sm">${esc(m.pkg)}</div></td><td>${esc(m.versionName)} <span class="muted sm">(${m.versionCode})</span>${n > 1 ? ` <span class="pill plain">${t("m.history", { n })}</span>` : ""}</td><td>${everyone.has(m.pkg) ? `<span class="pill ok plain">${t("m.who.all")}</span>` : `<span class="pill warn plain">${t("m.who.some")}</span> <button class="btn quiet sm" data-go="apps">${t("m.who.fix")}</button>`}</td><td>${(m.size / 1048576).toFixed(1)} ${t("bytes.mb")}</td><td class="muted">${when(m.createdAt)}</td><td style="text-align:right">${canWrite() ? `<button class="btn quiet sm icon" data-mdel="${m.id}" title="${esc(t("common.delete"))}" aria-label="${esc(t("common.delete"))}">${ic("trash")}</button>` : ""}</td></tr>`; }).join("") || `<tr><td colspan="6" class="muted pad">${t("m.none")}</td></tr>`}
      </tbody></table></div></div>

    <details class="card adv section"><summary>${t("r.versions")} <span class="muted">· ${rs.length}</span></summary>
      <div class="tablewrap"><table><thead><tr><th>${t("th.version")}</th><th>${t("r.vcode")}</th><th>${t("th.size")}</th><th>${t("th.uploaded")}</th><th>${t("th.fingerprint")}</th></tr></thead><tbody>
      ${rs.map((r, n) => `<tr><td><b>${esc(r.versionName)}</b> ${n === 0 ? `<span class="pill ok plain">${t("r.current")}</span>` : ""}</td><td>${r.versionCode}</td><td>${(r.size / 1048576).toFixed(1)} ${t("bytes.mb")}</td><td class="muted">${when(r.createdAt)}</td><td><code>${esc(r.sha256.slice(0, 12))}</code></td></tr>`).join("") || `<tr><td colspan="5" class="muted pad">${t("r.none.p")}</td></tr>`}
      </tbody></table></div>
      ${rs.length ? `<p class="hint pad" style="margin:0"><a href="${BASE}apk/latest.apk">${ic("download")} ${t("r.download")}</a></p>` : ""}</details>
    ${canWrite() ? `<details class="card adv section"><summary>${t("r.kiosk")}</summary><div class="pad" style="max-width:560px"><p class="hint" style="margin:0">${t("r.kiosk.p")}</p>
        <div class="field"><label for="apk">${t("r.file")}</label><input type="file" id="apk" accept=".apk" class="w100"></div>
        <div class="row"><div class="field" style="flex:1;margin-top:14px"><label for="vName">${t("r.vname")}</label><input id="vName" placeholder="1.4.0"></div><div class="field" style="flex:1;margin-top:14px"><label for="vCode">${t("r.vcode")}</label><input id="vCode" type="number" placeholder="13"></div></div>
        <div class="field"><label for="vCert">${t("r.cert")} <span class="muted">${t("r.cert.first")}</span></label><input id="vCert" placeholder="base64url SHA-256"></div>
        <button class="btn" id="upload" style="margin-top:16px">${ic("download")} ${t("r.upload")}</button></div></details>` : ""}`;
  },
  bind([, , , managed, apps]) {
    $("#apk")?.addEventListener("change", async (e) => { const info = e.target.files[0] && await readApk(e.target.files[0]); if (info) { $("#vName").value = info.versionName ?? ""; $("#vCode").value = info.versionCode ?? ""; } });
    $("#upload")?.addEventListener("click", (e) => busy(e.currentTarget, async () => {
      const f = $("#apk").files[0]; if (!f) return toast(t("r.choose"), "err");
      const q = new URLSearchParams({ versionName: $("#vName").value, versionCode: $("#vCode").value, certSha256: $("#vCert").value });
      await api("PUT", `/api/releases?${q}`, null, f); toast(t("r.uploaded")); refresh();
    }));
    $("#rollAll")?.addEventListener("click", (e) => busy(e.currentTarget, async () => {
      const r = await api("POST", "/api/releases/rollout", { groupId: $("#rollGroup")?.value ? +$("#rollGroup").value : null });
      toast(t("r.push.sent", { n: r.queued }));
    }));
    // Choosing a file fills the form from the APK itself, so nobody has to know a package name or a version code.
    $("#mFile")?.addEventListener("change", async (e) => {
      const f = e.target.files[0]; if (!f) return;
      $("#mForm").classList.remove("hidden");
      $("#mPickT").textContent = f.name; $("#mPickS").textContent = `${(f.size / 1048576).toFixed(1)} ${t("bytes.mb")}`;
      const big = f.size > MAX_APK;
      $("#mErr").classList.toggle("hidden", !big); $("#mUpload").disabled = big;
      if (big) { $("#mErrT").textContent = t("m.big.h", { mb: (f.size / 1048576).toFixed(0) }); $("#mErrP").textContent = t("m.big.p"); }
      $("#mLarge").classList.toggle("hidden", big || f.size <= ONE_PIECE); $("#mLargeT").textContent = t("m.large", { mb: mb(f.size) }); $("#mLargeP").textContent = t("m.large.p", { mb: mb(f.size) });
      const info = await readApk(f);
      $("#mPkg").value = info?.pkg ?? ""; $("#mVName").value = info?.versionName ?? ""; $("#mVCode").value = info?.versionCode ?? "";
      const known = info && (managed.find((m) => m.pkg === info.pkg)?.label || apps.find((a) => a.pkg === info.pkg && a.label !== a.pkg)?.label);
      $("#mLabel").value = known || info?.label || f.name.replace(/\.apkm?$/i, "").replace(/[-_]+/g, " ").replace(/\s*v?\d+(\.\d+)+.*$/, "").trim();
      $("#mAuto").textContent = info?.pkg ? t("m.auto.ok") : t("m.auto.no");
      // An .apkm is a bundle of APK pieces. Say what is inside, and make sure every phone can install one: that
      // needs kiosk 1.4.20; an older kiosk would download the file again and again without installing it.
      const box = $("#mBundle"); box.classList.toggle("hidden", !info?.bundle); box.className = `banner ${info?.bundle ? "" : "hidden"}`;
      if (info?.bundle) {
        const abis = info.abis.map((a) => a.replace("_", "-"));
        let state = "", text = t("m.bundle.p", { n: info.pieces }) + (abis.length ? " " + t("m.bundle.abis", { list: abis.join(", ") }) : "");
        if (abis.length && !abis.some((a) => a.startsWith("arm"))) { state = "bad"; text += " " + t("m.bundle.noarm"); }
        try {
          const [st, ds, rs] = await Promise.all([get("/api/settings"), get("/api/devices"), get("/api/releases")]);
          const old = ds.filter((d) => d.agentVersionCode && d.agentVersionCode < BUNDLE_MIN_KIOSK);
          const names = old.slice(0, 5).map((d) => d.name).join(", ") + (old.length > 5 ? t("m.bundle.more", { n: old.length - 5 }) : "");
          // Phones on an older kiosk can only catch up if the kiosk version that installs bundles is published and
          // automatic updates are on. Otherwise sending the file would have them download it in vain.
          const published = (rs[0]?.versionCode ?? 0) >= BUNDLE_MIN_KIOSK;
          if (old.length && !published) { state = "bad"; text += " " + t("m.bundle.nokiosk", { n: old.length }); $("#mUpload").disabled = true; }
          else if (old.length && !st.autoUpdate) { state = "bad"; text += " " + t("m.bundle.old.block", { n: old.length, names }); $("#mUpload").disabled = true; }
          else if (old.length) { state ||= "warn"; text += " " + t("m.bundle.old", { n: old.length, names }); }
        } catch { /* the check is a courtesy */ }
        box.className = `banner ${state}`; $("#mBundleT").textContent = t("m.bundle.h"); $("#mBundleP").textContent = text;
      }
    });
    $("#mUpload")?.addEventListener("click", (e) => busy(e.currentTarget, async () => {
      const f = $("#mFile").files[0]; if (!f) return toast(t("r.choose"), "err");
      const pkg = $("#mPkg").value.trim(), label = $("#mLabel").value.trim() || pkg, versionCode = +$("#mVCode").value;
      if (!/^[A-Za-z0-9_.]+$/.test(pkg)) return toast(t("g.pkg.bad"), "err");
      if (!(versionCode > 0)) return toast(t("m.need.code"), "err");
      const bar = $("#mProg"), txt = $("#mProgT"); bar.classList.remove("hidden"); txt.classList.remove("hidden");
      const show = (r, text) => { bar.firstElementChild.style.width = `${Math.round(r * 100)}%`; txt.textContent = text; };
      try {
        show(0, t("m.step.start"));
        const sent = await sendApk(f, show);
        show(1, t("m.step.check"));
        await api("POST", "/api/managed-apps", { ...sent, pkg, label, versionName: $("#mVName").value.trim(), versionCode });
        if ($("#mAllow").checked && !apps.some((a) => a.allowed && a.pkg === pkg))
          await api("PUT", "/api/settings", { allowedApps: [...apps.filter((a) => a.allowed).map((a) => ({ pkg: a.pkg, label: a.label })), { pkg, label }] });
        toast(t("m.done", { app: label })); refresh();
      } catch (err) { bar.classList.add("hidden"); txt.classList.add("hidden"); throw err; }
    }));
    $$("[data-mdel]").forEach((b) => b.onclick = async () => { if (await ask({ title: t("m.del.ask"), body: t("m.del.p"), ok: t("common.delete"), danger: true })) { await api("DELETE", `/api/managed-apps/${b.dataset.mdel}`).catch(fail); refresh(); } });
  },
};

// ---------- Settings ----------
let settingsTab = "security";
pages.settings = {
  title: "s.title", sub: "s.sub",
  skeleton: () => skForm(),
  load: () => Promise.all([get("/api/settings"), get("/api/admins")]),
  render([s, admins]) {
    const d = ro();
    const row = (state, text) => `<div class="todo" style="padding:10px 0"><div class="ic ${state === "ok" ? "ok" : state === "warn" ? "warn" : "neutral"}" style="width:26px;height:26px">${ic(state === "ok" ? "check" : state === "warn" ? "alert" : "info")}</div><div class="tx">${text}</div></div>`;
    const tabs = ["security", "phones", "alerts", "setup", "users"];
    const seg = `<div class="seg" style="margin-bottom:16px">${tabs.map((k) => `<button data-stab="${k}" class="${settingsTab === k ? "on" : ""}">${t(`s.tab.${k}`)}</button>`).join("")}</div>`;
    const panels = {
      security: `<div class="grid g2" style="align-items:start">
        <div class="card"><div class="hd"><div><h3>${t("s.sec.h")}</h3><p>${t("s.sec.p")}</p></div></div><div class="pad">
          ${row(me.twoFactor ? "ok" : "warn", t("s.c.2fa"))}${row(s.require2fa ? "ok" : "warn", t("s.c.2fa.all"))}${row(s.requireApproval ? "ok" : "warn", t("s.c.appr"))}
          ${row(s.pinEnabled ? "neutral" : "ok", `${t("s.c.pin")} <span class="muted">· ${s.pinEnabled ? t("s.c.pin.on") : t("s.c.pin.off")}</span>`)}${row(s.disableDebugging ? "ok" : "warn", t("s.c.debug"))}
        </div></div>
        <div class="card pad">
          ${check("reqAppr", t("s.reqAppr"), t("s.reqAppr.h"), s.requireApproval, d)}
          ${check("req2fa", t("s.req2fa"), me.twoFactor ? t("s.req2fa.h") : t("s.req2fa.first"), s.require2fa, d + (me.twoFactor ? "" : " disabled"))}
          ${check("noDebug", t("s.noDebug"), t("s.noDebug.h"), s.disableDebugging, d)}
        </div></div>`,
      phones: `<div class="grid g2" style="align-items:start">
        <div class="card"><div class="hd"><div><h3>${t("s.ph.h")}</h3></div></div><div class="pad">
          ${check("autoUpd", t("s.autoUpd"), t("s.autoUpd.h"), s.autoUpdate, d)}
          ${check("driverWifi", t("s.driverWifi"), t("s.driverWifi.h"), s.driverWifi, d)}
          ${check("reportLoc", t("s.loc"), t("s.loc.h"), s.reportLocation, d)}
          <div class="field"><label for="dispatch">${t("s.dispatch")}</label><input id="dispatch" value="${esc(s.dispatchPhone)}" placeholder="+237 6 00 00 00 00" ${d}><p class="hint">${t("s.dispatch.h")}</p></div>
          <details class="adv inline"><summary>${t("s.adv")}</summary><div class="row" style="margin-top:6px"><div class="field" style="margin:0;flex:1"><label for="hb">${t("s.hb")}</label><input id="hb" type="number" min="60" max="3600" value="${s.heartbeatSec}" ${d}><p class="hint">${t("s.hb.h")}</p></div>
            <div class="field" style="margin:0;flex:1"><label for="hbPush">${t("s.hb.push")}</label><input id="hbPush" type="number" min="60" max="7200" value="${s.pushHeartbeatSec}" ${d}><p class="hint">${t("s.hb.push.h")}</p></div></div></details>
          <button class="btn" id="savePhones" style="margin-top:16px" ${d}>${t("common.save")}</button>
        </div></div>
        <div class="card"><div class="hd"><div><h3>${t("s.pin.h")}</h3><p>${t("s.pin.p")}</p></div></div><div class="pad">
          ${check("pinOn", t("s.pinOn"), t("s.pinOn.h"), s.pinEnabled, d + (s.pinSet ? "" : " disabled"))}
          <div class="row"><input id="pin" type="password" inputmode="numeric" maxlength="8" placeholder="${s.pinSet ? esc(t("s.pin.new")) : esc(t("s.pin.choose"))}" ${d}><button class="btn ghost" id="savePin" ${d}>${s.pinSet ? t("s.pin.change") : t("s.pin.set")}</button></div>
        </div></div></div>`,
      alerts: `<div class="grid g2" style="align-items:start">
        <div class="card"><div class="hd"><div><h3>${t("s.al.h")}</h3></div></div><div class="pad">
          <div class="field"><label for="budget">${t("s.budget")}</label><input id="budget" type="number" min="0" value="${s.dataBudgetMb}" ${d}><p class="hint">${t("s.budget.h")}</p></div>
          <div class="field"><label for="offh">${t("s.offline")}</label><input id="offh" type="number" min="1" max="720" value="${s.offlineAlertHours}" ${d}></div>
          <div class="field"><label for="tz">${t("s.tz")}</label><input id="tz" value="${esc(s.tz)}" ${d}></div>
          <button class="btn" id="saveAlerts" style="margin-top:16px" ${d}>${t("common.save")}</button>
        </div></div>
        <div class="card"><div class="hd"><div><h3>${t("s.emails")}</h3></div></div><div class="pad">
          <div class="banner ${s.emailConfigured ? "info" : "warn"}" style="margin-bottom:14px">${ic(s.emailConfigured ? "check" : "info")}<div class="t"><span>${s.emailConfigured ? t("s.email.on") : t("s.email.off")}</span></div></div>
          <div class="field"><label for="emails">${t("s.emails")}</label><input id="emails" value="${esc(s.alertEmails)}" placeholder="ops@confiance-app.com, jim@confiance-app.com" ${d}><p class="hint">${t("s.emails.h")}</p></div>
          <button class="btn" id="saveEmails" style="margin-top:16px" ${d}>${t("common.save")}</button>
        </div></div></div>`,
      setup: `<div class="grid g2" style="align-items:start">
        <div class="card"><div class="hd"><div><h3>${t("s.setup.h")}</h3><p>${t("s.setup.p")}</p></div></div><div class="pad">
          <div class="field"><label for="ssid">${t("s.ssid")}</label><input id="ssid" value="${esc(s.wifiSsid)}" ${d}></div>
          <div class="field"><label for="wpass">${t("s.wpass")} ${s.wifiPasswordSet ? `<span class="muted">${t("s.wpass.keep")}</span>` : ""}</label><input id="wpass" type="password" ${d}></div>
          <div class="field"><label for="cert">${t("s.cert")}</label><input id="cert" value="${esc(s.certSha256)}" ${d}></div>
          <button class="btn" id="saveNet" style="margin-top:16px" ${d}>${t("common.save")}</button></div></div>
        <div class="card"><div class="hd"><div><h3>${t("s.addr.h")}</h3><p>${t("s.addr.p")}</p></div></div><div class="pad">
          <dl class="kv"><dt>${t("s.addr.server")}</dt><dd><code>${esc(s.publicUrl)}</code></dd>${s.restUrl ? `<dt>${t("s.addr.rest")}</dt><dd><code>${esc(s.restUrl)}</code></dd>` : ""}</dl></div></div></div>`,
      users: `<div class="card"><div class="hd"><div><h3>${t("s.users.h")}</h3><p>${t("s.users.p")}</p></div></div>
        <div class="tablewrap"><table><thead><tr><th>${t("th.user")}</th><th>${t("th.role")}</th><th>${t("th.2fa")}</th><th></th></tr></thead><tbody>${admins.map((a) => `<tr><td><div class="row" style="gap:10px"><div class="avatar" style="width:30px;height:30px;font-size:12px">${esc(initials(a.email))}</div><b>${esc(a.email)}</b>${a.email === me.email ? ` <span class="pill plain">${t("s.you")}</span>` : ""}</div></td><td>${a.role === "admin" ? t("role.admin") : t("role.viewer")}</td><td>${a.twoFactor ? `<span class="pill ok">${t("common.on")}</span>` : `<span class="pill warn">${t("common.off")}</span>`}</td><td style="text-align:right">${canWrite() && a.email !== me.email ? `<button class="btn quiet sm" data-rmadmin="${a.id}">${t("s.remove")}</button>` : ""}</td></tr>`).join("")}</tbody></table></div>
        ${canWrite() ? `<div class="pad" style="border-top:1px solid var(--border)"><label class="lbl">${t("s.add")}</label><div class="row"><input id="aEmail" type="email" placeholder="${esc(t("s.add.email"))}" style="flex:1;min-width:200px"><input id="aPass" type="password" placeholder="${esc(t("s.add.pass"))}" style="flex:1;min-width:200px"><select id="aRole"><option value="admin">${t("role.admin")}</option><option value="viewer">${t("role.viewer")}</option></select><button class="btn" id="aAdd">${t("s.add.go")}</button></div></div>` : ""}</div>`,
    };
    return seg + panels[settingsTab];
  },
  bind() {
    const put = (body, msg) => api("PUT", "/api/settings", body).then(() => { toast(msg); refresh(); }).catch((e) => { fail(e); refresh(); });
    $$("[data-stab]").forEach((b) => b.onclick = () => { settingsTab = b.dataset.stab; paint("settings", pageData.settings); });
    $("#savePin")?.addEventListener("click", (e) => busy(e.currentTarget, () => put({ pin: $("#pin").value }, t("s.pin.updated"))));
    $("#pinOn")?.addEventListener("change", (e) => put({ pinEnabled: e.target.checked }, t("common.saved")));
    $("#reqAppr")?.addEventListener("change", (e) => put({ requireApproval: e.target.checked }, t("common.saved")));
    $("#req2fa")?.addEventListener("change", (e) => put({ require2fa: e.target.checked }, t("common.saved")));
    $("#autoUpd")?.addEventListener("change", (e) => put({ autoUpdate: e.target.checked }, t("common.saved")));
    $("#driverWifi")?.addEventListener("change", (e) => put({ driverWifi: e.target.checked }, t("common.saved")));
    $("#reportLoc")?.addEventListener("change", (e) => put({ reportLocation: e.target.checked }, t("common.saved")));
    $("#noDebug")?.addEventListener("change", (e) => put({ disableDebugging: e.target.checked }, t("common.saved")));
    $("#savePhones")?.addEventListener("click", (e) => busy(e.currentTarget, () => put({ dispatchPhone: $("#dispatch").value, heartbeatSec: +$("#hb").value, pushHeartbeatSec: +$("#hbPush").value }, t("common.saved"))));
    $("#saveAlerts")?.addEventListener("click", (e) => busy(e.currentTarget, () => put({ dataBudgetMb: +$("#budget").value, offlineAlertHours: +$("#offh").value, tz: $("#tz").value }, t("common.saved"))));
    $("#saveEmails")?.addEventListener("click", (e) => busy(e.currentTarget, () => put({ alertEmails: $("#emails").value }, t("common.saved"))));
    $("#saveNet")?.addEventListener("click", (e) => busy(e.currentTarget, () => put({ wifiSsid: $("#ssid").value, wifiPassword: $("#wpass").value, certSha256: $("#cert").value }, t("common.saved"))));
    $("#aAdd")?.addEventListener("click", (e) => busy(e.currentTarget, async () => { await api("POST", "/api/admins", { email: $("#aEmail").value, password: $("#aPass").value, role: $("#aRole").value }); toast(t("s.added")); refresh(); }));
    $$("[data-rmadmin]").forEach((b) => b.onclick = async () => { if (await ask({ title: t("s.rm.ask"), body: t("s.rm.p"), ok: t("s.remove"), danger: true })) { await api("DELETE", `/api/admins/${b.dataset.rmadmin}`).catch(fail); refresh(); } });
  },
};

// ---------- Account ----------
pages.account = {
  title: "a.title", sub: "a.sub",
  skeleton: () => skForm(),
  load: () => get("/api/me"),
  render(m) {
    me = { ...me, ...m };
    return `${me.mustSetup2fa ? `<div class="banner bad" style="margin-bottom:16px">${ic("shield")}<div class="t"><b>${t("a.must")}</b><span>${t("a.must.p")}</span></div></div>` : ""}
    <div class="grid g2" style="align-items:start">
      <div class="card pad"><h3>${t("a.pw.h")}</h3><p class="hint" style="margin-top:4px">${t("a.pw.p")}</p>
        <div class="field"><label for="pwCur">${t("a.pw.cur")}</label><input id="pwCur" type="password" autocomplete="current-password"></div>
        <div class="field"><label for="pwNew">${t("a.pw.new")}</label><input id="pwNew" type="password" autocomplete="new-password"></div>
        <button class="btn" id="pwSave" style="margin-top:16px">${t("a.pw.go")}</button></div>
      <div class="card pad"><div class="row between"><h3>${t("a.tfa.h")}</h3><span class="pill ${m.twoFactor ? "ok" : "warn"}">${m.twoFactor ? t("common.on") : t("common.off")}</span></div>
        <p class="hint" style="margin-top:4px">${t("a.tfa.p")}</p>
        <div id="tfa" style="margin-top:14px">${m.twoFactor
          ? `<div class="field"><label for="tfPw">${t("a.tfa.pw")}</label><input id="tfPw" type="password"></div><div class="field"><label for="tfCode">${t("a.tfa.code")}</label><input id="tfCode" inputmode="numeric" maxlength="6"></div><button class="btn danger" id="tfOff" style="margin-top:16px">${t("a.tfa.off")}</button>`
          : `<button class="btn" id="tfStart">${ic("shield")} ${t("a.tfa.start")}</button>`}</div></div>
    </div>`;
  },
  bind() {
    $("#pwSave").onclick = (e) => busy(e.currentTarget, async () => { await api("POST", "/api/me/password", { current: $("#pwCur").value, next: $("#pwNew").value }); toast(t("a.pw.done")); $("#pwCur").value = ""; $("#pwNew").value = ""; });
    $("#tfStart")?.addEventListener("click", (ev) => busy(ev.currentTarget, async () => {
      const r = await api("POST", "/api/me/2fa/setup");
      $("#tfa").innerHTML = `<ol class="steps"><li><div><b>${t("a.tfa.scan")}</b><div class="qr" style="margin-top:10px"><img src="${r.qr}" alt="Authenticator QR code" style="width:190px"></div><p class="hint">${t("a.tfa.key")} <code>${esc(r.secret)}</code></p></div></li>
        <li><div style="flex:1"><b>${t("a.tfa.enter")}</b><input id="tfCode" inputmode="numeric" maxlength="6" autocomplete="one-time-code" class="w100" style="margin-top:8px"></div></li></ol><button class="btn" id="tfOn" style="margin-top:16px">${t("a.tfa.on")}</button>`;
      $("#tfOn").onclick = (e2) => busy(e2.currentTarget, async () => {
        const e = await api("POST", "/api/me/2fa/enable", { code: $("#tfCode").value });
        $("#tfa").innerHTML = `<div class="banner warn">${ic("alert")}<div class="t"><b>${t("a.tfa.rec.h")}</b><span>${t("a.tfa.rec.p")}</span></div></div><pre class="box" style="margin-top:12px;font-size:15px;line-height:1.8">${e.recoveryCodes.map(esc).join("\n")}</pre><button class="btn" id="tfDone" style="margin-top:14px">${t("a.tfa.saved")}</button>`;
        $("#tfDone").onclick = async () => { me.mustSetup2fa = false; me.twoFactor = true; await boot(); go("account"); };
      });
    }));
    $("#tfOff")?.addEventListener("click", (e) => busy(e.currentTarget, async () => { await api("POST", "/api/me/2fa/disable", { password: $("#tfPw").value, code: $("#tfCode").value }); toast(t("a.tfa.disabled")); await boot(); go("account"); }));
  },
};

// ---------- Activity ----------
const actionLabel = (a) => { const k = `act.${a}`; const s = t(k); if (s !== k) return s; return a.replace(/^setup:/, "setup · ").replace(/-/g, " "); };
const au = { q: "", seg: "log", shown: 60 };
const AU_SEG = {
  log: (a) => !isNoise(a),
  signins: (a) => /^login|^logout|recovery-code/.test(a.action),
  setup: (a) => /^setup:|apk-download/.test(a.action),
};
const dayTitle = (ts) => { const d = new Date(ts), n = new Date(), y = new Date(Date.now() - 86400000); const same = (a, b) => a.toDateString() === b.toDateString(); return same(d, n) ? t("au.today") : same(d, y) ? t("au.yesterday") : d.toLocaleDateString(LOCALE(), { weekday: "long", day: "numeric", month: "long" }); };
pages.audit = {
  title: "au.title", sub: "au.sub", live: true,
  skeleton: () => skTable(8),
  load: () => Promise.all([get(`/api/audit?limit=600${au.q ? `&q=${encodeURIComponent(au.q)}` : ""}`), get("/api/alerts?all=1")]),
  render([rows, alerts]) {
    const tabBtn = (k, n) => `<button data-aseg="${k}" class="${au.seg === k ? "on" : ""}">${t(`au.seg.${k}`)}${n != null ? `<small>${n}</small>` : ""}</button>`;
    const seg = `<div class="toolbar"><div class="seg">${tabBtn("log")}${tabBtn("alerts", alerts.filter((a) => a.active).length)}${tabBtn("signins")}${tabBtn("setup")}</div>
      ${au.seg !== "alerts" ? `<div class="search">${ic("search")}<input id="aq" placeholder="${esc(t("au.search"))}" value="${esc(au.q)}" autocomplete="off"></div>` : ""}</div>`;
    if (au.seg === "alerts") return seg + `<div class="card tablecard"><div class="tablewrap"><table><thead><tr><th>${t("th.when")}</th><th>${t("th.phone")}</th><th>${t("th.kind")}</th><th>${t("th.message")}</th><th>${t("th.status")}</th><th></th></tr></thead><tbody>
      ${alerts.map((a) => `<tr><td class="muted nowrap">${when(a.ts)}</td><td><b>${esc(alertWho(a) || t("alert.fleet"))}</b></td><td><span class="pill plain ${ALERT_TONE[a.kind] ?? ""}">${esc(alertKind(a.kind))}</span></td><td class="muted">${esc(alertMsg(a))}</td><td>${a.active ? `<span class="pill warn">${t("au.active")}</span>` : `<span class="pill plain">${t("au.cleared")}</span>`}</td><td style="text-align:right">${a.active && canWrite() ? `<button class="btn quiet sm" data-dismiss="${a.id}">${t("common.dismiss")}</button>` : ""}</td></tr>`).join("") || `<tr><td colspan="6"><div class="empty"><div class="ico">${ic("bell")}</div><h3>${t("au.alerts.none")}</h3></div></td></tr>`}
    </tbody></table></div></div>`;
    const list = rows.filter(AU_SEG[au.seg] ?? AU_SEG.log), page = list.slice(0, au.shown);
    let day = "";
    const body = page.map((a) => { const d = new Date(a.ts).toDateString(); const head = d !== day ? `<tr class="dayrow"><td colspan="4">${esc(dayTitle(a.ts))}</td></tr>` : ""; day = d;
      return `${head}<tr><td class="muted nowrap" title="${esc(when(a.ts))}">${hhmm(a.ts)}</td><td><b>${esc(a.actor.split("@")[0])}</b></td><td><span class="pill plain ${/failed|delete|remove|wipe|lost/.test(a.action) ? "bad" : /login$|approve|enable|found/.test(a.action) ? "ok" : ""}">${esc(actionLabel(a.action))}</span></td><td class="muted">${esc(a.detail)}</td></tr>`; }).join("");
    return seg + `<div class="card tablecard"><div class="tablewrap"><table class="logtable"><thead><tr><th style="width:70px">${t("th.when")}</th><th>${t("th.who")}</th><th>${t("th.what")}</th><th>${t("th.details")}</th></tr></thead><tbody>
      ${body || `<tr><td colspan="4"><div class="empty"><div class="ico">${ic("activity")}</div><h3>${t("au.none")}</h3></div></td></tr>`}
    </tbody></table></div>${list.length > page.length ? `<div class="pad morebar"><button class="btn ghost sm" id="auMore">${t("au.more", { n: list.length - page.length })}</button></div>` : ""}</div>`;
  },
  bind() {
    $$("[data-aseg]").forEach((b) => b.onclick = () => { au.seg = b.dataset.aseg; au.shown = 60; paint("audit", pageData.audit); });
    let tmr; $("#aq")?.addEventListener("input", (e) => { au.q = e.target.value; clearTimeout(tmr); tmr = setTimeout(() => go("audit", { quiet: true }), 350); });
    $("#auMore")?.addEventListener("click", () => { au.shown += 100; paint("audit", pageData.audit); });
    $$("[data-dismiss]").forEach((b) => b.onclick = () => busy(b, async () => { await api("POST", `/api/alerts/${b.dataset.dismiss}/dismiss`); refresh(); }));
  },
};

// =====================================================================
// events (delegated, so they survive re-renders)
// =====================================================================
document.addEventListener("click", (e) => {
  const goBtn = e.target.closest("[data-go]"); if (!goBtn) return;
  const f = goBtn.dataset.filter; if (f) { dev.status = f; dev.group = ""; dev.q = ""; }
  if (goBtn.dataset.stab) settingsTab = goBtn.dataset.stab;
  const target = goBtn.dataset.go;
  if (location.hash === "#/" + target) go(target); else location.hash = "#/" + target;
});
$("#view").addEventListener("click", (e) => {
  const seg = e.target.closest("[data-st]");
  if (seg) { dev.status = seg.dataset.st; $$("[data-st]").forEach((b) => b.classList.toggle("on", b === seg)); drawRows(); return; }
  const sel = e.target.closest(".sel");
  if (sel) { e.stopPropagation(); sel.checked ? dev.selected.add(+sel.dataset.id) : dev.selected.delete(+sel.dataset.id); renderBulk(); const all = $("#all"); if (all) all.checked = visibleDevices().every((d) => dev.selected.has(d.id)); return; }
  if (e.target.id === "all") { visibleDevices().forEach((d) => (e.target.checked ? dev.selected.add(d.id) : dev.selected.delete(d.id))); $$(".sel").forEach((c) => (c.checked = e.target.checked)); renderBulk(); return; }
  const row = e.target.closest("tr.clickable, .devcard"); if (row) openDevice(+row.dataset.id);
});
$("#view").addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.matches?.(".stat.link, .devcard, .topitem")) { e.preventDefault(); e.target.click(); } });
$("#view").addEventListener("input", (e) => { if (e.target.id === "q") { dev.q = e.target.value; drawRows(); } });
$("#view").addEventListener("change", (e) => { if (e.target.id === "fg") { dev.group = e.target.value; drawRows(); } });
$("#bulk").addEventListener("click", async (e) => {
  const b = e.target.closest("[data-bulk]"); if (!b) return;
  const type = b.dataset.bulk, ids = [...dev.selected];
  if (type === "clear") { dev.selected.clear(); $$(".sel").forEach((c) => (c.checked = false)); return renderBulk(); }
  await busy(b, async () => {
    if (type === "approve") {
      const pend = ids.filter((id) => devAll.find((d) => d.id === id && !d.approved));
      for (const id of pend) await api("POST", `/api/devices/${id}/approve`);
      toast(t("bulk.approved", { n: pend.length })); dev.selected.clear(); return refresh();
    }
    if (type !== "refresh" && !(await ask({ title: t("bulk.ask", { action: b.textContent.trim(), n: ids.length }), body: type === "reboot" ? t("bulk.reboot.d") : t("bulk.lock.d"), ok: b.textContent.trim() }))) return;
    const r = await api("POST", "/api/commands/bulk", { ids, type });
    toast(t("bulk.sent", { n: r.queued }) + (r.skipped ? t("bulk.skipped", { n: r.skipped }) : ""));
  });
});
$("#menu").onclick = () => { $("#side").classList.toggle("open"); $("#scrim").classList.toggle("open"); };
$("#scrim").onclick = () => { $("#side").classList.remove("open"); $("#scrim").classList.remove("open"); };
$("#nav").addEventListener("click", (e) => { const b = e.target.closest("[data-tab]"); if (b) location.hash = "#/" + b.dataset.tab; });
$("#nav").addEventListener("pointerover", (e) => { const b = e.target.closest("[data-tab]"); if (b) prefetch(b.dataset.tab); });
$("#userChip").onclick = () => { location.hash = "#/account"; $("#side").classList.remove("open"); $("#scrim").classList.remove("open"); };
$("#langBtn").onclick = $("#langBtn2").onclick = () => setLang(LANG === "fr" ? "en" : "fr");

// ---------- sign in / out ----------
function applyStaticText() {
  document.documentElement.lang = LANG;
  $$("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
  $$("[data-i18n-ph]").forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
  $("#langBtn").textContent = t("lang.switch");
  $("#langBtn2").textContent = LANG === "fr" ? "EN" : "FR";
}
$("#loginForm").onsubmit = async (e) => {
  e.preventDefault();
  const btn = $("#loginBtn"); btn.classList.add("busy");
  try {
    await api("POST", "/api/login", { email: $("#email").value, password: $("#password").value, code: $("#code").value });
    $("#password").value = ""; $("#code").value = ""; $("#codeRow").classList.add("hidden"); $("#loginErr").textContent = "";
    await boot();
  } catch (err) {
    if (err.data?.needs2fa) { $("#codeRow").classList.remove("hidden"); $("#code").focus(); }
    $("#loginErr").textContent = err.message;
  } finally { btn.classList.remove("busy"); }
};
$("#logout").onclick = async () => { await api("POST", "/api/logout").catch(() => {}); tokenStore.set(""); showLogin(); };

async function boot() {
  applyStaticText();
  try { me = await api("GET", "/api/me"); } catch { return showLogin(); }
  $("#login").classList.add("hidden"); $("#app").classList.remove("hidden");
  $("#avatar").textContent = initials(me.email); $("#whoEmail").textContent = me.email; $("#whoRole").textContent = me.role === "admin" ? t("role.admin") : t("role.viewer");
  buildNav();
  if (me.mustSetup2fa) { location.hash = "#/account"; return go("account"); }
  const tn = routeFromHash();
  if (location.hash !== "#/" + tn) history.replaceState(null, "", "#/" + tn);
  await go(tn);
  // Warm every page right after sign-in so navigation is instant: one page at a time, so a fresh sign-in never
  // fires a burst of requests at the server.
  setTimeout(async () => { for (const p of Object.keys(pages)) if (p !== tab) await prefetch(p); }, 400);
}
fetch(api_("healthz")).catch(() => {}); // wake the server while the page loads
boot();
