// The dashboard API (cookie session) and the one endpoint the mobile app calls to report an install.
import { BY_CODE, DEFAULTS, NETWORKS, RESERVED, SLUG_RE, checkPassword, clientIp, dayOf, ensureSecret, fail, hashPassword, json, linkBase, randomHex, safeEqual, settingsFrom, sha, tzOf } from "./lib.js";

const COOKIE = "cfi_session";
const SESSION_DAYS = 30;
const INVITE_DAYS = 7;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const str = (v, max) => String(v ?? "").trim().slice(0, max);

export async function api(request, env, url, path) {
  const m = request.method;
  if (path === "/api/v1/install") return m === "POST" ? install(request, env) : fail(405, "method_not_allowed");
  // Browsers cannot add this header from another site without our permission, which stops cross-site requests.
  if (m !== "GET" && request.headers.get("x-cfi") !== "1") return fail(403, "forbidden");
  const body = m === "GET" ? {} : await request.json().catch(() => ({}));
  const db = env.DB;

  if (path === "/api/session" && m === "GET") {
    const user = await currentUser(request, env);
    if (user) return json({ user, link_base: linkBase(env, url) });
    const n = await db.prepare("SELECT COUNT(*) n FROM users").first();
    return json({ user: null, setup: n.n === 0, needs_code: !!env.SETUP_CODE, link_base: linkBase(env, url) });
  }
  if (path === "/api/setup" && m === "POST") {
    const n = await db.prepare("SELECT COUNT(*) n FROM users").first();
    if (n.n > 0) return fail(409, "already_set_up");
    if (env.SETUP_CODE && !safeEqual(await sha(str(body.code, 200)), await sha(env.SETUP_CODE))) return fail(403, "bad_code");
    const bad = checkAccount(body);
    if (bad) return fail(400, bad);
    const r = await db.prepare("INSERT INTO users (email, name, pass, role, created_at) VALUES (?,?,?,'admin',?)").bind(str(body.email, 200).toLowerCase(), str(body.name, 80), await hashPassword(body.password), now()).run();
    return startSession(env, r.meta.last_row_id);
  }
  if (path === "/api/login" && m === "POST") {
    const ipHash = (await sha(`login|${clientIp(request)}`)).slice(0, 24);
    const recent = await db.prepare("SELECT COUNT(*) n FROM login_attempts WHERE ip_hash = ? AND ts > ?").bind(ipHash, now() - 900).first();
    if (recent.n >= 10) return fail(429, "too_many_attempts");
    const user = await db.prepare("SELECT id, pass FROM users WHERE email = ?").bind(str(body.email, 200).toLowerCase()).first();
    if (!user || !(await checkPassword(String(body.password ?? ""), user.pass))) {
      await db.batch([db.prepare("INSERT INTO login_attempts (ip_hash, ts) VALUES (?,?)").bind(ipHash, now()), db.prepare("DELETE FROM login_attempts WHERE ts < ?").bind(now() - 86400)]);
      return fail(401, "bad_login");
    }
    return startSession(env, user.id);
  }

  // An invitation link: anyone holding the token may read who it is for and create that account, once.
  if (path === "/api/invite" && m === "GET") {
    const inv = await findInvite(env, url.searchParams.get("token"));
    return inv ? json({ email: inv.email, invited_by: inv.inviter, role: inv.role }) : fail(404, "bad_invite");
  }
  if (path === "/api/invite/accept" && m === "POST") {
    const inv = await findInvite(env, body.token);
    if (!inv) return fail(404, "bad_invite");
    const bad = checkAccount({ ...body, email: inv.email });
    if (bad) return fail(400, bad);
    // Deleting the invitation first makes the link single-use even if it is opened twice at once.
    const used = await db.prepare("DELETE FROM invites WHERE id = ?").bind(inv.id).run();
    if (!used.meta.changes) return fail(404, "bad_invite");
    if (await db.prepare("SELECT 1 FROM users WHERE email = ?").bind(inv.email).first()) return fail(409, "email_taken");
    const r = await db.prepare("INSERT INTO users (email, name, pass, role, created_at) VALUES (?,?,?,?,?)").bind(inv.email, str(body.name, 80), await hashPassword(body.password), roleOf(inv.role), now()).run();
    return startSession(env, r.meta.last_row_id);
  }

  const user = await currentUser(request, env);
  if (!user) return fail(401, "signed_out");

  if (path === "/api/logout" && m === "POST") {
    await db.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha(readCookie(request))).run();
    return json({ ok: true }, 200, { "set-cookie": `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0` });
  }
  if (path === "/api/overview" && m === "GET") return json(await stats(env, url, null));
  if (path === "/api/influencers" && m === "GET") return json({ influencers: await listInfluencers(env, rangeOf(url, env).since) });
  if (path === "/api/influencers" && m === "POST") {
    const slug = str(body.slug, 40).toLowerCase();
    const name = str(body.name, 80);
    if (!name) return fail(400, "name_required");
    if (!SLUG_RE.test(slug) || RESERVED.has(slug)) return fail(400, "bad_slug");
    if (await db.prepare(`SELECT 1 FROM influencers WHERE ${BY_CODE}`).bind(slug).first()) return fail(409, "slug_taken");
    const r = await db.prepare("INSERT INTO influencers (slug, name, network, handle, notes, created_at) VALUES (?,?,?,?,?,?)")
      .bind(slug, name, NETWORKS.includes(body.network) ? body.network : "other", str(body.handle, 80).replace(/^@+/, ""), str(body.notes, 500), now()).run();
    return json({ id: r.meta.last_row_id, slug }, 201);
  }

  const one = path.match(/^\/api\/influencers\/(\d+)(\/installs)?$/);
  if (one) {
    const id = Number(one[1]);
    const inf = await db.prepare("SELECT * FROM influencers WHERE id = ?").bind(id).first();
    if (!inf) return fail(404, "not_found");
    if (one[2]) {
      if (m !== "POST") return fail(405, "method_not_allowed");
      const count = Math.floor(Number(body.count));
      const day = str(body.day, 10) || today(env);
      if (!(count >= 1 && count <= 1000000)) return fail(400, "bad_count");
      if (!DAY_RE.test(day) || day > today(env) || Number.isNaN(Date.parse(day))) return fail(400, "bad_day");
      await db.prepare("INSERT INTO installs (influencer_id, ts, day, platform, method, count, note) VALUES (?,?,?,?,?,?,?)")
        .bind(id, now(), day, ["ios", "android"].includes(body.platform) ? body.platform : "unknown", "manual", count, str(body.note, 200)).run();
      return json({ ok: true }, 201);
    }
    if (m === "GET") {
      const data = await stats(env, url, id);
      const [recent, manual] = await db.batch([
        db.prepare("SELECT ts, os, dest, source, country, city FROM clicks WHERE influencer_id = ? ORDER BY ts DESC, id DESC LIMIT 10").bind(id),
        db.prepare("SELECT id, day, platform, count, note FROM installs WHERE influencer_id = ? AND method = 'manual' ORDER BY day DESC, id DESC LIMIT 100").bind(id),
      ]);
      const old = await db.prepare("SELECT slug FROM aliases WHERE influencer_id = ? ORDER BY created_at DESC").bind(id).all();
      return json({ influencer: { ...inf, old_slugs: old.results.map((a) => a.slug) }, ...data, recent: recent.results, manual: manual.results });
    }
    if (m === "PATCH") {
      const name = body.name === undefined ? inf.name : str(body.name, 80);
      if (!name) return fail(400, "name_required");
      // A new link code: the one already shared stays valid as an earlier code of the same influencer.
      const slug = body.slug === undefined ? inf.slug : str(body.slug, 40).toLowerCase();
      const recode = [];
      if (slug !== inf.slug) {
        if (!SLUG_RE.test(slug) || RESERVED.has(slug)) return fail(400, "bad_slug");
        const owner = await db.prepare(`SELECT id FROM influencers WHERE ${BY_CODE}`).bind(slug).first();
        if (owner && owner.id !== id) return fail(409, "slug_taken");
        recode.push(db.prepare("DELETE FROM aliases WHERE slug = ?").bind(slug), db.prepare("INSERT OR REPLACE INTO aliases (slug, influencer_id, created_at) VALUES (?,?,?)").bind(inf.slug, id, now()));
      }
      await db.batch([...recode, db.prepare("UPDATE influencers SET slug = ?, name = ?, network = ?, handle = ?, notes = ?, active = ? WHERE id = ?")
        .bind(slug, name, NETWORKS.includes(body.network) ? body.network : inf.network, body.handle === undefined ? inf.handle : str(body.handle, 80).replace(/^@+/, ""),
          body.notes === undefined ? inf.notes : str(body.notes, 500), body.active === undefined ? inf.active : body.active ? 1 : 0, id)]);
      return json({ ok: true, slug });
    }
    if (m === "DELETE") {
      await db.batch([db.prepare("DELETE FROM clicks WHERE influencer_id = ?").bind(id), db.prepare("DELETE FROM installs WHERE influencer_id = ?").bind(id), db.prepare("DELETE FROM aliases WHERE influencer_id = ?").bind(id), db.prepare("DELETE FROM influencers WHERE id = ?").bind(id)]);
      return json({ ok: true });
    }
  }
  const inst = path.match(/^\/api\/installs\/(\d+)$/);
  if (inst && m === "DELETE") {
    await db.prepare("DELETE FROM installs WHERE id = ? AND method = 'manual'").bind(Number(inst[1])).run();
    return json({ ok: true });
  }

  if (path === "/api/settings" && m === "GET") return json(await settingsView(env));
  if (path === "/api/settings" && m === "PUT") {
    const put = [];
    for (const key of ["ios_url", "android_url"]) {
      if (body[key] === undefined) continue;
      let u = null;
      try { u = new URL(str(body[key], 400)); } catch { /* not a link */ }
      if (!u || u.protocol !== "https:") return fail(400, "bad_url");
      put.push([key, u.toString()]);
    }
    if (body.apple_pt !== undefined) {
      const pt = str(body.apple_pt, 20);
      if (pt && !/^\d+$/.test(pt)) return fail(400, "bad_pt");
      put.push(["apple_pt", pt]);
    }
    if (put.length) await db.batch(put.map(([k, v]) => db.prepare("INSERT INTO settings (key, value) VALUES (?1, ?2) ON CONFLICT(key) DO UPDATE SET value = ?2").bind(k, v)));
    return json(await settingsView(env));
  }
  if (path === "/api/settings/app-key" && m === "POST") {
    await db.prepare("INSERT INTO settings (key, value) VALUES ('app_key', ?1) ON CONFLICT(key) DO UPDATE SET value = ?1").bind(randomHex(20)).run();
    return json(await settingsView(env));
  }

  // The team: everyone sees who is in it; only admins invite, revoke, remove and change roles.
  const admin = user.role === "admin";
  if (path === "/api/users" && m === "GET") return json({ users: (await db.prepare("SELECT id, email, name, role, created_at FROM users ORDER BY id").all()).results, me: user.id, admin });
  if ((path === "/api/users" || path.startsWith("/api/users/") || path === "/api/invites" || path.startsWith("/api/invites/")) && !admin) return fail(403, "admin_only");
  if (path === "/api/invites" && m === "GET") {
    const rows = await db.prepare("SELECT v.id, v.email, v.role, v.created_at, v.expires, u.name invited_by FROM invites v LEFT JOIN users u ON u.id = v.invited_by ORDER BY v.id DESC").all();
    return json({ invites: rows.results.map((v) => ({ ...v, expired: v.expires <= now() })) });
  }
  if (path === "/api/invites" && m === "POST") {
    const email = str(body.email, 200).toLowerCase();
    if (!EMAIL_RE.test(email)) return fail(400, "bad_email");
    if (await db.prepare("SELECT 1 FROM users WHERE email = ?").bind(email).first()) return fail(409, "email_taken");
    // Inviting the same address again replaces the earlier link.
    const token = randomHex(32), expires = now() + INVITE_DAYS * 86400, role = roleOf(body.role);
    await db.batch([db.prepare("DELETE FROM invites WHERE email = ?").bind(email), db.prepare("INSERT INTO invites (email, token_hash, invited_by, created_at, expires, role) VALUES (?,?,?,?,?,?)").bind(email, await sha(token), user.id, now(), expires, role)]);
    return json({ email, role, token, expires, days: INVITE_DAYS }, 201);
  }
  const inv = path.match(/^\/api\/invites\/(\d+)$/);
  if (inv && m === "DELETE") {
    await db.prepare("DELETE FROM invites WHERE id = ?").bind(Number(inv[1])).run();
    return json({ ok: true });
  }
  const usr = path.match(/^\/api\/users\/(\d+)$/);
  if (usr && m === "PATCH") {
    // Nobody changes their own role, so the team can never be left without an admin.
    const id = Number(usr[1]);
    if (id === user.id) return fail(400, "cannot_change_own_role");
    if (!["admin", "member"].includes(body.role)) return fail(400, "bad_role");
    const done = await db.prepare("UPDATE users SET role = ? WHERE id = ?").bind(body.role, id).run();
    return done.meta.changes ? json({ ok: true }) : fail(404, "not_found");
  }
  if (usr && m === "DELETE") {
    const id = Number(usr[1]);
    if (id === user.id) return fail(400, "cannot_remove_yourself");
    await db.batch([db.prepare("DELETE FROM sessions WHERE user_id = ?").bind(id), db.prepare("DELETE FROM users WHERE id = ?").bind(id)]);
    return json({ ok: true });
  }
  if (path === "/api/password" && m === "POST") {
    const row = await db.prepare("SELECT pass FROM users WHERE id = ?").bind(user.id).first();
    if (!(await checkPassword(String(body.current ?? ""), row.pass))) return fail(400, "bad_current");
    if (String(body.password ?? "").length < 8) return fail(400, "weak_password");
    const keep = await sha(readCookie(request));
    await db.batch([db.prepare("UPDATE users SET pass = ? WHERE id = ?").bind(await hashPassword(body.password), user.id), db.prepare("DELETE FROM sessions WHERE user_id = ? AND token_hash <> ?").bind(user.id, keep)]);
    return json({ ok: true });
  }
  return fail(404, "not_found");
}

