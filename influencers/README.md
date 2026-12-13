# Confiance influencer links

One short link per influencer, at `https://confiance-influencers.pages.dev/<code>`. A follower who opens it on an
iPhone goes to the App Store, on an Android phone to Google Play; a computer gets a download page with both buttons
and a QR code. Every real click is counted, and the dashboard at `/admin` shows clicks, unique visitors, devices,
sources, countries and downloads per influencer.

| Path | What |
|---|---|
| `src/worker.js` | The link redirector, the QR code endpoint, and routing to the files and the API. |
| `src/api.js` | Dashboard API (cookie session) and `POST /api/v1/install` for the mobile app. |
| `src/landing.js` | The public download page. |
| `public/` | The dashboard (`admin/index.html`, `assets/app.js`, `assets/app.css`) and the brand files. |
| `migrations/` | The D1 schema. |
| `test/` | `npm test`: sign-in, links, counting and downloads against a throwaway local database. |

## What counts as a click
A click is a person opening the link. Link previews (WhatsApp, iMessage, Facebook…), crawlers, prefetches and `HEAD`
requests get the page but are not counted. Unique visitors are counted with a salted hash of the address and browser;
no address is stored. A paused influencer's link still opens the stores, without counting.

## Downloads
Downloads happen in the stores, so a link cannot see them. Three sources, from least to most setup:
1. **Google Play Console**: Android links carry `referrer=utm_source=influencer&utm_campaign=<code>`.
2. **App Store Connect**: iPhone links carry `ct=<code>`, plus `pt=<provider id>` once it is entered in Settings.
3. **The app itself**: on first launch it calls `POST /api/v1/install` with the header `X-App-Key` (shown in Settings)
   and `{ "platform": "android", "device_id": "...", "referrer": "<Play Install Referrer>" }` or
   `{ "platform": "ios", "device_id": "..." }`. Android is exact. iOS has no referrer, so the install is credited to the
   latest iPhone click from the same network address in the last 48 hours: an estimate.

Figures from the store consoles can also be typed in by hand on an influencer's page.

## Run and deploy
```bash
cd influencers
npm ci
npm test
npx wrangler d1 migrations apply confiance-influencers --local   # once, for the local database
npm run dev          # http://127.0.0.1:8788/admin
npm run deploy       # needs CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID
```
The Pages project is `confiance-influencers`, bound to the D1 database of the same name (`wrangler.toml`). New
migrations: `npm run migrate` (the token needs D1 edit rights). The first account is created at `/admin` and asks for
the `SETUP_CODE` secret of the Pages project.

## Team
Teammates are invited from Settings: enter their address and you get a one-time link (valid 7 days) to send them by
WhatsApp, e-mail or any other way. They open it and choose their own name and password. The dashboard sends no e-mail
itself.

There are two roles. **Admins** invite people, renew or revoke invitations, remove members and change roles.
**Members** do everything else (influencers, statistics, store links). The account that set the dashboard up is an
admin, an invitation says which role the new person gets, and nobody can change their own role, so there is always at
least one admin.
