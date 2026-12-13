// Confiance influencer dashboard: sign-in, overview, influencers, one influencer, settings. No framework, no build.

// ---------- words ----------
const T = {
  en: {
    app: "Influencers", nav_overview: "Overview", nav_influencers: "Influencers", nav_settings: "Settings", sign_out: "Sign out", loading: "Loading…",
    login_title: "Sign in", login_sub: "Manage influencer links and see what they bring in.", email: "Email", password: "Password", sign_in: "Sign in",
    setup_title: "Create the first account", setup_sub: "This account manages the dashboard. You can add teammates afterwards.", your_name: "Your name", setup_code: "Setup code", setup_code_hint: "The one-time code you were given when the dashboard was installed.", create_account: "Create account", password_hint: "At least 8 characters.",
    art_title: "Every influencer, every click, in one place.", art_sub: "Create a link for each influencer. It sends iPhones to the App Store and Android phones to Google Play, and counts everything on the way.",
    art_1: "One short link per influencer", art_2: "Clicks, unique visitors and devices", art_3: "Downloads credited to each influencer",
    range_7: "7 days", range_30: "30 days", range_90: "90 days", range_all: "All time",
    overview_sub: "All influencer links together.", clicks: "Clicks", uniques: "Unique visitors", downloads: "Downloads", rate: "Download rate", rate_hint: "Downloads ÷ unique visitors",
    vs_prev: "vs previous {n} days", no_prev: "No earlier data to compare",
    clicks_per_day: "Clicks per day", clicks_per_month: "Clicks per month", chart: "Chart", table: "Table", total: "Total", date: "Date", month: "Month",
    iphone: "iPhone", android: "Android", other_device: "Computer & other", no_clicks: "No clicks in this period yet",
    devices: "Devices", sources: "Where clicks come from", countries: "Countries", nothing_yet: "Nothing to show yet.",
    src_direct: "Direct or unknown", src_qr: "QR code", src_instagram: "Instagram", src_tiktok: "TikTok", src_facebook: "Facebook", src_youtube: "YouTube", src_snapchat: "Snapchat", src_x: "X (Twitter)", src_whatsapp: "WhatsApp", src_telegram: "Telegram", src_linkedin: "LinkedIn", src_google: "Google", unknown: "Unknown",
    top: "Top influencers", view_all: "View all", influencer: "Influencer", link: "Link", status: "Status", active: "Active", paused: "Paused",
    inf_sub: "One link per influencer. Share the link; the dashboard does the counting.", new_inf: "New influencer", search: "Search by name, handle or link", export_csv: "Export CSV",
    empty_title: "No influencers yet", empty_text: "Create a link for your first influencer and share it with them.", no_match: "No influencer matches this search.",
    copy_link: "Copy link", copied: "Link copied", qr_code: "QR code", open: "Open", edit: "Edit", pause: "Pause", resume: "Resume", delete: "Delete", save: "Save", cancel: "Cancel", add: "Add", close: "Close",
    name: "Name", name_ph: "e.g. Aminata Diallo", network: "Main network", handle: "Handle", handle_ph: "username, without @", code: "Link code", code_hint: "Letters, numbers and dashes. The shorter the better.", code_hint_edit: "You can shorten the code. The link already shared keeps working and keeps counting for this influencer.", old_links: "Earlier links, still working:", notes: "Notes", notes_ph: "Campaign, agreement, dates…",
    net_instagram: "Instagram", net_tiktok: "TikTok", net_facebook: "Facebook", net_youtube: "YouTube", net_snapchat: "Snapchat", net_x: "X (Twitter)", net_whatsapp: "WhatsApp", net_other: "Other",
    create: "Create link", created: "Influencer created", saved: "Saved", deleted: "Deleted", edit_inf: "Edit influencer",
    delete_title: "Delete {name}?", delete_text: "The link stops being counted and all its clicks and downloads are erased. This cannot be undone.",
    paused_note: "This link is paused: it still opens the stores, but new clicks are not counted.",
    qr_text: "Scans are counted as clicks from “QR code”.", png: "Download PNG", svg: "Download SVG",
    back: "All influencers", last_click: "Last click", never: "never", since: "Added {date}",
    dl_title: "Downloads", dl_app: "Reported by the app", dl_manual: "Entered by hand", dl_add: "Add downloads by hand", dl_add_hint: "Use the figures from App Store Connect or Google Play Console for this influencer's campaign.",
    dl_count: "Number", dl_platform: "Store", dl_any: "Not specified", dl_note: "Note", dl_added: "Downloads added", dl_none: "No hand-entered downloads.", day: "Day",
    recent: "Latest clicks", when: "When", device: "Device", source: "From", place: "Place", to_store: "sent to store", to_page: "download page",
    set_sub: "Store links, download counting and who can sign in.", stores: "Store links", ios_url: "App Store link", android_url: "Google Play link",
    apple_pt: "Apple provider ID (optional)", apple_pt_hint: "A number from App Store Connect (campaign link generator, “pt” value). With it, App Analytics in App Store Connect lists each influencer as a campaign, with its downloads.",
    counting: "Counting downloads", counting_1: "A click happens on our link, so this dashboard always counts it. A download happens inside the App Store or Google Play, where the dashboard cannot see. There are two ways to get the number.",
    counting_none: "So far the app has not reported any download: the Downloads column only shows the figures you enter by hand.", counting_some: "The app has reported {n} downloads so far.",
    m1_title: "1. By hand, from the stores", m1_tag: "Works today", m1_text: "Every link we send to a store carries the influencer's code as its “campaign”. The stores then show installs per campaign. Read the figure there and enter it on the influencer's page, under “Add downloads by hand”.",
    m1_a: "Android: Google Play Console, acquisition reports, by campaign (UTM). Nothing to set up.", m1_b: "iPhone: App Store Connect, App Analytics, Campaigns. Needs the Apple provider ID in the Store links tab, and Apple only lists a campaign once it has a few downloads.",
    m2_title: "2. Automatically, by the app", m2_tag: "Needs an app update", m2_text: "The first time it is opened, the app sends this dashboard a short message: “I have just been installed”. The dashboard works out which influencer's link it came from and adds 1 to their downloads. Nobody enters anything.",
    m2_a: "Android: exact. Google Play hands the app the influencer's code.", m2_b: "iPhone: an estimate. Apple hands over nothing, so the install goes to the last iPhone click from the same internet connection in the previous 48 hours.",
    key_what: "The app key is the password the app attaches to that message, so nobody else can send fake downloads. Give it, with the note below, to your app developer. Regenerate it only if it leaks.",
    app_key: "App key", regenerate: "Regenerate", regen_confirm: "Regenerate the key? The app must be updated with the new key before it can report downloads again.", copy: "Copy", key_copied: "Copied",
    dev_note: "For the app developer",
    team: "Team", remove: "Remove", you: "you", user_removed: "Teammate removed", remove_user: "Remove {name}?", remove_user_text: "They will no longer be able to sign in.",
    change_password: "Change your password", current_password: "Current password", new_password: "New password", password_changed: "Password changed",
    err_bad_login: "Wrong email or password.", err_too_many_attempts: "Too many attempts. Try again in 15 minutes.", err_bad_code: "This setup code is not right.", err_bad_email: "Enter a valid email address.", err_name_required: "Enter a name.", err_weak_password: "Use at least 8 characters.",
    err_bad_slug: "Use 2 to 40 letters, numbers or dashes for the link code.", err_slug_taken: "This link code is already used.", err_bad_url: "Enter a full link starting with https://", err_bad_pt: "The provider ID is a number.", err_bad_count: "Enter a number of downloads.", err_bad_day: "Choose a day that is not in the future.",
    err_email_taken: "This email already has an account.", err_bad_current: "The current password is not right.", err_already_set_up: "An account already exists. Sign in instead.", err_generic: "Something went wrong. Try again.",
  },
  fr: {
    app: "Influenceurs", nav_overview: "Vue d'ensemble", nav_influencers: "Influenceurs", nav_settings: "Réglages", sign_out: "Déconnexion", loading: "Chargement…",
    login_title: "Connexion", login_sub: "Gérez les liens des influenceurs et suivez leurs résultats.", email: "E-mail", password: "Mot de passe", sign_in: "Se connecter",
    setup_title: "Créer le premier compte", setup_sub: "Ce compte gère le tableau de bord. Vous pourrez ajouter des collègues ensuite.", your_name: "Votre nom", setup_code: "Code d'installation", setup_code_hint: "Le code à usage unique reçu à l'installation du tableau de bord.", create_account: "Créer le compte", password_hint: "Au moins 8 caractères.",
    art_title: "Chaque influenceur, chaque clic, au même endroit.", art_sub: "Créez un lien par influenceur. Il envoie les iPhone vers l'App Store et les Android vers Google Play, et compte tout au passage.",
    art_1: "Un lien court par influenceur", art_2: "Clics, visiteurs uniques et appareils", art_3: "Téléchargements attribués à chaque influenceur",
    range_7: "7 jours", range_30: "30 jours", range_90: "90 jours", range_all: "Tout",
    overview_sub: "Tous les liens d'influenceurs réunis.", clicks: "Clics", uniques: "Visiteurs uniques", downloads: "Téléchargements", rate: "Taux de téléchargement", rate_hint: "Téléchargements ÷ visiteurs uniques",
    vs_prev: "par rapport aux {n} jours précédents", no_prev: "Pas de données antérieures à comparer",
    clicks_per_day: "Clics par jour", clicks_per_month: "Clics par mois", chart: "Graphique", table: "Tableau", total: "Total", date: "Date", month: "Mois",
    iphone: "iPhone", android: "Android", other_device: "Ordinateur et autres", no_clicks: "Aucun clic sur cette période pour l'instant",
    devices: "Appareils", sources: "D'où viennent les clics", countries: "Pays", nothing_yet: "Rien à afficher pour l'instant.",
    src_direct: "Direct ou inconnu", src_qr: "QR code", src_instagram: "Instagram", src_tiktok: "TikTok", src_facebook: "Facebook", src_youtube: "YouTube", src_snapchat: "Snapchat", src_x: "X (Twitter)", src_whatsapp: "WhatsApp", src_telegram: "Telegram", src_linkedin: "LinkedIn", src_google: "Google", unknown: "Inconnu",
    top: "Meilleurs influenceurs", view_all: "Tout voir", influencer: "Influenceur", link: "Lien", status: "Statut", active: "Actif", paused: "En pause",
    inf_sub: "Un lien par influenceur. Partagez le lien ; le tableau de bord compte.", new_inf: "Nouvel influenceur", search: "Rechercher par nom, pseudo ou lien", export_csv: "Exporter en CSV",
    empty_title: "Aucun influenceur pour l'instant", empty_text: "Créez un lien pour votre premier influenceur et partagez-le avec lui.", no_match: "Aucun influenceur ne correspond à cette recherche.",
    copy_link: "Copier le lien", copied: "Lien copié", qr_code: "QR code", open: "Ouvrir", edit: "Modifier", pause: "Mettre en pause", resume: "Réactiver", delete: "Supprimer", save: "Enregistrer", cancel: "Annuler", add: "Ajouter", close: "Fermer",
    name: "Nom", name_ph: "ex. Aminata Diallo", network: "Réseau principal", handle: "Pseudo", handle_ph: "nom d'utilisateur, sans @", code: "Code du lien", code_hint: "Lettres, chiffres et tirets. Plus c'est court, mieux c'est.", code_hint_edit: "Vous pouvez raccourcir le code. Le lien déjà partagé continue de fonctionner et de compter pour cet influenceur.", old_links: "Anciens liens, toujours valables :", notes: "Notes", notes_ph: "Campagne, accord, dates…",
    net_instagram: "Instagram", net_tiktok: "TikTok", net_facebook: "Facebook", net_youtube: "YouTube", net_snapchat: "Snapchat", net_x: "X (Twitter)", net_whatsapp: "WhatsApp", net_other: "Autre",
    create: "Créer le lien", created: "Influenceur créé", saved: "Enregistré", deleted: "Supprimé", edit_inf: "Modifier l'influenceur",
    delete_title: "Supprimer {name} ?", delete_text: "Le lien ne sera plus compté et tous ses clics et téléchargements seront effacés. Cette action est définitive.",
    paused_note: "Ce lien est en pause : il ouvre toujours les stores, mais les nouveaux clics ne sont pas comptés.",
    qr_text: "Les scans sont comptés comme des clics venant de « QR code ».", png: "Télécharger en PNG", svg: "Télécharger en SVG",
    back: "Tous les influenceurs", last_click: "Dernier clic", never: "jamais", since: "Ajouté le {date}",
    dl_title: "Téléchargements", dl_app: "Signalés par l'application", dl_manual: "Saisis à la main", dl_add: "Ajouter des téléchargements à la main", dl_add_hint: "Reprenez les chiffres d'App Store Connect ou de Google Play Console pour la campagne de cet influenceur.",
    dl_count: "Nombre", dl_platform: "Store", dl_any: "Non précisé", dl_note: "Note", dl_added: "Téléchargements ajoutés", dl_none: "Aucun téléchargement saisi à la main.", day: "Jour",
    recent: "Derniers clics", when: "Quand", device: "Appareil", source: "Depuis", place: "Lieu", to_store: "envoyé vers le store", to_page: "page de téléchargement",
    set_sub: "Liens des stores, comptage des téléchargements et accès.", stores: "Liens des stores", ios_url: "Lien App Store", android_url: "Lien Google Play",
    apple_pt: "Identifiant fournisseur Apple (facultatif)", apple_pt_hint: "Un nombre fourni par App Store Connect (générateur de liens de campagne, valeur « pt »). Avec lui, App Analytics dans App Store Connect présente chaque influenceur comme une campagne, avec ses téléchargements.",
    counting: "Comptage des téléchargements", counting_1: "Un clic se passe sur notre lien : ce tableau de bord le compte toujours. Un téléchargement se passe dans l'App Store ou Google Play, là où le tableau de bord ne voit rien. Il y a deux façons d'obtenir le chiffre.",
    counting_none: "Pour l'instant, l'application n'a signalé aucun téléchargement : la colonne Téléchargements n'affiche que les chiffres saisis à la main.", counting_some: "L'application a signalé {n} téléchargements jusqu'ici.",
    m1_title: "1. À la main, depuis les stores", m1_tag: "Disponible aujourd'hui", m1_text: "Chaque lien envoyé vers un store porte le code de l'influenceur comme « campagne ». Les stores affichent ensuite les installations par campagne. Relevez le chiffre là-bas et saisissez-le sur la fiche de l'influenceur, dans « Ajouter des téléchargements à la main ».",
    m1_a: "Android : Google Play Console, rapports d'acquisition, par campagne (UTM). Rien à configurer.", m1_b: "iPhone : App Store Connect, App Analytics, Campagnes. Il faut l'identifiant fournisseur Apple dans l'onglet Stores, et Apple n'affiche une campagne qu'à partir de quelques téléchargements.",
    m2_title: "2. Automatiquement, par l'application", m2_tag: "Demande une mise à jour de l'application", m2_text: "À sa première ouverture, l'application envoie à ce tableau de bord un court message : « je viens d'être installée ». Le tableau de bord retrouve le lien d'influenceur d'où elle vient et ajoute 1 à ses téléchargements. Personne ne saisit rien.",
    m2_a: "Android : exact. Google Play remet à l'application le code de l'influenceur.", m2_b: "iPhone : une estimation. Apple ne transmet rien ; l'installation est donc attribuée au dernier clic iPhone venu de la même connexion internet dans les 48 heures précédentes.",
    key_what: "La clé de l'application est le mot de passe que l'application joint à ce message, pour que personne d'autre ne puisse envoyer de faux téléchargements. Donnez-la, avec la note ci-dessous, au développeur de l'application. Ne la régénérez que si elle a fuité.",
    app_key: "Clé de l'application", regenerate: "Régénérer", regen_confirm: "Régénérer la clé ? L'application devra être mise à jour avec la nouvelle clé pour signaler à nouveau les téléchargements.", copy: "Copier", key_copied: "Copié",
    dev_note: "Pour le développeur de l'application",
    team: "Équipe", remove: "Retirer", you: "vous", user_removed: "Collègue retiré", remove_user: "Retirer {name} ?", remove_user_text: "Cette personne ne pourra plus se connecter.",
    change_password: "Changer votre mot de passe", current_password: "Mot de passe actuel", new_password: "Nouveau mot de passe", password_changed: "Mot de passe modifié",
    err_bad_login: "E-mail ou mot de passe incorrect.", err_too_many_attempts: "Trop de tentatives. Réessayez dans 15 minutes.", err_bad_code: "Ce code d'installation n'est pas le bon.", err_bad_email: "Saisissez une adresse e-mail valide.", err_name_required: "Saisissez un nom.", err_weak_password: "Utilisez au moins 8 caractères.",
    err_bad_slug: "Utilisez 2 à 40 lettres, chiffres ou tirets pour le code du lien.", err_slug_taken: "Ce code de lien est déjà utilisé.", err_bad_url: "Saisissez un lien complet commençant par https://", err_bad_pt: "L'identifiant fournisseur est un nombre.", err_bad_count: "Saisissez un nombre de téléchargements.", err_bad_day: "Choisissez un jour qui n'est pas dans le futur.",
    err_email_taken: "Cet e-mail a déjà un compte.", err_bad_current: "Le mot de passe actuel n'est pas le bon.", err_already_set_up: "Un compte existe déjà. Connectez-vous.", err_generic: "Une erreur s'est produite. Réessayez.",
  },
};
let lang = localStorage.getItem("cfi-lang") || ((navigator.language || "fr").toLowerCase().startsWith("en") ? "en" : "fr");
const t = (k, v = {}) => (T[lang][k] ?? T.en[k] ?? k).replace(/\{(\w+)\}/g, (_, n) => v[n] ?? "");
const NETWORKS = ["instagram", "tiktok", "facebook", "youtube", "snapchat", "x", "whatsapp", "other"];
const SERIES = [{ key: "ios", label: "iphone", color: "var(--s-ios)" }, { key: "android", label: "android", color: "var(--s-android)" }, { key: "other", label: "other_device", color: "var(--s-other)" }];