const now = () => Math.floor(Date.now() / 1000);
const roleOf = (role) => (role === "admin" ? "admin" : "member");
const today = (env) => dayOf(Date.now(), tzOf(env));

function checkAccount(body) {
  if (!EMAIL_RE.test(str(body.email, 200))) return "bad_email";
  if (!str(body.name, 80)) return "name_required";
  if (String(body.password ?? "").length < 8) return "weak_password";
  return "";
}

async function findInvite(env, token) {
  if (!/^[a-f0-9]{64}$/.test(String(token ?? ""))) return null;
  return env.DB.prepare("SELECT v.id, v.email, v.role, u.name inviter FROM invites v LEFT JOIN users u ON u.id = v.invited_by WHERE v.token_hash = ? AND v.expires > ?").bind(await sha(token), now()).first();
}
function readCookie(request) {
  const m = (request.headers.get("cookie") || "").match(new RegExp(`(?:^|;\\s*)${COOKIE}=([a-f0-9]{64})`));
  return m ? m[1] : "";
}
async function currentUser(request, env) {
  const token = readCookie(request);
  if (!token) return null;
  return env.DB.prepare("SELECT u.id, u.email, u.name, u.role FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires > ?").bind(await sha(token), now()).first();
}
async function startSession(env, userId) {
  const token = randomHex(32);
  await env.DB.batch([
    env.DB.prepare("DELETE FROM sessions WHERE expires < ?").bind(now()),
    env.DB.prepare("INSERT INTO sessions (token_hash, user_id, expires) VALUES (?,?,?)").bind(await sha(token), userId, now() + SESSION_DAYS * 86400),
  ]);
  const user = await env.DB.prepare("SELECT id, email, name, role FROM users WHERE id = ?").bind(userId).first();
  return json({ user }, 200, { "set-cookie": `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}` });
}

