// The public download page, shown to computers, link previews and anyone opening the bare address.
import { esc } from "./lib.js";

const TEXT = {
  fr: { title: "Téléchargez l'application Confiance", sub: "La mobilité en toute sérénité. Commandez votre VTC en quelques secondes.", by: "Recommandé par", ios: "Télécharger pour iPhone", ios2: "App Store", and: "Télécharger pour Android", and2: "Google Play", qr: "Sur ordinateur ? Scannez ce code avec votre téléphone.", desc: "Téléchargez Confiance, l'application VTC premium : la mobilité en toute sérénité." },
  en: { title: "Get the Confiance app", sub: "Peace of mind on every ride. Book your driver in seconds.", by: "Recommended by", ios: "Download for iPhone", ios2: "App Store", and: "Download for Android", and2: "Google Play", qr: "On a computer? Scan this code with your phone.", desc: "Download Confiance, the premium ride app: peace of mind on every ride." },
};

export function landingPage({ lang, origin, slug, name, stores }) {
  const t = TEXT[lang] || TEXT.fr;
  const here = `${origin}/${slug}`;
  const qr = slug ? `${origin}/qr/${slug}.svg` : "";
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Confiance · ${esc(t.title)}</title>
<meta name="description" content="${esc(t.desc)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Confiance">
<meta property="og:title" content="Confiance · ${esc(t.title)}">
<meta property="og:description" content="${esc(t.desc)}">
<meta property="og:url" content="${esc(here)}">
<meta property="og:image" content="${origin}/assets/og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="robots" content="noindex">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<style>
@font-face{font-family:Inter;font-style:normal;font-weight:100 900;font-display:swap;src:url(/assets/inter-latin.woff2) format("woff2")}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;font:16px/1.5 Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#101828;background:radial-gradient(1100px 620px at 12% -10%,#1d3a9e 0%,transparent 60%),linear-gradient(160deg,#081a51 0%,#050f33 100%);-webkit-font-smoothing:antialiased}
main{width:min(440px,100%);background:#fff;border-radius:24px;padding:40px 32px 32px;text-align:center;box-shadow:0 30px 60px -20px rgba(0,0,0,.45)}
.logo{width:190px;height:auto;display:block;margin:0 auto 24px}
h1{font-size:24px;line-height:1.2;letter-spacing:-.02em;margin:0 0 10px;color:#081a51}
p{margin:0;color:#475467}
.by{display:inline-block;margin:0 0 18px;padding:5px 12px;border-radius:999px;background:#eaeffb;color:#081a51;font-size:13px;font-weight:600}
.btns{display:grid;gap:12px;margin-top:28px}
a.btn{display:flex;align-items:center;gap:14px;padding:14px 18px;border-radius:14px;background:#081a51;color:#fff;text-decoration:none;text-align:left;transition:background .15s,transform .15s}
a.btn:hover{background:#12307e;transform:translateY(-1px)}
a.btn:focus-visible{outline:3px solid #7b97f5;outline-offset:2px}
a.btn svg{width:26px;height:26px;flex:none}
a.btn small{display:block;font-size:12px;color:#b6c3f2;line-height:1.2}
a.btn b{display:block;font-size:16px;font-weight:600;line-height:1.3}
.qr{display:none;margin-top:28px;padding-top:24px;border-top:1px solid #e4e7ec}
.qr img{width:148px;height:148px;display:block;margin:0 auto 10px}
.qr p{font-size:13.5px}
@media (hover:hover) and (min-width:700px){.qr{display:block}}
</style>
</head>
<body>
<main>
<img class="logo" src="/assets/logo.svg" alt="Confiance, la mobilité en toute sérénité" width="190" height="137">
${name ? `<span class="by">${esc(t.by)} ${esc(name)}</span>` : ""}
<h1>${esc(t.title)}</h1>
<p>${esc(t.sub)}</p>
<div class="btns">
<a class="btn" href="${esc(stores.ios)}" rel="noopener"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6.5" y="2.5" width="11" height="19" rx="2.6"/><path d="M10.5 5.5h3M12 10v6m-2.5-2.5L12 16l2.5-2.5"/></svg><span><small>${esc(t.ios2)}</small><b>${esc(t.ios)}</b></span></a>
<a class="btn" href="${esc(stores.android)}" rel="noopener"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 4.6v14.8a1 1 0 0 0 1.5.9l12.4-7.4a1 1 0 0 0 0-1.8L7.5 3.7a1 1 0 0 0-1.5.9Z"/></svg><span><small>${esc(t.and2)}</small><b>${esc(t.and)}</b></span></a>
</div>
${qr ? `<div class="qr"><img src="${esc(qr)}" alt="QR code" width="148" height="148"><p>${esc(t.qr)}</p></div>` : ""}
</main>
</body>
</html>
`;
}