// ---------- small tools ----------
const state = { user: null, linkBase: location.origin, range: localStorage.getItem("cfi-range") || "30" };
const root = document.getElementById("root");
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  let value;
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === false || v == null) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "class") el.className = v;
    else if (k === "value") value = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat(Infinity)) if (kid != null && kid !== false) el.append(kid);
  if (value !== undefined) el.value = value;
  return el;
}
const NS = "http://www.w3.org/2000/svg";
function s(tag, attrs, ...kids) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs || {})) el.setAttribute(k, v);
  el.append(...kids);
  return el;
}
const ICONS = {
  chart: "M4 20V10M10 20V4M16 20v-7M22 20H2", users: "M16 20v-1.5a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4V20M9.5 10.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM21 20v-1.5a4 4 0 0 0-3-3.85M15.5 3.65a3.5 3.5 0 0 1 0 6.7",
  settings: "M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M16 4v4M10 10v4M18 16v4", copy: "M9 9h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V10a1 1 0 0 1 1-1ZM16 5V4a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h1",
  plus: "M12 5v14M5 12h14", qr: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM18 14h2M14 18v2", edit: "M4 20h4L19 9l-4-4L4 16v4ZM13.5 6.5l4 4",
  trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5", pause: "M9 5v14M15 5v14", play: "M7 5v14l11-7Z", external: "M14 4h6v6M20 4l-9 9M18 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h6",
  download: "M12 4v11M7 11l5 5 5-5M5 20h14", up: "M12 19V5M6 11l6-6 6 6", down: "M12 5v14M6 13l6 6 6-6", logout: "M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 16l-4-4 4-4M6 12h10",
  check: "M5 12.5l4.5 4.5L19 7.5", x: "M6 6l12 12M18 6 6 18", back: "M19 12H5M11 6l-6 6 6 6", globe: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9s1.3-6.4 3.800-9Z",
};
const icon = (name) => s("svg", { class: "i", viewBox: "0 0 24 24", "aria-hidden": "true" }, s("path", { d: ICONS[name] }));
const loc = () => ((navigator.language || "").toLowerCase().startsWith(lang) ? navigator.language : lang);
const nf = (n) => new Intl.NumberFormat(loc()).format(n ?? 0);
const pct = (a, b) => (b > 0 ? new Intl.NumberFormat(loc(), { style: "percent", maximumFractionDigits: 1 }).format(a / b) : "–");
const dateOf = (key) => new Date(`${key}${key.length === 7 ? "-01" : ""}T00:00:00Z`);
const fmtDay = (key, opts) => new Intl.DateTimeFormat(loc(), { timeZone: "UTC", ...opts }).format(dateOf(key));
const fmtTime = (ts) => new Intl.DateTimeFormat(loc(), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(ts * 1000));
// Links are shown and copied with the short address the server names, whichever address the dashboard is open on.
const linkHost = () => state.linkBase.replace(/^https?:\/\//, "");
const linkOf = (slug) => `${state.linkBase}/${slug}`;
const shortLink = (slug) => `${linkHost()}/${slug}`;
const sourceName = (k) => T[lang][`src_${k}`] || k;
function countryName(code) {
  if (!code) return t("unknown");
  try { return new Intl.DisplayNames([lang], { type: "region" }).of(code) || code; } catch { return code; }
}
function toast(text, bad) {
  const el = h("div", { class: `toast${bad ? " bad" : ""}` }, icon(bad ? "x" : "check"), text);
  document.getElementById("toasts").append(el);
  setTimeout(() => el.remove(), 3200);
}
async function api(path, method = "GET", body) {
  const res = await fetch(`/api${path}`, { method, credentials: "same-origin", headers: method === "GET" ? {} : { "content-type": "application/json", "x-cfi": "1" }, body: body === undefined ? undefined : JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && data.error === "signed_out") { state.user = null; boot(); throw new Error("signed_out"); }
  if (!res.ok) throw Object.assign(new Error(data.error || "generic"), { code: data.error || "generic" });
  return data;
}
const errText = (e) => T[lang][`err_${e.code}`] || t("err_generic");
const copy = (text, msg) => navigator.clipboard.writeText(text).then(() => toast(msg), () => toast(t("err_generic"), true));
function save(blob, name) {
  const a = h("a", { href: URL.createObjectURL(blob), download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
const field = (label, input, hint) => h("label", { class: "field" }, label, input, hint && h("span", { class: "hint" }, hint));
function dialog(title, body, footer) {
  const d = h("dialog", {}, h("header", {}, h("h2", {}, title), h("button", { class: "btn ghost icon", type: "button", "aria-label": t("close"), onclick: () => d.close() }, icon("x"))), h("div", { class: "body" }, body), h("footer", {}, footer));
  d.addEventListener("close", () => d.remove());
  document.body.append(d);
  d.showModal();
  return d;
}
// A form in a dialog: runs the action, shows its error under the fields, closes when it worked.
function formDialog(title, fields, submitLabel, action, danger) {
  const error = h("div", { class: "error", role: "alert" });
  const submit = h("button", { class: `btn ${danger ? "danger" : "primary"}`, type: "submit" }, submitLabel);
  const form = h("form", { class: "formgrid", onsubmit: async (e) => {
    e.preventDefault(); submit.disabled = true; error.textContent = "";
    try { await action(); d.close(); } catch (err) { error.textContent = errText(err); submit.disabled = false; }
  } }, fields, error);
  submit.setAttribute("form", (form.id = `f${Date.now()}`));
  const d = dialog(title, form, [h("button", { class: "btn", type: "button", onclick: () => d.close() }, t("cancel")), submit]);
  return d;
}
const confirmDialog = (title, text, label, action) => formDialog(title, h("p", { class: "muted", style: "margin:0" }, text), label, action, true);

// ---------- chart: stacked columns, one per day (or month) ----------
// The axis: steps of 1, 2 or 5 (times a power of ten), four or five lines.
function axis(v) {
  const p = 10 ** Math.floor(Math.log10(Math.max(v, 1) / 5 || 1));
  const step = Math.max(1, [1, 2, 5, 10].map((m) => m * p).find((x) => x >= v / 5));
  return { step, max: Math.max(step === 1 ? 4 : 0, Math.ceil(v / step) * step) };
}
function fillSeries(range, rows) {
  const have = new Map(rows.map((r) => [r.d, r])), keys = [];
  if (range.bucket === "month") {
    let [y, m] = range.since.slice(0, 7).split("-").map(Number);
    for (const end = range.today.slice(0, 7); ; m === 12 ? (m = 1, y++) : m++) {
      const key = `${y}-${String(m).padStart(2, "0")}`;
      keys.push(key);
      if (key >= end) break;
    }
  } else {
    for (let ms = Date.parse(range.since), end = Date.parse(range.today); ms <= end; ms += 864e5) keys.push(new Date(ms).toISOString().slice(0, 10));
  }
  const month = range.bucket === "month";
  return keys.map((key) => ({ key, v: have.get(key) || { ios: 0, android: 0, other: 0 },
    label: fmtDay(key, month ? { month: "short", year: "2-digit" } : { day: "numeric", month: "short" }),
    title: fmtDay(key, month ? { month: "long", year: "numeric" } : { weekday: "short", day: "numeric", month: "long", year: "numeric" }) }));
}
function drawChart(host, rows) {
  host.replaceChildren();
  const W = Math.max(320, host.clientWidth), H = 250, m = { t: 10, r: 10, b: 28, l: 44 };
  const pw = W - m.l - m.r, ph = H - m.t - m.b, n = rows.length, band = pw / n;
  const totals = rows.map((r) => SERIES.reduce((a, x) => a + r.v[x.key], 0));
  const { step, max } = axis(Math.max(...totals, 1));
  const y = (v) => m.t + ph - (v / max) * ph;
  const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", tabindex: "0", "aria-label": `${t("clicks")}: ${nf(totals.reduce((a, b) => a + b, 0))}` });
  for (let v = 0; v <= max; v += step) {
    svg.append(s("line", { class: "gridline", x1: m.l, x2: W - m.r, y1: y(v), y2: y(v) }));
    const tick = s("text", { class: "tick", x: m.l - 8, y: y(v) + 4, "text-anchor": "end" });
    tick.textContent = max >= 10000 ? new Intl.NumberFormat(loc(), { notation: "compact" }).format(v) : nf(v);
    svg.append(tick);
  }
  const bw = Math.min(24, Math.max(2, band * 0.66)), every = Math.ceil(58 / band), bands = [];
  rows.forEach((r, i) => {
    const x0 = m.l + i * band, x = x0 + (band - bw) / 2;
    bands.push(svg.appendChild(s("rect", { class: "band", x: x0, y: m.t, width: band, height: ph })));
    const parts = SERIES.filter((x) => r.v[x.key] > 0);
    let base = 0;
    parts.forEach((part, j) => {
      const top = y(base + r.v[part.key]), bottom = y(base), last = j === parts.length - 1;
      base += r.v[part.key];
      const gap = last || bottom - top < 4 ? 0 : 2; // 2px of surface between stacked segments
      const hh = Math.max(1, bottom - top - gap), yy = bottom - hh, rr = last ? Math.min(4, bw / 2, hh) : 0;
      svg.append(s("path", { fill: part.color, d: `M${x},${bottom}V${yy + rr}a${rr},${rr} 0 0 1 ${rr},${-rr}H${x + bw - rr}a${rr},${rr} 0 0 1 ${rr},${rr}V${bottom}Z` }));
    });
    if ((n - 1 - i) % every === 0) {
      const lab = s("text", { class: "tick", x: Math.min(W - m.r - 14, Math.max(m.l + 14, x0 + band / 2)), y: H - 8, "text-anchor": "middle" });
      lab.textContent = r.label;
      svg.append(lab);
    }
  });
  const tip = h("div", { class: "tip" });
  let at = -1;
  const show = (i) => {
    if (i === at) return;
    bands[at]?.classList.remove("on");
    at = i;
    if (i < 0) return tip.classList.remove("on");
    bands[i].classList.add("on");
    tip.replaceChildren(h("div", { class: "t" }, rows[i].title),
      ...SERIES.map((x) => h("div", { class: "r" }, h("i", { style: `background:${x.color}` }), h("span", {}, t(x.label)), h("b", {}, nf(rows[i].v[x.key])))),
      h("div", { class: "r tot" }, h("span", {}, t("total")), h("b", {}, nf(totals[i]))));
    tip.classList.add("on");
    const scale = host.clientWidth / W, cx = (m.l + (i + 0.5) * band) * scale, tw = tip.offsetWidth;
    tip.style.left = `${cx + 14 + tw > host.clientWidth ? Math.max(0, cx - 14 - tw) : cx + 14}px`;
    tip.style.top = "8px";
  };
  svg.addEventListener("pointermove", (e) => {
    const box = svg.getBoundingClientRect(), px = ((e.clientX - box.left) / box.width) * W;
    show(px < m.l || px > W - m.r ? -1 : Math.min(n - 1, Math.floor((px - m.l) / band)));
  });
  svg.addEventListener("pointerleave", () => show(-1));
  svg.addEventListener("blur", () => show(-1));
  svg.addEventListener("focus", () => at < 0 && show(n - 1));
  svg.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") show(Math.max(0, at - 1)); else if (e.key === "ArrowRight") show(Math.min(n - 1, at + 1)); else return;
    e.preventDefault();
  });
  host.append(svg, tip);
  if (!totals.some(Boolean)) host.append(h("div", { class: "chart-empty" }, t("no_clicks")));
}
function chartCard(data) {
  const rows = fillSeries(data.range, data.series);
  const month = data.range.bucket === "month";
  const chart = h("div", { class: "chart" });
  const table = h("div", { class: "datatable tablewrap", hidden: true }, h("table", {},
    h("thead", {}, h("tr", {}, h("th", {}, t(month ? "month" : "date")), SERIES.map((x) => h("th", { class: "r" }, t(x.label))), h("th", { class: "r" }, t("total")))),
    h("tbody", {}, [...rows].reverse().map((r) => h("tr", {}, h("td", {}, r.title), SERIES.map((x) => h("td", { class: "r" }, nf(r.v[x.key]))), h("td", { class: "r" }, h("b", {}, nf(SERIES.reduce((a, x) => a + r.v[x.key], 0)))))))));
  const modes = ["chart", "table"].map((k) => h("button", { type: "button", "aria-pressed": String(k === "chart"), onclick: () => {
    modes.forEach((b, i) => b.setAttribute("aria-pressed", String((i === 0) === (k === "chart"))));
    chart.hidden = k !== "chart"; table.hidden = k === "chart";
    if (k === "chart") drawChart(chart, rows);
  } }, t(k)));
  const card = h("section", { class: "card" },
    h("header", {}, h("h2", {}, t(month ? "clicks_per_month" : "clicks_per_day")), h("div", { class: "legend" }, SERIES.map((x) => h("span", {}, h("i", { style: `background:${x.color}` }), t(x.label)))), h("div", { class: "seg right" }, modes)),
    h("div", { class: "body" }, chart, table));
  let w = 0;
  new ResizeObserver(() => { if (!chart.hidden && chart.clientWidth && chart.clientWidth !== w) { w = chart.clientWidth; drawChart(chart, rows); } }).observe(chart);
  return card;
}
// A ranked list with thin bars: one colour for a magnitude, the series colours for devices.
function barList(title, items) {
  const max = Math.max(1, ...items.map((x) => x.n)), sum = items.reduce((a, x) => a + x.n, 0);
  return h("section", { class: "card" }, h("header", {}, h("h2", {}, title)), h("div", { class: "body" },
    sum === 0 ? h("p", { class: "muted", style: "margin:0" }, t("nothing_yet")) : h("div", { class: "bars" }, items.filter((x) => x.n > 0 || x.keep).map((x) => h("div", { class: "b" },
      h("div", { class: "row" }, h("span", { class: "k" }, x.name), h("span", { class: "v" }, h("b", {}, nf(x.n)), h("span", {}, pct(x.n, sum)))),
      h("div", { class: "track" }, h("div", { class: "fill", style: `width:${(x.n / max) * 100}%;background:${x.color || "var(--s-single)"}` })))))));
}
const breakdowns = (data) => h("div", { class: "grid three" },
  barList(t("devices"), SERIES.map((x) => ({ name: t(x.label), n: data.totals[x.key], color: x.color, keep: true }))),
  barList(t("sources"), data.sources.map((x) => ({ name: sourceName(x.k), n: x.n }))),
  barList(t("countries"), data.countries.map((x) => ({ name: countryName(x.k), n: x.n }))));

function kpi(label, value, cur, prev, hint) {
  let delta = h("div", { class: "delta" });
  if (prev !== undefined && state.range !== "all") {
    if (prev > 0) {
      const d = (cur - prev) / prev, up = d >= 0;
      delta = h("div", { class: "delta" }, h("b", { class: up ? "up" : "down" }, icon(up ? "up" : "down"), new Intl.NumberFormat(loc(), { style: "percent", maximumFractionDigits: 0 }).format(Math.abs(d))), t("vs_prev", { n: state.range }));
    } else delta = h("div", { class: "delta" }, t("no_prev"));
  } else if (hint) delta = h("div", { class: "delta" }, hint);
  return h("div", { class: "card kpi" }, h("div", { class: "lbl" }, label), h("div", { class: "val" }, value), delta);
}
const kpis = (data) => {
  const c = data.totals, p = data.previous || {};
  return h("div", { class: "grid kpis" },
    kpi(t("clicks"), nf(c.clicks), c.clicks, p.clicks), kpi(t("uniques"), nf(c.uniques), c.uniques, p.uniques),
    kpi(t("downloads"), nf(c.downloads), c.downloads, p.downloads), kpi(t("rate"), pct(c.downloads, c.uniques), 0, undefined, t("rate_hint")));
};
const rangePicker = () => h("div", { class: "seg right", role: "group" }, ["7", "30", "90", "all"].map((k) => h("button", { type: "button", "aria-pressed": String(state.range === k), onclick: () => { state.range = k; localStorage.setItem("cfi-range", k); render(); } }, t(`range_${k}`))));
const who = (i) => h("div", { class: "row" }, h("div", { class: "avatar" }, (i.name[0] || "?").toUpperCase()), h("div", { class: "grow" }, h("div", { class: "name" }, i.name), h("div", { class: "sub" }, [t(`net_${i.network}`), i.handle && `@${i.handle}`].filter(Boolean).join(" · "))));
const statusBadge = (i) => h("span", { class: `badge ${i.active ? "ok" : "paused"}` }, t(i.active ? "active" : "paused"));

// ---------- influencer dialogs ----------
// The code suggested for a new link: the first name, plus the next word while that is under 4 letters ("dj-arafat").
const shortCode = (text) => { const w = slugify(text).split("-").filter(Boolean); let c = w.shift() || ""; while (c.length < 4 && w.length) c += `-${w.shift()}`; return c; };
const slugify = (text) => text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
function influencerDialog(existing) {
  const e = existing || {};
  const name = h("input", { required: true, maxlength: 80, placeholder: t("name_ph"), value: e.name || "", autocomplete: "off" });
  const network = h("select", { value: e.network || "instagram" }, NETWORKS.map((k) => h("option", { value: k }, t(`net_${k}`))));
  const handle = h("input", { maxlength: 80, placeholder: t("handle_ph"), value: e.handle || "", autocomplete: "off" });
  const slug = h("input", { required: true, maxlength: 40, value: e.slug || "", pattern: "[a-zA-Z0-9][a-zA-Z0-9\\-]{0,38}[a-zA-Z0-9]", autocomplete: "off", autocapitalize: "none", spellcheck: "false" });
  const notes = h("textarea", { maxlength: 500, placeholder: t("notes_ph"), value: e.notes || "" });
  let touched = false;
  slug.addEventListener("input", () => { touched = true; });
  name.addEventListener("input", () => { if (!existing && !touched) slug.value = shortCode(name.value); });
  formDialog(existing ? t("edit_inf") : t("new_inf"), [
    field(t("name"), name), h("div", { class: "two" }, field(t("network"), network), field(t("handle"), handle)),
    field(t("code"), h("div", { class: "inputgroup" }, h("span", {}, `${linkHost()}/`), slug), t(existing ? "code_hint_edit" : "code_hint")), field(t("notes"), notes),
  ], t(existing ? "save" : "create"), async () => {
    const body = { name: name.value, network: network.value, handle: handle.value, notes: notes.value, slug: slug.value.toLowerCase() };
    if (existing) { await api(`/influencers/${e.id}`, "PATCH", body); toast(t("saved")); render(); return; }
    const made = await api("/influencers", "POST", body);
    toast(t("created"));
    location.hash = `#/influencers/${made.id}`;
  });
  name.focus();
}
function qrDialog(i) {
  const get = async (type) => {
    const svg = await (await fetch(`/qr/${i.slug}.svg`)).text(), file = `confiance-${i.slug}-qr`;
    if (type === "svg") return save(new Blob([svg], { type: "image/svg+xml" }), `${file}.svg`);
    const img = new Image();
    img.src = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    await img.decode();
    const c = h("canvas", { width: 1200, height: 1200 });
    c.getContext("2d").drawImage(img, 0, 0, 1200, 1200);
    c.toBlob((b) => save(b, `${file}.png`), "image/png");
  };
  dialog(`${t("qr_code")} · ${i.name}`, h("div", { class: "qrbox" }, h("img", { src: `/qr/${i.slug}.svg`, alt: `${t("qr_code")} ${shortLink(i.slug)}` }), h("b", {}, shortLink(i.slug)), h("p", { class: "muted sm", style: "margin:0;text-align:center" }, t("qr_text"))),
    [h("button", { class: "btn", type: "button", onclick: () => get("svg") }, icon("download"), t("svg")), h("button", { class: "btn primary", type: "button", onclick: () => get("png") }, icon("download"), t("png"))]);
}
const linkActions = (i, stop) => [
  h("button", { class: "btn ghost icon", type: "button", title: t("copy_link"), "aria-label": t("copy_link"), onclick: (e) => { stop && e.stopPropagation(); copy(linkOf(i.slug), t("copied")); } }, icon("copy")),
  h("button", { class: "btn ghost icon", type: "button", title: t("qr_code"), "aria-label": t("qr_code"), onclick: (e) => { stop && e.stopPropagation(); qrDialog(i); } }, icon("qr")),
];
const emptyCard = () => h("div", { class: "card empty" }, h("h3", {}, t("empty_title")), h("p", { style: "margin:0" }, t("empty_text")), h("button", { class: "btn primary", type: "button", onclick: () => influencerDialog() }, icon("plus"), t("new_inf")));

// ---------- views ----------
async function viewOverview() {
  const d = await api(`/overview?range=${state.range}`);
  const head = h("div", { class: "head" }, h("div", {}, h("h1", {}, t("nav_overview")), h("p", {}, t("overview_sub"))), rangePicker());
  if (!d.influencers.length) return [head, emptyCard()];
  const top = h("section", { class: "card" }, h("header", {}, h("h2", {}, t("top")), h("a", { class: "right", href: "#/influencers" }, t("view_all"))), h("div", { class: "tablewrap" }, h("table", {},
    h("thead", {}, h("tr", {}, h("th", {}, t("influencer")), h("th", { class: "r" }, t("clicks")), h("th", { class: "r" }, t("uniques")), h("th", { class: "r" }, t("downloads")), h("th", { class: "r" }, t("rate")))),
    h("tbody", {}, d.influencers.slice(0, 5).map((i) => h("tr", { class: "click", onclick: () => { location.hash = `#/influencers/${i.id}`; } },
      h("td", {}, who(i)), h("td", { class: "r" }, nf(i.clicks)), h("td", { class: "r" }, nf(i.uniques)), h("td", { class: "r" }, nf(i.downloads)), h("td", { class: "r" }, pct(i.downloads, i.uniques))))))));
  return [head, h("div", { class: "stack" }, kpis(d), chartCard(d), breakdowns(d), top)];
}

const sort = { key: "clicks", dir: -1 };
async function viewInfluencers() {
  const { influencers: all } = await api(`/influencers?range=${state.range}`);
  const head = h("div", { class: "head" }, h("div", {}, h("h1", {}, t("nav_influencers")), h("p", {}, t("inf_sub"))), rangePicker());
  if (!all.length) return [head, emptyCard()];
  const search = h("input", { type: "search", placeholder: t("search"), "aria-label": t("search"), style: "max-width:340px" });
  const body = h("tbody");
  const cols = [["name", "influencer"], ["slug", "link"], ["clicks", "clicks", 1], ["uniques", "uniques", 1], ["downloads", "downloads", 1], ["rate", "rate", 1], ["active", "status"]];
  const heads = cols.map(([key, label, num]) => h("th", { class: num ? "r" : "" }, h("button", { type: "button", onclick: () => { sort.dir = sort.key === key ? -sort.dir : num ? -1 : 1; sort.key = key; draw(); } }, t(label))));
  const val = (i, key) => (key === "rate" ? (i.uniques ? i.downloads / i.uniques : -1) : key === "name" || key === "slug" ? i[key].toLowerCase() : i[key]);
  function draw() {
    const q = search.value.trim().toLowerCase();
    const rows = all.filter((i) => !q || `${i.name} ${i.handle} ${i.slug}`.toLowerCase().includes(q)).sort((a, b) => (val(a, sort.key) < val(b, sort.key) ? -1 : val(a, sort.key) > val(b, sort.key) ? 1 : 0) * sort.dir);
    heads.forEach((th, n) => (cols[n][0] === sort.key ? th.setAttribute("aria-sort", sort.dir > 0 ? "ascending" : "descending") : th.removeAttribute("aria-sort")));
    body.replaceChildren(...(rows.length ? rows.map((i) => h("tr", { class: "click", onclick: () => { location.hash = `#/influencers/${i.id}`; } },
      h("td", {}, who(i)), h("td", {}, h("div", { class: "row", style: "gap:2px" }, h("span", { class: "muted" }, `/${i.slug}`), linkActions(i, true))),
      h("td", { class: "r" }, nf(i.clicks)), h("td", { class: "r" }, nf(i.uniques)), h("td", { class: "r" }, nf(i.downloads)), h("td", { class: "r" }, pct(i.downloads, i.uniques)), h("td", {}, statusBadge(i))))
      : [h("tr", {}, h("td", { colspan: cols.length, class: "muted", style: "text-align:center;padding:32px" }, t("no_match")))]));
  }
  search.addEventListener("input", draw);
  draw();
  const exportCsv = () => {
    const cell = (v) => { const x = String(v ?? ""); return `"${(/^[=+\-@]/.test(x) ? `'${x}` : x).replace(/"/g, '""')}"`; };
    const lines = [[t("name"), t("network"), t("handle"), t("link"), t("status"), t("clicks"), t("uniques"), `${t("clicks")} ${t("iphone")}`, `${t("clicks")} ${t("android")}`, t("downloads")],
      ...all.map((i) => [i.name, t(`net_${i.network}`), i.handle, linkOf(i.slug), t(i.active ? "active" : "paused"), i.clicks, i.uniques, i.ios, i.android, i.downloads])];
    save(new Blob(["﻿", lines.map((l) => l.map(cell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" }), `confiance-influencers-${state.range}.csv`);
  };
  return [head, h("section", { class: "card" },
    h("header", { style: "padding-bottom:4px" }, search, h("button", { class: "btn right", type: "button", onclick: exportCsv }, icon("download"), t("export_csv")), h("button", { class: "btn primary", type: "button", onclick: () => influencerDialog() }, icon("plus"), t("new_inf"))),
    h("div", { class: "tablewrap" }, h("table", {}, h("thead", {}, h("tr", {}, heads)), body)))];
}

async function viewInfluencer(id) {
  const d = await api(`/influencers/${id}?range=${state.range}`), i = d.influencer;
  const setActive = async (active) => { await api(`/influencers/${id}`, "PATCH", { active }); toast(t("saved")); render(); };
  const head = h("section", { class: "card" }, h("div", { class: "body row wrap", style: "padding-top:20px;gap:16px" },
    h("div", { class: "avatar big" }, (i.name[0] || "?").toUpperCase()),
    h("div", { class: "grow" }, h("div", { class: "row wrap" }, h("h1", { style: "font-size:22px" }, i.name), statusBadge(i)),
      h("div", { class: "muted" }, [t(`net_${i.network}`), i.handle && `@${i.handle}`, t("since", { date: new Intl.DateTimeFormat(loc(), { dateStyle: "medium" }).format(new Date(i.created_at * 1000)) })].filter(Boolean).join(" · ")),
      i.notes && h("div", { class: "muted sm", style: "margin-top:4px;white-space:pre-wrap" }, i.notes)),
    h("div", { class: "row wrap" },
      h("button", { class: "btn", type: "button", onclick: () => influencerDialog(i) }, icon("edit"), t("edit")),
      h("button", { class: "btn", type: "button", onclick: () => setActive(!i.active) }, icon(i.active ? "pause" : "play"), t(i.active ? "pause" : "resume")),
      h("button", { class: "btn danger", type: "button", onclick: () => confirmDialog(t("delete_title", { name: i.name }), t("delete_text"), t("delete"), async () => { await api(`/influencers/${id}`, "DELETE"); toast(t("deleted")); location.hash = "#/influencers"; }) }, icon("trash"), t("delete")))),
    h("div", { class: "body row wrap", style: "padding-top:0" },
      h("div", { class: "linkbox grow" }, h("span", {}, shortLink(i.slug)), h("span", { class: "right row", style: "gap:0" }, linkActions(i), h("a", { class: "btn ghost icon", href: linkOf(i.slug), target: "_blank", rel: "noopener", title: t("open"), "aria-label": t("open") }, icon("external")))),
      rangePicker()),
    i.old_slugs?.length > 0 && h("div", { class: "body muted sm", style: "padding-top:0" }, `${t("old_links")} ${i.old_slugs.map(shortLink).join(", ")}`),
    !i.active && h("div", { class: "body", style: "padding-top:0" }, h("div", { class: "note" }, t("paused_note"))));

  const day = h("input", { type: "date", value: d.range.today, max: d.range.today, required: true });
  const count = h("input", { type: "number", min: 1, step: 1, required: true, placeholder: "0", inputmode: "numeric" });
  const platform = h("select", {}, [["unknown", t("dl_any")], ["ios", "App Store"], ["android", "Google Play"]].map(([v, l]) => h("option", { value: v }, l)));
  const note = h("input", { maxlength: 200 });
  const err = h("div", { class: "error", role: "alert" });
  const addForm = h("form", { class: "formgrid", onsubmit: async (e) => {
    e.preventDefault(); err.textContent = "";
    try { await api(`/influencers/${id}/installs`, "POST", { day: day.value, count: Number(count.value), platform: platform.value, note: note.value }); toast(t("dl_added")); render(); } catch (x) { err.textContent = errText(x); }
  } }, h("div", { class: "two" }, field(t("day"), day), field(t("dl_count"), count)), h("div", { class: "two" }, field(t("dl_platform"), platform), field(t("dl_note"), note)), h("div", { class: "row" }, h("button", { class: "btn primary", type: "submit" }, icon("plus"), t("add")), err));
  const tt = d.totals;
  const downloads = h("section", { class: "card" }, h("header", {}, h("h2", {}, t("dl_title"))), h("div", { class: "body grid", style: "grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:24px" },
    h("div", { class: "stack" },
      h("div", { class: "bars" }, [[t("dl_app"), tt.downloads - tt.downloads_manual], [t("dl_manual"), tt.downloads_manual]].map(([k, n]) => h("div", { class: "b" }, h("div", { class: "row" }, h("span", { class: "k" }, k), h("span", { class: "v" }, h("b", {}, nf(n)))), h("div", { class: "track" }, h("div", { class: "fill", style: `width:${tt.downloads ? (n / tt.downloads) * 100 : 0}%;background:var(--s-single)` }))))),
      d.manual.length ? h("div", { class: "tablewrap", style: "border:1px solid var(--border);border-radius:var(--radius-sm)" }, h("table", {}, h("thead", {}, h("tr", {}, h("th", {}, t("day")), h("th", {}, t("dl_platform")), h("th", { class: "r" }, t("dl_count")), h("th", {}))),
        h("tbody", {}, d.manual.map((x) => h("tr", {}, h("td", {}, fmtDay(x.day, { dateStyle: "medium" }), x.note && h("div", { class: "sub" }, x.note)), h("td", {}, x.platform === "ios" ? "App Store" : x.platform === "android" ? "Google Play" : "–"), h("td", { class: "r" }, nf(x.count)),
          h("td", { class: "r" }, h("button", { class: "btn ghost icon", type: "button", title: t("delete"), "aria-label": t("delete"), onclick: async () => { await api(`/installs/${x.id}`, "DELETE"); toast(t("deleted")); render(); } }, icon("trash")))))))) : h("p", { class: "muted sm", style: "margin:0" }, t("dl_none"))),
    h("div", { class: "stack" }, h("div", {}, h("b", {}, t("dl_add")), h("div", { class: "muted sm" }, t("dl_add_hint"))), addForm)));

  const osName = { ios: t("iphone"), android: t("android"), other: t("other_device") };
  const recent = h("section", { class: "card" }, h("header", {}, h("h2", {}, t("recent"))), d.recent.length ? h("div", { class: "tablewrap" }, h("table", {},
    h("thead", {}, h("tr", {}, h("th", {}, t("when")), h("th", {}, t("device")), h("th", {}, t("source")), h("th", {}, t("place")))),
    h("tbody", {}, d.recent.map((c) => h("tr", {}, h("td", {}, fmtTime(c.ts)), h("td", {}, osName[c.os], h("div", { class: "sub" }, t(c.dest === "landing" ? "to_page" : "to_store"))), h("td", {}, sourceName(c.source)), h("td", {}, [c.city, countryName(c.country)].filter(Boolean).join(", "))))))) : h("div", { class: "body muted" }, t("nothing_yet")));
  return [h("a", { class: "back", href: "#/influencers" }, icon("back"), t("back")), h("div", { class: "stack" }, head, kpis(d), chartCard(d), breakdowns(d), downloads, recent)];
}

Object.assign(T.en, { dev_1: "Call this once, the first time the app is opened after install.", dev_2: "Android: send the string returned by the Play Install Referrer API; it names the influencer exactly.", dev_3: "iPhone: Apple gives no referrer, so the install is credited to the most recent iPhone click from the same network in the last 48 hours. Treat iPhone figures as an estimate." });
Object.assign(T.fr, { dev_1: "À appeler une seule fois, au premier lancement de l'application après l'installation.", dev_2: "Android : envoyez la chaîne renvoyée par l'API Play Install Referrer ; elle désigne exactement l'influenceur.", dev_3: "iPhone : Apple ne fournit pas de référent ; l'installation est donc attribuée au dernier clic iPhone venu du même réseau dans les 48 dernières heures. Considérez les chiffres iPhone comme une estimation." });

Object.assign(T.en, { invite: "Invite a teammate", invite_hint: "You get a link to send to your teammate. They choose their own name and password. The link works once and expires after {n} days.", invite_btn: "Create invitation", invite_ready: "Invitation for {email}",
  invite_ready_text: "Send this link to your teammate. It works once and expires on {date}. Nobody is e-mailed automatically.", invite_copy: "Copy link", invite_email: "Send by e-mail", invite_whatsapp: "Send on WhatsApp", invite_copied: "Invitation link copied",
  invite_msg: "You are invited to the Confiance influencer dashboard. Open this link to create your account (valid until {date}): {link}", invite_subject: "Your invitation to the Confiance influencer dashboard",
  tab_stores: "Store links", tab_account: "My account", role: "Role", role_admin: "Admin", role_member: "Member", role_changed: "Role changed", role_hint: "Admins can invite and remove people and change roles. Members can do everything else.", admins_only: "Only admins can invite or remove people.",
  err_admin_only: "Only admins can do this.", err_cannot_change_own_role: "You cannot change your own role.",
  pending: "Pending invitations", expires_on: "Expires {date}", expired: "Expired", invited_by: "Invited by {name}", new_link: "New link", revoke: "Revoke", revoked: "Invitation revoked", members: "Members",
  join_title: "Join the team", join_sub: "You were invited as {email}. Choose your name and a password.", join_sub_by: "{name} invited you as {email}. Choose your name and a password.", join_btn: "Create my account",
  bad_invite_title: "This invitation is no longer valid", bad_invite_sub: "It was already used, revoked, or has expired. Ask a teammate for a new one.", go_sign_in: "Go to sign in", err_bad_invite: "This invitation is no longer valid. Ask for a new one." });
Object.assign(T.fr, { invite: "Inviter un collègue", invite_hint: "Vous obtenez un lien à envoyer à votre collègue. Il choisit lui-même son nom et son mot de passe. Le lien ne sert qu'une fois et expire après {n} jours.", invite_btn: "Créer l'invitation", invite_ready: "Invitation pour {email}",
  invite_ready_text: "Envoyez ce lien à votre collègue. Il ne sert qu'une fois et expire le {date}. Aucun e-mail n'est envoyé automatiquement.", invite_copy: "Copier le lien", invite_email: "Envoyer par e-mail", invite_whatsapp: "Envoyer sur WhatsApp", invite_copied: "Lien d'invitation copié",
  invite_msg: "Vous êtes invité(e) sur le tableau de bord influenceurs de Confiance. Ouvrez ce lien pour créer votre compte (valable jusqu'au {date}) : {link}", invite_subject: "Votre invitation au tableau de bord influenceurs de Confiance",
  tab_stores: "Stores", tab_account: "Compte", role: "Rôle", role_admin: "Administrateur", role_member: "Membre", role_changed: "Rôle modifié", role_hint: "Les administrateurs peuvent inviter et retirer des personnes et changer les rôles. Les membres peuvent faire tout le reste.", admins_only: "Seuls les administrateurs peuvent inviter ou retirer des personnes.",
  err_admin_only: "Seuls les administrateurs peuvent faire cela.", err_cannot_change_own_role: "Vous ne pouvez pas changer votre propre rôle.",
  pending: "Invitations en attente", expires_on: "Expire le {date}", expired: "Expirée", invited_by: "Invité par {name}", new_link: "Nouveau lien", revoke: "Annuler", revoked: "Invitation annulée", members: "Membres",
  join_title: "Rejoindre l'équipe", join_sub: "Vous avez été invité(e) en tant que {email}. Choisissez votre nom et un mot de passe.", join_sub_by: "{name} vous a invité(e) en tant que {email}. Choisissez votre nom et un mot de passe.", join_btn: "Créer mon compte",
  bad_invite_title: "Cette invitation n'est plus valable", bad_invite_sub: "Elle a déjà été utilisée, annulée, ou a expiré. Demandez-en une nouvelle à un collègue.", go_sign_in: "Aller à la connexion", err_bad_invite: "Cette invitation n'est plus valable. Demandez-en une nouvelle." });

// The invitation link, shown once: copy it, or hand it to the mail app or WhatsApp.
function inviteDialog(inv) {
  const link = `${location.origin}/admin/#/invite/${inv.token}`;
  const date = new Intl.DateTimeFormat(loc(), { dateStyle: "long" }).format(new Date(inv.expires * 1000));
  const msg = t("invite_msg", { date, link });
  dialog(t("invite_ready", { email: inv.email }), h("div", { class: "stack" }, h("p", { class: "muted", style: "margin:0" }, t("invite_ready_text", { date })),
    h("div", { class: "linkbox", style: "padding:10px 12px" }, h("span", { class: "mono" }, link))),
    [h("a", { class: "btn", href: `https://wa.me/?text=${encodeURIComponent(msg)}`, target: "_blank", rel: "noopener" }, t("invite_whatsapp")),
      h("a", { class: "btn", href: `mailto:${encodeURIComponent(inv.email)}?subject=${encodeURIComponent(t("invite_subject"))}&body=${encodeURIComponent(msg)}` }, t("invite_email")),
      h("button", { class: "btn primary", type: "button", onclick: () => copy(link, t("invite_copied")) }, icon("copy"), t("invite_copy"))]);
}
// Settings, one tab at a time: #/settings/<tab>. Each tab loads only what it shows.
async function viewSettings(which) {
  const tabs = [["stores", t("tab_stores")], ["downloads", t("downloads")], ["team", t("team")], ["account", t("tab_account")]];
  const tab = tabs.some(([k]) => k === which) ? which : "stores";
  const inline = (els, btn, err) => h("div", { class: "row" }, btn, err);
  const form = (fields, label, action) => {
    const err = h("div", { class: "error", role: "alert" });
    const f = h("form", { class: "formgrid", onsubmit: async (e) => { e.preventDefault(); err.textContent = ""; try { await action(f); } catch (x) { err.textContent = errText(x); } } }, fields, inline(null, h("button", { class: "btn primary", type: "submit" }, label), err));
    return f;
  };
  const panels = {
    async stores() {
      const st = await api("/settings");
    const ios = h("input", { type: "url", required: true, value: st.ios_url }), and = h("input", { type: "url", required: true, value: st.android_url }), pt = h("input", { inputmode: "numeric", value: st.apple_pt, placeholder: "123456789" });
    const stores = h("section", { class: "card" }, h("header", {}, h("h2", {}, t("stores"))), h("div", { class: "body" }, form([field(t("ios_url"), ios), field(t("android_url"), and), field(t("apple_pt"), pt, t("apple_pt_hint"))], t("save"),
      async () => { await api("/settings", "PUT", { ios_url: ios.value, android_url: and.value, apple_pt: pt.value }); toast(t("saved")); })));
      return stores;
    },
    async downloads() {
      const st = await api("/settings");
    const key = h("span", { class: "mono" }, st.app_key);
    const list = (...keys) => h("ul", { class: "sm" }, keys.map((k) => h("li", {}, t(k))));
    const method = (n, ...kids) => h("div", { class: "method" }, h("div", { class: "row wrap" }, h("b", {}, t(`m${n}_title`)), h("span", { class: `badge plain${n === 1 ? " ok" : ""}` }, t(`m${n}_tag`))), h("p", {}, t(`m${n}_text`)), list(`m${n}_a`, `m${n}_b`), kids);
    const counting = h("section", { class: "card" }, h("header", {}, h("h2", {}, t("counting"))), h("div", { class: "body stack" },
      h("p", { style: "margin:0" }, t("counting_1")), h("div", { class: "note" }, st.app_installs ? t("counting_some", { n: nf(st.app_installs) }) : t("counting_none")),
      method(1),
      method(2, h("p", { class: "muted sm" }, t("key_what")),
        h("div", {}, h("div", { class: "sm muted", style: "margin-bottom:6px;font-weight:500" }, t("app_key")), h("div", { class: "row wrap" }, h("div", { class: "linkbox grow", style: "padding:8px 12px" }, key),
          h("button", { class: "btn", type: "button", onclick: () => copy(key.textContent, t("key_copied")) }, icon("copy"), t("copy")),
          h("button", { class: "btn", type: "button", onclick: () => confirmDialog(t("regenerate"), t("regen_confirm"), t("regenerate"), async () => { key.textContent = (await api("/settings/app-key", "POST", {})).app_key; toast(t("saved")); }) }, t("regenerate")))),
        h("details", {}, h("summary", { style: "cursor:pointer;font-weight:600" }, t("dev_note")), h("div", { class: "stack", style: "margin-top:12px" },
          h("pre", {}, `POST ${location.origin}/api/v1/install\nX-App-Key: <${t("app_key")}>\nContent-Type: application/json\n\n// Android\n{ "platform": "android", "device_id": "<install id>", "referrer": "<Play Install Referrer>" }\n\n// iPhone\n{ "platform": "ios", "device_id": "<install id>" }\n\n→ { "attributed": true, "influencer": "<code>", "method": "referrer" | "match" }`),
          h("ul", { class: "muted sm", style: "margin:0;padding-left:18px;display:grid;gap:4px" }, ["dev_1", "dev_2", "dev_3"].map((k) => h("li", {}, t(k)))))))));
      return counting;
    },
    async team() {
      const team = await api("/users");
      const pending = team.admin ? await api("/invites") : { invites: [] }; // only admins see and manage invitations
    const invite = async (email, role) => { const inv = await api("/invites", "POST", { email, role }); await render(); inviteDialog(inv); };
    const roles = (value) => h("select", { value, "aria-label": t("role"), style: "width:auto;height:32px;font-size:13px" }, ["admin", "member"].map((r) => h("option", { value: r }, t(`role_${r}`))));
    const roleBadge = (role) => h("span", { class: "badge plain" }, t(`role_${role}`));
    const iRole = roles("member");
    const iEmail = h("input", { type: "email", required: true, placeholder: "prenom@confiance-app.com", autocomplete: "off" });
    const day = (ts) => new Intl.DateTimeFormat(loc(), { day: "numeric", month: "long" }).format(new Date(ts * 1000));
    const people = h("section", { class: "card" }, h("header", {}, h("h2", {}, t("team"))),
      h("div", { class: "tablewrap" }, h("table", { class: "team" }, h("thead", {}, h("tr", {}, h("th", { colspan: 2 }, t("members")))), h("tbody", {}, team.users.map((u) => h("tr", {},
        h("td", {}, h("div", { class: "row" }, h("div", { class: "avatar" }, (u.name[0] || "?").toUpperCase()), h("div", {}, h("div", { class: "name" }, u.name, u.id === team.me && h("span", { class: "muted", style: "font-weight:400" }, ` (${t("you")})`)), h("div", { class: "sub" }, u.email)))),
        h("td", { class: "r" }, team.admin && u.id !== team.me ? h("div", { class: "row", style: "justify-content:flex-end" },
          Object.assign(roles(u.role), { onchange: async (e) => { try { await api(`/users/${u.id}`, "PATCH", { role: e.target.value }); toast(t("role_changed")); } catch (x) { toast(errText(x), true); } render(); } }),
          h("button", { class: "btn small danger", type: "button", onclick: () => confirmDialog(t("remove_user", { name: u.name }), t("remove_user_text"), t("remove"), async () => { await api(`/users/${u.id}`, "DELETE"); toast(t("user_removed")); render(); }) }, t("remove"))) : roleBadge(u.role))))),
        pending.invites.length > 0 && h("thead", {}, h("tr", {}, h("th", { colspan: 2, style: "border-top:1px solid var(--border)" }, t("pending")))),
        pending.invites.length > 0 && h("tbody", {}, pending.invites.map((v) => h("tr", {},
          h("td", {}, h("div", { class: "row" }, h("div", { class: "avatar", style: "background:var(--surface-3);color:var(--text-3)" }, "@"), h("div", {}, h("div", { class: "name" }, v.email),
            h("div", { class: "sub" }, [t(`role_${v.role}`), v.expired ? t("expired") : t("expires_on", { date: day(v.expires) }), v.invited_by && t("invited_by", { name: v.invited_by })].filter(Boolean).join(" · "))))),
          h("td", { class: "r" }, h("div", { class: "row", style: "justify-content:flex-end" },
            h("button", { class: "btn small", type: "button", onclick: () => invite(v.email, v.role).catch((x) => toast(errText(x), true)) }, t("new_link")),
            h("button", { class: "btn small danger", type: "button", onclick: async () => { await api(`/invites/${v.id}`, "DELETE"); toast(t("revoked")); render(); } }, t("revoke"))))))))),
      team.admin ? h("div", { class: "body", style: "border-top:1px solid var(--border)" }, h("div", { style: "font-weight:600" }, t("invite")), h("div", { class: "muted sm", style: "margin:2px 0 12px" }, t("invite_hint", { n: 7 })),
        form([h("div", { class: "two invite-row" }, field(t("email"), iEmail), field(t("role"), Object.assign(iRole, { style: "" }))), h("div", { class: "muted sm" }, t("role_hint"))], t("invite_btn"), async () => { await invite(iEmail.value, iRole.value); }))
        : h("div", { class: "body muted sm", style: "border-top:1px solid var(--border)" }, t("admins_only")));
      return people;
    },
    async account() {
      const me = state.user;
      const profile = h("section", { class: "card" }, h("div", { class: "body row", style: "padding-top:20px;gap:14px" }, h("div", { class: "avatar big" }, (me.name[0] || "?").toUpperCase()),
        h("div", { class: "grow" }, h("div", { style: "font-weight:600;font-size:16px" }, me.name), h("div", { class: "muted" }, me.email)), me.role && h("span", { class: "badge plain" }, t(`role_${me.role}`))));
    const cur = h("input", { type: "password", required: true, autocomplete: "current-password" }), next = h("input", { type: "password", required: true, minlength: 8, autocomplete: "new-password" });
    const pass = h("section", { class: "card" }, h("header", {}, h("h2", {}, t("change_password"))), h("div", { class: "body" }, form([h("div", { class: "two" }, field(t("current_password"), cur), field(t("new_password"), next, t("password_hint")))], t("save"),
      async (f) => { await api("/password", "POST", { current: cur.value, password: next.value }); f.reset(); toast(t("password_changed")); })));
      return [profile, pass];
    },
  };
  return [h("div", { class: "head" }, h("div", {}, h("h1", {}, t("nav_settings")), h("p", {}, t("set_sub")))),
    h("nav", { class: "tabs", "aria-label": t("nav_settings") }, tabs.map(([k, label]) => h("a", { href: `#/settings/${k}`, "aria-current": k === tab ? "page" : null }, label))),
    h("div", { class: "stack", style: "max-width:760px" }, await panels[tab]())];
}

// ---------- shell, sign-in, start ----------
function setLang(next) { lang = next; localStorage.setItem("cfi-lang", lang); state.user ? render() : boot(); }
const langButton = () => h("button", { type: "button", title: lang === "fr" ? "English" : "Français", "aria-label": lang === "fr" ? "English" : "Français", onclick: () => setLang(lang === "fr" ? "en" : "fr") }, icon("globe"), h("span", { class: "lbl" }, lang === "fr" ? "English" : "Français"));
let turn = 0;
async function render() {
  if (!state.user) return;
  document.documentElement.lang = lang;
  document.title = `Confiance · ${t("app")}`;
  const [section, id] = location.hash.replace(/^#\/?/, "").split("/");
  const current = section === "influencers" || section === "settings" ? section : "";
  const page = h("div", { class: "page" }, h("p", { class: "muted" }, t("loading")));
  const nav = [["", "chart", "nav_overview"], ["influencers", "users", "nav_influencers"], ["settings", "settings", "nav_settings"]].map(([k, ic, label]) => h("a", { href: `#/${k}`, "aria-current": k === current ? "page" : null }, icon(ic), h("span", {}, t(label))));
  root.replaceChildren(
    h("aside", { id: "side" }, h("div", { class: "brand" }, h("img", { src: "/assets/mark-white.svg", alt: "" }), h("div", {}, h("b", {}, "CONFIANCE"), h("span", {}, t("app")))), h("nav", { id: "nav" }, nav),
      h("div", { class: "side-foot" }, h("div", { class: "who" }, h("b", {}, state.user.name), h("span", {}, state.user.email)), h("div", { class: "row" }, langButton(),
        h("button", { type: "button", class: "right", title: t("sign_out"), "aria-label": t("sign_out"), onclick: async () => { await api("/logout", "POST", {}); state.user = null; boot(); } }, icon("logout"), h("span", { class: "lbl" }, t("sign_out")))))),
    h("main", { id: "main" }, page));
  const mine = ++turn;
  try {
    const view = current === "settings" ? await viewSettings(id) : current === "influencers" ? (/^\d+$/.test(id || "") ? await viewInfluencer(id) : await viewInfluencers()) : await viewOverview();
    if (mine === turn) page.replaceChildren(...view);
  } catch (e) {
    if (e.message === "signed_out") return;
    if (e.code === "not_found") { location.hash = "#/influencers"; return; }
    console.error(e);
    if (mine === turn) page.replaceChildren(h("div", { class: "card empty" }, h("p", {}, t("err_generic")), h("button", { class: "btn", type: "button", onclick: render }, "↻")));
  }
}
function authScreen(title, sub, content) {
  document.documentElement.lang = lang;
  document.title = `Confiance · ${t("app")}`;
  root.replaceChildren(h("div", { id: "login" },
    h("div", { class: "login-art" }, h("img", { src: "/assets/logo-white.svg", alt: "Confiance" }),
      h("div", {}, h("h2", {}, t("art_title")), h("p", {}, t("art_sub")), h("ul", {}, ["art_1", "art_2", "art_3"].map((k) => h("li", {}, icon("check"), t(k))))), h("small", {}, "© Confiance")),
    h("div", { class: "login-panel" }, h("div", { class: "login-card" }, h("img", { class: "mobile-logo", src: "/assets/logo-notag.svg", alt: "Confiance" }), h("h1", {}, title), h("p", { class: "sub" }, sub), content,
      h("div", { style: "margin-top:20px" }, h("button", { class: "btn ghost small", type: "button", onclick: () => setLang(lang === "fr" ? "en" : "fr") }, icon("globe"), lang === "fr" ? "English" : "Français"))))));
}
// A form on a sign-in screen: runs the action (which signs in), then opens the dashboard.
function authForm(fields, label, action) {
  const error = h("div", { class: "error", role: "alert" }), submit = h("button", { class: "btn primary", type: "submit", style: "height:42px" }, label);
  return h("form", { class: "formgrid", onsubmit: async (e) => {
    e.preventDefault(); submit.disabled = true; error.textContent = "";
    try { await action(); await boot(); } catch (x) { error.textContent = errText(x); submit.disabled = false; }
  } }, fields, error, submit);
}
function viewAuth(info) {
  const setup = info.setup;
  const name = h("input", { required: true, maxlength: 80, autocomplete: "name" }), email = h("input", { type: "email", required: true, autocomplete: "username" });
  const password = h("input", { type: "password", required: true, minlength: setup ? 8 : null, autocomplete: setup ? "new-password" : "current-password" }), code = h("input", { required: true, autocomplete: "off" });
  authScreen(t(setup ? "setup_title" : "login_title"), t(setup ? "setup_sub" : "login_sub"), authForm(
    [setup && field(t("your_name"), name), field(t("email"), email), field(t("password"), password, setup && t("password_hint")), setup && info.needs_code && field(t("setup_code"), code, t("setup_code_hint"))],
    t(setup ? "create_account" : "sign_in"), () => api(setup ? "/setup" : "/login", "POST", { name: name.value, email: email.value, password: password.value, code: code.value })));
  (setup ? name : email).focus();
}
async function viewInvite(token) {
  const leave = () => { history.replaceState(null, "", "/admin/#/"); };
  let inv;
  try { inv = await api(`/invite?token=${token}`); } catch {
    return authScreen(t("bad_invite_title"), t("bad_invite_sub"), h("button", { class: "btn primary", type: "button", style: "height:42px", onclick: () => { leave(); boot(); } }, t("go_sign_in")));
  }
  const name = h("input", { required: true, maxlength: 80, autocomplete: "name" }), email = h("input", { type: "email", value: inv.email, readonly: true, autocomplete: "username", style: "background:var(--surface-3)" });
  const password = h("input", { type: "password", required: true, minlength: 8, autocomplete: "new-password" });
  authScreen(t("join_title"), inv.invited_by ? t("join_sub_by", { name: inv.invited_by, email: inv.email }) : t("join_sub", { email: inv.email }), authForm(
    [field(t("your_name"), name), field(t("email"), email), field(t("password"), password, t("password_hint"))], t("join_btn"),
    async () => { const r = await api("/invite/accept", "POST", { token, name: name.value, password: password.value }); leave(); return r; }));
  name.focus();
}
const inviteToken = () => (location.hash.match(/^#\/invite\/([a-f0-9]{64})$/) || [])[1];
async function boot() {
  if (inviteToken()) return viewInvite(inviteToken());
  try {
    const info = await api("/session");
    if (info.link_base) state.linkBase = info.link_base;
    if (info.user) { state.user = info.user; render(); } else viewAuth(info);
  } catch (e) {
    root.replaceChildren(h("div", { class: "page" }, h("div", { class: "card empty" }, h("p", {}, t("err_generic")))));
  }
}
addEventListener("hashchange", () => (inviteToken() ? boot() : render()));
boot();