async function settingsView(env) {
  const s = settingsFrom((await env.DB.prepare("SELECT key, value FROM settings").all()).results);
  const reported = await env.DB.prepare("SELECT COALESCE(SUM(count), 0) n FROM installs WHERE method <> 'manual'").first();
  return { ios_url: s.ios_url, android_url: s.android_url, apple_pt: s.apple_pt, app_key: s.app_key || (await ensureSecret(env, "app_key")), app_installs: reported.n, defaults: DEFAULTS, timezone: tzOf(env) };
}

// ---------- statistics ----------
function rangeOf(url, env) {
  const tz = tzOf(env), ms = Date.now(), r = url.searchParams.get("range");
  if (r === "all") return { key: "all", days: null, since: "0000-00-00", prev: null, today: dayOf(ms, tz) };
  const n = [7, 30, 90].includes(Number(r)) ? Number(r) : 30;
  return { key: String(n), days: n, since: dayOf(ms - (n - 1) * 864e5, tz), prev: dayOf(ms - (2 * n - 1) * 864e5, tz), today: dayOf(ms, tz) };
}

function listInfluencers(env, since) {
  return env.DB.prepare(`SELECT i.id, i.slug, i.name, i.network, i.handle, i.notes, i.active, i.created_at,
      COALESCE(c.clicks, 0) clicks, COALESCE(c.uniques, 0) uniques, COALESCE(c.ios, 0) ios, COALESCE(c.android, 0) android, c.last_click, COALESCE(n.downloads, 0) downloads
    FROM influencers i
    LEFT JOIN (SELECT influencer_id, COUNT(*) clicks, COUNT(DISTINCT visitor) uniques, SUM(os = 'ios') ios, SUM(os = 'android') android, MAX(ts) last_click FROM clicks WHERE day >= ?1 GROUP BY influencer_id) c ON c.influencer_id = i.id
    LEFT JOIN (SELECT influencer_id, SUM(count) downloads FROM installs WHERE day >= ?1 GROUP BY influencer_id) n ON n.influencer_id = i.id
    ORDER BY clicks DESC, downloads DESC, i.created_at DESC`).bind(since).all().then((r) => r.results);
}

