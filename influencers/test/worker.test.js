// Runs the worker against a throwaway local D1 database: sign-in, links, counting, downloads.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { getPlatformProxy } from "wrangler";
import worker from "../src/worker.js";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 350.0.0.0";
const ANDROID = "Mozilla/5.0 (Linux; Android 14; SM-A155F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36";
const CUBOT = "Mozilla/5.0 (Linux; Android 13; CUBOT NOTE 21) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36";
const DESKTOP = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
const WHATSAPP = "WhatsApp/2.23.20.0 A";
const HOST = "https://links.test";

let proxy, env, cookie = "";
const pending = [];
const ctx = { waitUntil: (p) => pending.push(p) };

async function call(path, { method = "GET", body, ua = DESKTOP, ip = "41.202.1.1", headers = {}, auth = true, csrf = true } = {}) {
  const h = { "user-agent": ua, "cf-connecting-ip": ip, ...headers };
  if (auth && cookie) h.cookie = cookie;
  if (method !== "GET" && csrf) h["x-cfi"] = "1";
  if (body !== undefined) h["content-type"] = "application/json";
  const res = await worker.fetch(new Request(HOST + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body), redirect: "manual" }), env, ctx);
  await Promise.all(pending.splice(0));
  const text = await res.text();
  let data = null;
  try { data = JSON.parse(text); } catch { /* a page */ }
  return { status: res.status, data, text, headers: res.headers };
}

before(async () => {
  proxy = await getPlatformProxy({ configPath: new URL("../wrangler.toml", import.meta.url).pathname, persist: false });
  env = { ...proxy.env, ASSETS: { fetch: async () => new Response("asset", { status: 200 }) } };
  for (const file of readdirSync(new URL("../migrations/", import.meta.url)).sort()) {
    const sql = readFileSync(new URL(`../migrations/${file}`, import.meta.url), "utf8").replace(/--.*$/gm, "");
    for (const stmt of sql.split(";").map((x) => x.trim()).filter(Boolean)) await env.DB.prepare(stmt).run();
  }
});
after(() => proxy.dispose());

test("first account, then sign-in", async () => {
  assert.equal((await call("/api/session")).data.setup, true);
  assert.equal((await call("/api/setup", { method: "POST", body: { name: "A", email: "a@b.co", password: "short" } })).data.error, "weak_password");
  const made = await call("/api/setup", { method: "POST", body: { name: "Admin", email: "Admin@Example.com", password: "correct horse" } });
  assert.equal(made.status, 200);
  assert.match(made.headers.get("set-cookie"), /cfi_session=[a-f0-9]{64}; Path=\/; HttpOnly; Secure/);
  assert.equal((await call("/api/setup", { method: "POST", body: { name: "B", email: "b@b.co", password: "another one" } })).status, 409);
  assert.equal((await call("/api/login", { method: "POST", body: { email: "admin@example.com", password: "wrong" } })).status, 401);
  const ok = await call("/api/login", { method: "POST", body: { email: "admin@example.com", password: "correct horse" } });
  cookie = ok.headers.get("set-cookie").split(";")[0];
  assert.equal((await call("/api/session")).data.user.email, "admin@example.com");
});

test("the API needs a session and refuses cross-site writes", async () => {
  assert.equal((await call("/api/influencers", { auth: false })).status, 401);
  assert.equal((await call("/api/influencers", { method: "POST", body: { name: "X", slug: "xx" }, csrf: false })).status, 403);
});

test("creating influencers", async () => {
  const a = await call("/api/influencers", { method: "POST", body: { name: "Aminata Diallo", slug: "Aminata", network: "instagram", handle: "@aminata" } });
  assert.equal(a.status, 201);
  assert.equal(a.data.slug, "aminata");
  assert.equal((await call("/api/influencers", { method: "POST", body: { name: "Other", slug: "aminata" } })).status, 409);
  assert.equal((await call("/api/influencers", { method: "POST", body: { name: "Other", slug: "admin" } })).data.error, "bad_slug");
  assert.equal((await call("/api/influencers", { method: "POST", body: { name: "Other", slug: "a b" } })).data.error, "bad_slug");
  assert.equal((await call("/api/influencers", { method: "POST", body: { name: "Paul", slug: "paul", network: "tiktok" } })).status, 201);
});

test("a link sends each phone to its store and counts the click", async () => {
  const ios = await call("/aminata", { ua: IPHONE, ip: "41.202.1.10" });
  assert.equal(ios.status, 302);
  const iosTo = new URL(ios.headers.get("location"));
  assert.equal(iosTo.hostname, "apps.apple.com");
  assert.equal(iosTo.searchParams.get("ct"), "aminata");

  const and = await call("/Aminata/", { ua: ANDROID, ip: "41.202.1.11" });
  const andTo = new URL(and.headers.get("location"));
  assert.equal(andTo.hostname, "play.google.com");
  assert.equal(andTo.searchParams.get("id"), "com.confiance.rider");
  assert.equal(andTo.searchParams.get("referrer"), "utm_source=influencer&utm_medium=link&utm_campaign=aminata");

  assert.equal((await call("/aminata", { ua: CUBOT, ip: "41.202.1.12" })).status, 302); // a Cubot phone is not a bot
  const page = await call("/aminata", { ua: DESKTOP, ip: "41.202.1.13" });
  assert.equal(page.status, 200);
  assert.match(page.text, /apps\.apple\.com/);
  assert.match(page.text, /Aminata Diallo/);
  assert.match(page.text, /\/qr\/aminata\.svg/);

  // Link previews, prefetches and HEAD requests see the page and are not clicks.
  assert.equal((await call("/aminata", { ua: WHATSAPP })).status, 200);
  assert.equal((await call("/aminata", { ua: "facebookexternalhit/1.1 Facebot Twitterbot/1.0" })).status, 200);
  assert.equal((await call("/aminata", { ua: IPHONE, headers: { "sec-purpose": "prefetch" } })).status, 200);
  await call("/aminata", { ua: IPHONE, ip: "41.202.1.10" }); // the same person again: a click, not a new visitor

  const { data } = await call("/api/overview?range=7");
  assert.deepEqual([data.totals.clicks, data.totals.uniques, data.totals.ios, data.totals.android, data.totals.other], [5, 4, 2, 2, 1]);
  assert.equal(data.sources.find((x) => x.k === "instagram").n, 2);
  assert.equal(data.series.length, 1);
  assert.equal(data.influencers[0].slug, "aminata");
  assert.equal(data.influencers[0].clicks, 5);
});

test("QR scans are their own source; unknown codes still reach the store", async () => {
  await call("/paul?s=qr", { ua: ANDROID, ip: "41.202.2.1" });
  const { data } = await call("/api/influencers/2?range=7");
  assert.equal(data.sources[0].k, "qr");
  const lost = await call("/nobody", { ua: IPHONE });
  assert.equal(lost.headers.get("location"), "https://apps.apple.com/cm/app/confiance-vtc-premium/id6798350341");
  assert.equal((await call("/", { ua: IPHONE })).status, 200);
  assert.match((await call("/qr/paul.svg")).text, /^<svg/);
  assert.equal((await call("/assets/app.css")).text, "asset");
});

test("a paused link still works but is not counted", async () => {
  await call("/api/influencers/2", { method: "PATCH", body: { active: false } });
  assert.equal((await call("/paul", { ua: ANDROID, ip: "41.202.2.2" })).status, 302);
  assert.equal((await call("/api/influencers/2?range=7")).data.totals.clicks, 1);
  await call("/api/influencers/2", { method: "PATCH", body: { active: true } });
});