// Totals, the previous period for comparison, the series for the chart, and the breakdowns; for everyone or one influencer.
async function stats(env, url, id) {
  const db = env.DB, r = rangeOf(url, env);
  const who = id ? " AND influencer_id = ?2" : "";
  const bind = (sql, ...a) => db.prepare(sql).bind(...(id ? [a[0], id, ...a.slice(1)] : a));
  const totalsSql = (extra) => `SELECT COUNT(*) clicks, COUNT(DISTINCT visitor) uniques, COALESCE(SUM(os = 'ios'), 0) ios, COALESCE(SUM(os = 'android'), 0) android, COALESCE(SUM(os = 'other'), 0) other FROM clicks WHERE day >= ?1${who}${extra}`;
  const dlSql = (extra) => `SELECT COALESCE(SUM(count), 0) downloads, COALESCE(SUM(CASE WHEN platform = 'ios' THEN count END), 0) ios, COALESCE(SUM(CASE WHEN platform = 'android' THEN count END), 0) android, COALESCE(SUM(CASE WHEN method = 'manual' THEN count END), 0) manual FROM installs WHERE day >= ?1${who}${extra}`;
  const first = await bind(`SELECT MIN(day) d FROM clicks WHERE day >= ?1${who}`, r.since).first();
  // A long history is drawn by month so the chart stays readable.
  const start = r.days ? r.since : first.d || r.today;
  const bucket = (Date.parse(r.today) - Date.parse(start)) / 864e5 > 92 ? "month" : "day";
  const d = bucket === "month" ? "substr(day, 1, 7)" : "day";
  const prevArg = id ? "?3" : "?2";
  const stmts = [
    bind(totalsSql(""), r.since),
    bind(dlSql(""), r.since),
    bind(`SELECT ${d} d, SUM(os = 'ios') ios, SUM(os = 'android') android, SUM(os = 'other') other FROM clicks WHERE day >= ?1${who} GROUP BY d ORDER BY d`, r.since),
    bind(`SELECT ${d} d, SUM(count) n FROM installs WHERE day >= ?1${who} GROUP BY d ORDER BY d`, r.since),
    bind(`SELECT source k, COUNT(*) n FROM clicks WHERE day >= ?1${who} GROUP BY source ORDER BY n DESC LIMIT 8`, r.since),
    bind(`SELECT COALESCE(country, '') k, COUNT(*) n FROM clicks WHERE day >= ?1${who} GROUP BY k ORDER BY n DESC LIMIT 8`, r.since),
  ];
  if (r.prev) stmts.push(bind(totalsSql(` AND day < ${prevArg}`), r.prev, r.since), bind(dlSql(` AND day < ${prevArg}`), r.prev, r.since));
  const res = (await db.batch(stmts)).map((x) => x.results);
  const out = {
    range: { key: r.key, days: r.days, since: start, today: r.today, bucket },
    totals: { ...res[0][0], downloads: res[1][0].downloads, downloads_ios: res[1][0].ios, downloads_android: res[1][0].android, downloads_manual: res[1][0].manual },
    previous: r.prev ? { ...res[6][0], downloads: res[7][0].downloads } : null,
    series: res[2], downloads_series: res[3], sources: res[4], countries: res[5],
  };
  if (!id) out.influencers = await listInfluencers(env, r.since);
  return out;
}