test("installs reported by the app", async () => {
  const key = (await call("/api/settings")).data.app_key;
  const post = (body, ip, k = key) => call("/api/v1/install", { method: "POST", body, ip, auth: false, csrf: false, headers: { "x-app-key": k } });
  assert.equal((await post({ platform: "android", device_id: "d0" }, "1.1.1.1", "nope")).status, 401);
  const ref = await post({ platform: "android", device_id: "d1", referrer: "utm_source=influencer&utm_medium=link&utm_campaign=aminata" }, "9.9.9.9");
  assert.deepEqual([ref.data.attributed, ref.data.influencer, ref.data.method], [true, "aminata", "referrer"]);
  assert.equal((await post({ platform: "android", device_id: "d1", referrer: "utm_source=influencer&utm_campaign=aminata" }, "9.9.9.9")).data.duplicate, true);
  assert.equal((await post({ platform: "android", device_id: "d2", referrer: "utm_source=google-play&utm_medium=organic" }, "9.9.9.9")).data.attributed, false);
  // An iPhone has no referrer: matched to the iPhone click from the same address.
  const match = await post({ platform: "ios", device_id: "d3" }, "41.202.1.10");
  assert.deepEqual([match.data.attributed, match.data.influencer, match.data.method], [true, "aminata", "match"]);
  assert.equal((await post({ platform: "ios", device_id: "d4" }, "41.202.1.11")).data.attributed, false); // that address clicked on Android only
  assert.equal((await call("/api/influencers/1?range=7")).data.totals.downloads, 2);
});

test("downloads entered by hand, and deleting", async () => {
  assert.equal((await call("/api/influencers/1/installs", { method: "POST", body: { count: 0 } })).data.error, "bad_count");
  assert.equal((await call("/api/influencers/1/installs", { method: "POST", body: { count: 3, day: "2999-01-01" } })).data.error, "bad_day");
  assert.equal((await call("/api/influencers/1/installs", { method: "POST", body: { count: 12, platform: "ios", note: "App Store Connect" } })).status, 201);
  const one = (await call("/api/influencers/1?range=30")).data;
  assert.deepEqual([one.totals.downloads, one.totals.downloads_manual, one.manual.length], [14, 12, 1]);
  await call(`/api/installs/${one.manual[0].id}`, { method: "DELETE" });
  assert.equal((await call("/api/influencers/1?range=all")).data.totals.downloads, 2);
  assert.equal((await call("/api/influencers/2", { method: "DELETE" })).status, 200);
  assert.equal((await call("/api/influencers/2")).status, 404);
  assert.equal((await call("/api/influencers")).data.influencers.length, 1);
});

test("settings and team", async () => {
  assert.equal((await call("/api/settings", { method: "PUT", body: { ios_url: "notalink" } })).data.error, "bad_url");
  assert.equal((await call("/api/settings", { method: "PUT", body: { apple_pt: "123456" } })).data.apple_pt, "123456");
  assert.equal(new URL((await call("/aminata", { ua: IPHONE })).headers.get("location")).searchParams.get("pt"), "123456");
  assert.equal((await call("/api/users/1", { method: "DELETE" })).data.error, "cannot_remove_yourself");
  assert.equal((await call("/api/password", { method: "POST", body: { current: "nope", password: "new password" } })).data.error, "bad_current");
  assert.equal((await call("/api/password", { method: "POST", body: { current: "correct horse", password: "new password" } })).status, 200);
  assert.equal((await call("/api/session")).data.user.name, "Admin");
});

test("inviting a teammate", async () => {
  const admin = cookie;
  assert.equal((await call("/api/invites", { method: "POST", body: { email: "nope" } })).data.error, "bad_email");
  assert.equal((await call("/api/invites", { method: "POST", body: { email: "admin@example.com" } })).data.error, "email_taken");
  assert.equal((await call("/api/invites", { method: "POST", body: { email: "bea@example.com" }, auth: false })).status, 401);
  const first = (await call("/api/invites", { method: "POST", body: { email: "Bea@Example.com" } })).data;
  assert.match(first.token, /^[a-f0-9]{64}$/);
  // Inviting the same address again replaces the first link.
  const second = (await call("/api/invites", { method: "POST", body: { email: "bea@example.com" } })).data;
  const list = (await call("/api/invites")).data.invites;
  assert.deepEqual([list.length, list[0].email, list[0].expired, list[0].invited_by], [1, "bea@example.com", false, "Admin"]);
  assert.equal((await call(`/api/invite?token=${first.token}`, { auth: false })).status, 404);
  assert.deepEqual((await call(`/api/invite?token=${second.token}`, { auth: false })).data, { email: "bea@example.com", invited_by: "Admin", role: "member" });

  // The teammate opens the link, signed out, and chooses a name and password. The address comes from the invitation.
  assert.equal((await call("/api/invite/accept", { method: "POST", auth: false, body: { token: second.token, name: "Bea", password: "short" } })).data.error, "weak_password");
  const joined = await call("/api/invite/accept", { method: "POST", auth: false, body: { token: second.token, name: "Bea", email: "someone@else.com", password: "long enough" } });
  assert.equal(joined.data.user.email, "bea@example.com");
  cookie = joined.headers.get("set-cookie").split(";")[0];
  assert.equal((await call("/api/session")).data.user.name, "Bea");
  assert.equal((await call("/api/invite/accept", { method: "POST", auth: false, body: { token: second.token, name: "Eve", password: "long enough" } })).status, 404); // single use
  assert.equal((await call("/api/login", { method: "POST", auth: false, body: { email: "bea@example.com", password: "long enough" } })).status, 200);

  // Revoked and expired links stop working.
  cookie = admin;
  assert.equal((await call("/api/users")).data.users.length, 2);
  assert.equal((await call("/api/invites")).data.invites.length, 0);
  const carl = (await call("/api/invites", { method: "POST", body: { email: "carl@example.com" } })).data;
  const id = (await call("/api/invites")).data.invites[0].id;
  await call(`/api/invites/${id}`, { method: "DELETE" });
  assert.equal((await call(`/api/invite?token=${carl.token}`, { auth: false })).status, 404);
  const dora = (await call("/api/invites", { method: "POST", body: { email: "dora@example.com" } })).data;
  await env.DB.prepare("UPDATE invites SET expires = 1 WHERE email = 'dora@example.com'").run();
  assert.equal((await call("/api/invite/accept", { method: "POST", auth: false, body: { token: dora.token, name: "Dora", password: "long enough" } })).data.error, "bad_invite");
  assert.equal((await call("/api/invites")).data.invites[0].expired, true);
});

test("only admins manage the team", async () => {
  const admin = cookie;
  assert.equal((await call("/api/session")).data.user.role, "admin"); // the account that set the dashboard up
  const signIn = async (email) => (await call("/api/login", { method: "POST", auth: false, body: { email, password: "long enough" } })).headers.get("set-cookie").split(";")[0];
  const bea = await signIn("bea@example.com");
  cookie = bea;
  assert.equal((await call("/api/session")).data.user.role, "member"); // invited without a role
  const team = (await call("/api/users")).data;
  assert.deepEqual([team.admin, team.users.map((u) => u.role)], [false, ["admin", "member"]]);
  for (const [path, opts] of [["/api/invites", {}], ["/api/invites", { method: "POST", body: { email: "eve@example.com" } }], ["/api/invites/1", { method: "DELETE" }],
    ["/api/users/1", { method: "DELETE" }], ["/api/users/2", { method: "PATCH", body: { role: "admin" } }]]) {
    const res = await call(path, opts);
    assert.deepEqual([res.status, res.data.error], [403, "admin_only"], `${opts.method || "GET"} ${path}`);
  }
  assert.equal((await call("/api/users")).data.users.length, 2); // nobody was removed
  assert.equal((await call("/api/influencers")).status, 200); // a member still does everything else
  assert.equal((await call("/api/settings", { method: "PUT", body: { apple_pt: "42" } })).status, 200);

  cookie = admin;
  assert.equal((await call("/api/users/1", { method: "PATCH", body: { role: "member" } })).data.error, "cannot_change_own_role");
  assert.equal((await call("/api/users/2", { method: "PATCH", body: { role: "owner" } })).data.error, "bad_role");
  assert.equal((await call("/api/users/99", { method: "PATCH", body: { role: "admin" } })).status, 404);
  assert.equal((await call("/api/users/2", { method: "PATCH", body: { role: "admin" } })).status, 200);

  // Promoted, Bea can invite; an invitation carries the role the new person gets.
  cookie = bea;
  const eve = (await call("/api/invites", { method: "POST", body: { email: "eve@example.com", role: "admin" } })).data;
  assert.equal(eve.role, "admin");
  assert.equal((await call(`/api/invite?token=${eve.token}`, { auth: false })).data.role, "admin");
  const joined = await call("/api/invite/accept", { method: "POST", auth: false, body: { token: eve.token, name: "Eve", password: "long enough" } });
  assert.equal(joined.data.user.role, "admin");

  // Removed, Bea is signed out everywhere.
  cookie = admin;
  assert.equal((await call("/api/users/2", { method: "DELETE" })).status, 200);
  cookie = bea;
  assert.equal((await call("/api/users")).status, 401);
  cookie = admin;
  assert.deepEqual((await call("/api/users")).data.users.map((u) => [u.name, u.role]), [["Admin", "admin"], ["Eve", "admin"]]);
});