// ---------- installs reported by the mobile app ----------
// POST /api/v1/install  { platform: "android" | "ios", device_id, referrer?, code? }   header X-App-Key
// Android sends the Play install referrer, which names the influencer. iOS has no such thing, so an iPhone install is
// credited to the most recent click from the same network address in the last 48 hours (a best guess).
async function install(request, env) {
  const db = env.DB;
  const s = settingsFrom((await db.prepare("SELECT key, value FROM settings").all()).results);
  const key = request.headers.get("x-app-key") || (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!s.app_key || !safeEqual(await sha(key), await sha(s.app_key))) return fail(401, "bad_key");
  const body = await request.json().catch(() => ({}));
  const platform = ["ios", "android"].includes(body.platform) ? body.platform : "unknown";
  const deviceId = str(body.device_id, 100);
  if (!deviceId) return fail(400, "device_id_required");
  const done = await db.prepare("SELECT i.slug FROM installs n JOIN influencers i ON i.id = n.influencer_id WHERE n.device_id = ?").bind(deviceId).first();
  if (done) return json({ attributed: true, influencer: done.slug, duplicate: true });

  let slug = str(body.code, 40).toLowerCase(), method = "code";
  if (!slug && body.referrer) {
    const q = new URLSearchParams(String(body.referrer).slice(0, 500));
    if (q.get("utm_source") === "influencer") { slug = str(q.get("utm_campaign"), 40).toLowerCase(); method = "referrer"; }
  }
  let inf = slug ? await db.prepare(`SELECT id, slug FROM influencers WHERE ${BY_CODE}`).bind(slug).first() : null;
  if (!inf && s.salt) {
    const ipHash = (await sha(`${s.salt}|${clientIp(request)}`)).slice(0, 24);
    const os = platform === "unknown" ? "%" : platform;
    inf = await db.prepare("SELECT i.id, i.slug FROM clicks c JOIN influencers i ON i.id = c.influencer_id WHERE c.ip_hash = ? AND c.ts > ? AND c.os LIKE ? ORDER BY c.ts DESC LIMIT 1").bind(ipHash, now() - 48 * 3600, os).first();
    method = "match";
  }
  if (!inf) return json({ attributed: false });
  await db.prepare("INSERT OR IGNORE INTO installs (influencer_id, ts, day, platform, method, count, device_id) VALUES (?,?,?,?,?,1,?)").bind(inf.id, now(), today(env), platform, method, deviceId).run();
  return json({ attributed: true, influencer: inf.slug, method });
}