test("links, QR codes and previews use the short address when there is one", async () => {
  const { renderSVG } = await import("uqr");
  const qrOf = (link) => renderSVG(link, { border: 2, ecc: "M", blackColor: "#081A51" });
  const full = env;
  assert.equal((await call("/api/influencers", { method: "POST", body: { name: "Zoé", slug: "zoe", network: "tiktok" } })).status, 201);
  try {
    env = { ...full, LINK_HOST: "short.test" };
    assert.equal((await call("/api/session")).data.link_base, "https://short.test");
    assert.equal((await call("/api/session", { auth: false })).data.link_base, "https://short.test");
    assert.equal((await call("/qr/zoe.svg")).text, qrOf("https://short.test/zoe?s=qr"));
    assert.match((await call("/zoe", { ua: WHATSAPP })).text, /property="og:url" content="https:\/\/short\.test\/zoe"/);
    assert.equal(new URL((await call("/zoe", { ua: IPHONE })).headers.get("location")).searchParams.get("ct"), "zoe"); // the long address still works

    env = { ...full, LINK_HOST: "" };
    assert.equal((await call("/api/session")).data.link_base, HOST);
    assert.equal((await call("/qr/zoe.svg")).text, qrOf(`${HOST}/zoe?s=qr`));
  } finally {
    env = full;
  }
});

test("a link code can be shortened; the earlier link keeps working and counting", async () => {
  const made = (await call("/api/influencers", { method: "POST", body: { name: "Coach Hamond Chic", slug: "coach-hamond-chic" } })).data;
  const edit = (body) => call(`/api/influencers/${made.id}`, { method: "PATCH", body });
  assert.equal((await edit({ slug: "admin" })).data.error, "bad_slug");
  assert.equal((await edit({ slug: "zoe" })).data.error, "slug_taken");
  assert.deepEqual((await edit({ slug: "Hamond" })).data, { ok: true, slug: "hamond" });
  assert.equal((await edit({ name: "Coach Hamond" })).data.slug, "hamond"); // editing something else leaves the code alone

  const ct = async (path) => new URL((await call(path, { ua: IPHONE, ip: "41.202.9.1" })).headers.get("location")).searchParams.get("ct");
  assert.equal(await ct("/hamond"), "hamond");
  assert.equal(await ct("/coach-hamond-chic"), "hamond"); // the link already shared: same influencer, new campaign code
  const one = (await call(`/api/influencers/${made.id}?range=7`)).data;
  assert.equal(one.totals.clicks, 2);
  assert.deepEqual(one.influencer.old_slugs, ["coach-hamond-chic"]);

  // An earlier code stays reserved for its influencer, and an install that names it is still credited.
  assert.equal((await call("/api/influencers", { method: "POST", body: { name: "Other", slug: "coach-hamond-chic" } })).data.error, "slug_taken");
  const key = (await call("/api/settings")).data.app_key;
  const sent = await call("/api/v1/install", { method: "POST", auth: false, csrf: false, headers: { "x-app-key": key }, body: { platform: "android", device_id: "dev-old-code", referrer: "utm_source=influencer&utm_medium=link&utm_campaign=coach-hamond-chic" } });
  assert.deepEqual(sent.data, { attributed: true, influencer: "hamond", method: "referrer" });

  // Changing back swaps the two codes; deleting the influencer frees both.
  assert.equal((await edit({ slug: "coach-hamond-chic" })).data.slug, "coach-hamond-chic");
  assert.deepEqual((await call(`/api/influencers/${made.id}?range=7`)).data.influencer.old_slugs, ["hamond"]);
  await call(`/api/influencers/${made.id}`, { method: "DELETE" });
  assert.equal((await call("/api/influencers", { method: "POST", body: { name: "Other", slug: "hamond" } })).status, 201);
});
