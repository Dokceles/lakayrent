/* LakayRent — logique commune : icônes, CSV, session Google, API, en-tête, pied de page, cartes. */
(function () {
  "use strict";
  const CFG = window.LAKAY_CONFIG || {};
  const DEMO = !CFG.API_URL;
  const L = (window.Lakay = {});
  L.cfg = CFG;
  L.demo = DEMO;

  /* ================= utilitaires ================= */
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  L.$ = $; L.$$ = $$; L.esc = esc;
  L.param = (k) => new URLSearchParams(location.search).get(k) || "";
  /* Devises : les prix sont saisis en dollars américains (USD) ; affichage possible en gourdes (HTG) au taux de référence BRH */
  L.RATE = Number(CFG.HTG_RATE) || 130.78;
  L.cur = () => { try { return localStorage.getItem("lakay_cur") === "HTG" ? "HTG" : "USD"; } catch (_) { return "USD"; } };
  L.setCur = (c) => { try { localStorage.setItem("lakay_cur", c === "HTG" ? "HTG" : "USD"); } catch (_) {} location.reload(); };
  L.toCur = (usd) => (L.cur() === "HTG" ? usd * L.RATE : usd);
  L.fromCur = (v) => (L.cur() === "HTG" ? v / L.RATE : v);
  L.money = (n, cur) => {
    const c = cur || L.cur(); let v = Number(n) || 0;
    if (c === "HTG") { v *= L.RATE; v = v >= 10000 ? Math.round(v / 100) * 100 : Math.round(v); } else v = Math.round(v);
    return v.toLocaleString("fr-FR").replace(/\s/g, "\u202f") + "\u00a0" + c;
  };
  L.moneyAlt = (n) => L.money(n, L.cur() === "HTG" ? "USD" : "HTG");
  L.periodLabel = (p) => (p === "nuit" ? "nuit" : "mois");
  L.monthly = (l) => (l.periode === "nuit" ? l.prix * 30 : l.prix);
  L.dateFr = (d) => { try { return new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }); } catch (_) { return d; } };
  L.toast = function (msg) {
    let t = $("#toast");
    if (!t) { t = document.createElement("div"); t.id = "toast"; t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add("show");
    clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), 3200);
  };

  L.VILLES = ["Port-au-Prince", "Delmas", "Pétion-Ville", "Tabarre", "Croix-des-Bouquets", "Carrefour", "Kenscoff", "Jacmel", "Cap-Haïtien", "Les Cayes", "Port-Salut", "Côte des Arcadins", "Saint-Marc", "Gonaïves", "Jérémie", "Hinche", "Île-à-Vache"];
  L.TYPES = [
    { v: "Maison", pl: "Maisons", icon: "house" },
    { v: "Appartement", pl: "Appartements", icon: "building" },
    { v: "Villa", pl: "Villas", icon: "villa" },
    { v: "Bungalow", pl: "Bungalows", icon: "bungalow" },
    { v: "Studio", pl: "Studios", icon: "sofa" },
    { v: "Terrain", pl: "Terrains", icon: "trees" }
  ];

  /* ================= icônes ================= */
  const P = {
    house: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/>',
    building: '<rect x="4" y="3" width="16" height="18" rx="1.5"/><path d="M8 7h2M14 7h2M8 11h2M14 11h2M8 15h2M14 15h2M10 21v-3h4v3"/>',
    villa: '<path d="M2 11 12 4l10 7"/><path d="M4 10v11h16V10"/><path d="M8 21v-5h3v5M14 13h3v3h-3z"/><path d="M2 21h20"/>',
    bungalow: '<path d="M3 11c3-5 15-5 18 0"/><path d="M5 10.5V17h14v-6.5"/><path d="M10 17v-3.5h4V17"/><path d="M6 17v3M18 17v3M3 20h18"/>',
    sofa: '<path d="M4 11V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3"/><path d="M2 13a2 2 0 0 1 4 0v2h12v-2a2 2 0 0 1 4 0v4H2z"/><path d="M5 17v2M19 17v2"/>',
    trees: '<path d="M8 3 4 11h3l-3 5h8l-3-5h3z"/><path d="M8 16v5"/><path d="M17 6l-3 6h2l-2 4h6l-2-4h2z"/><path d="M17 16v5"/>',
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    heart: '<path d="M12 20s-7.5-4.6-9.2-9.3C1.7 7.5 3.8 4.5 7 4.5c2 0 3.4 1.1 5 3 1.6-1.9 3-3 5-3 3.2 0 5.3 3 4.2 6.2C19.5 15.4 12 20 12 20z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><circle cx="17" cy="9" r="2.8"/><path d="M16.5 14c3 .2 5 2.3 5 5.5"/>',
    login: '<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4"/><path d="M10 16l4-4-4-4M14 12H3"/>',
    logout: '<path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4"/><path d="M16 16l4-4-4-4M20 12H9"/>',
    map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
    pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    tag: '<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
    bed: '<path d="M3 18V6M3 13h18v5M21 13v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="10" r="2"/>',
    bath: '<path d="M4 12h17v3a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M6 12V5a2 2 0 0 1 3.5-1.3M7 20l-1 2M17 20l1 2"/>',
    ruler: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 3v4M13 3v3M18 3v4M3 8h4M3 13h3M3 18h4"/>',
    shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
    handshake: '<path d="m11 17 2 2a1.4 1.4 0 0 0 2-2"/><path d="m14 14 2.5 2.5a1.4 1.4 0 0 0 2-2l-3.9-3.9a2 2 0 0 0-2.8 0l-.9.9a1.4 1.4 0 0 1-2-2l2.8-2.8a4 4 0 0 1 4.6-.8l.4.2a2 2 0 0 0 1.5.1L21 6"/><path d="m21 3 1 11h-2M3 3 2 14l6.5 6.5a1.4 1.4 0 0 0 2-2M3 4h8"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.2M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
    check: '<path d="m5 12 5 5L20 7"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="m10.8 12.2 9.2-9.2M17 6l3 3M14 9l2 2"/>',
    inbox: '<path d="M3 13h5l1.5 3h5L16 13h5"/><path d="M5 5h14l2 8v6H3v-6z"/>',
    send: '<path d="M21 3 10 14M21 3l-7 18-4-7-7-4z"/>',
    swap: '<path d="M7 7h13l-4-4M17 17H4l4 4"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    drop: '<path d="M12 3s7 7.6 7 12a7 7 0 0 1-14 0c0-4.4 7-12 7-12z"/>',
    wifi: '<path d="M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0"/><circle cx="12" cy="19.5" r="1"/>',
    car: '<path d="M5 17h14v-5l-2-5H7l-2 5z"/><path d="M5 12h14M7 17v2M17 17v2"/><circle cx="8" cy="14.5" r=".8"/><circle cx="16" cy="14.5" r=".8"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    whatsapp: 'FILL<path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.9 11.9 0 0 0 4.6 4c1.7.7 2.3.8 3.2.7.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.5-.3z"/>',
    facebook: 'FILL<path d="M14 8V6.5c0-.7.5-1 1-1h2V2h-3c-2.8 0-4 2-4 4.3V8H8v3.5h2V22h4V11.5h2.8L17.5 8z"/>',
    youtube: 'FILL<path d="M21.6 7.2a2.6 2.6 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.6 2.6 0 0 0 2.4 7.2 27 27 0 0 0 2 12a27 27 0 0 0 .4 4.8 2.6 2.6 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.6 2.6 0 0 0 1.8-1.8A27 27 0 0 0 22 12a27 27 0 0 0-.4-4.8zM10 15V9l5.2 3z"/>'
  };
  L.icon = function (name, cls) {
    const p = P[name] || P.home;
    if (p.startsWith("FILL")) return `<svg class="icon fill ${cls || ""}" viewBox="0 0 24 24" aria-hidden="true">${p.slice(4)}</svg>`;
    return `<svg class="icon ${cls || ""}" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  };
  L.flag = '<img class="flag" src="assets/img/drapeau-haiti.svg" alt="Drapeau d\'Haïti" width="64" height="38" loading="lazy">';
  L.logoMark = '<svg class="logo-mark" viewBox="0 0 64 64" aria-hidden="true"><path d="M9 30 32 11l23 19" fill="none" stroke="#13296B" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M15 27v26h34V27" fill="none" stroke="#13296B" stroke-width="5" stroke-linejoin="round"/><path d="M19 30 32 19.5 45 30v20H19z" fill="#F7A81B"/><rect x="28" y="37" width="8" height="13" fill="#13296B"/><path d="M14 53V20" stroke="#13296B" stroke-width="3.2" stroke-linecap="round"/><path d="M14 20c-4-6-9-6-12-4 4-1 7 0 9 3-4-2-8 0-10 3 4-2 8-2 11 0-1-4 1-8 5-9-3 3-3 5-3 7" fill="#2F5BD3"/><path d="M14 20c3-6 9-7 12-5-4 0-7 1-9 4 4-2 8-1 10 2-4-1-8-1-11 1" fill="#2F5BD3"/></svg>';

  /* ================= CSV ================= */
  L.parseCSV = function (text) {
    const rows = []; let row = [], field = "", i = 0, q = false;
    text = String(text || "").replace(/^﻿/, "");
    while (i < text.length) {
      const c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else q = false; }
        else field += c;
      } else if (c === '"') q = true;
      else if (c === ",") { row.push(field); field = ""; }
      else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(field); rows.push(row); row = []; field = ""; }
      else field += c;
      i++;
    }
    if (field !== "" || row.length) { row.push(field); rows.push(row); }
    const head = (rows.shift() || []).map((h) => h.trim());
    return rows.filter((r) => r.some((v) => v !== "")).map((r) => Object.fromEntries(head.map((h, k) => [h, (r[k] || "").trim()])));
  };
  function normalize(r) {
    const n = (v) => { const x = Number(String(v).replace(",", ".")); return isFinite(x) ? x : 0; };
    return {
      id: r.id, titre: r.titre, type: r.type || "Maison", ville: r.ville, quartier: r.quartier || "",
      prix: n(r.prix), periode: r.periode === "nuit" ? "nuit" : "mois",
      chambres: n(r.chambres), sdb: n(r.sdb), surface: n(r.surface), voyageurs: n(r.voyageurs),
      description: r.description || "", whatsapp: r.whatsapp || "",
      photos: String(r.photos || "").split("|").map((s) => s.trim()).filter(Boolean),
      proprietaire_nom: r.proprietaire_nom || "", proprietaire_id: r.proprietaire_id || "",
      statut: r.statut || "active", exemple: String(r.exemple).toLowerCase() === "oui" || r.exemple === "true" || r.exemple === true,
      date: r.date || "",
      // Champs facultatifs : affichés seulement s'ils sont remplis dans la feuille
      verifie: String(r.verifie || "").toLowerCase() === "oui",
      disponible: /^\d{4}-\d{2}-\d{2}/.test(String(r.disponible || "")) ? String(r.disponible).slice(0, 10) : "",
      caution: r.caution || "", frais: r.frais || "", duree_min: r.duree_min || ""
    };
  }
  L.normalize = normalize;
  L.photoOf = (l) => (l.photos && l.photos[0]) || "assets/img/photos/a4.jpg";
  // Vignette légère pour les cartes (les photos du site existent en deux tailles)
  // Les photos du site existent en WebP (plus légères) : on les sert à la place des JPEG
  L.img = (u) => (/^assets\/img\/photos\/(sm\/)?[^/]+\.jpg$/.test(u) ? u.replace(/\.jpg$/, ".webp") : u);
  L.thumb = (u) => L.img(/^assets\/img\/photos\/[^/]+\.jpg$/.test(u) ? u.replace("assets/img/photos/", "assets/img/photos/sm/") : u);

  /* ================= stockage local (session + démo) ================= */
  const store = {
    get(k, d) { try { const v = localStorage.getItem("lakay_" + k); return v ? JSON.parse(v) : d; } catch (_) { return d; } },
    set(k, v) { try { localStorage.setItem("lakay_" + k, JSON.stringify(v)); return true; } catch (_) { return false; } },
    del(k) { try { localStorage.removeItem("lakay_" + k); } catch (_) {} }
  };
  L.store = store;

  /* ================= session ================= */
  L.session = () => store.get("session", null);
  L.saveSession = (s) => store.set("session", s);
  L.logout = function () {
    store.del("session"); store.del("favs");
    try { window.google && google.accounts && google.accounts.id.disableAutoSelect(); } catch (_) {}
    location.href = "index.html";
  };
  L.tokenValid = (s) => s && (s.mode === "demo" || (s.idToken && s.exp * 1000 > Date.now() + 30000));
  function decodeJwt(t) {
    const b = t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(atob(b).split("").map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2)).join(""));
    return JSON.parse(json);
  }
  L.loadGoogle = function () {
    if (L._gis) return L._gis;
    L._gis = new Promise((res, rej) => {
      if (window.google && google.accounts) return res();
      const s = document.createElement("script");
      s.src = "https://accounts.google.com/gsi/client"; s.async = true; s.defer = true;
      s.onload = () => res(); s.onerror = () => rej(new Error("Impossible de charger Google"));
      document.head.appendChild(s);
    });
    return L._gis;
  };
  /** Affiche le bouton « Se connecter avec Google » ; onDone(session) après connexion réussie. */
  L.renderGoogleButton = async function (el, getRole, onDone, onError) {
    if (!CFG.GOOGLE_CLIENT_ID) { el.innerHTML = '<div class="notice info">La connexion Google sera active dès que l\'ID client sera ajouté dans <code>assets/js/config.js</code>. En attendant, utilisez le mode démo ci-dessous.</div>'; return; }
    try { await L.loadGoogle(); } catch (e) { el.innerHTML = '<div class="notice err">Google ne répond pas. Vérifiez votre connexion puis rechargez la page.</div>'; return; }
    google.accounts.id.initialize({
      client_id: CFG.GOOGLE_CLIENT_ID,
      ux_mode: "popup",
      callback: async (resp) => {
        try {
          const p = decodeJwt(resp.credential);
          const s = { mode: "google", idToken: resp.credential, exp: p.exp, id: p.sub, email: p.email, name: p.name || p.email, picture: p.picture || "", role: "" };
          L.saveSession(s);
          const out = await L.api("login", { role: getRole ? getRole() : "" });
          s.role = (out.user && out.user.role) || "";
          L.saveSession(s);
          onDone && onDone(s);
        } catch (e) { onError ? onError(e) : L.toast(e.message); }
      }
    });
    el.innerHTML = "";
    google.accounts.id.renderButton(el, { theme: "outline", size: "large", shape: "pill", text: "continue_with", locale: "fr", width: Math.min(360, el.clientWidth || 360) });
  };
  L.demoLogin = async function (name, email, role) {
    const id = "demo-" + Array.from(email).reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7).toString(36);
    const s = { mode: "demo", id, email, name, picture: "", role: role || "" };
    L.saveSession(s);
    await L.api("login", { role });
    return s;
  };
  /** Oblige à être connecté ; renvoie la session ou redirige. */
  L.requireLogin = function (msg) {
    const s = L.session();
    if (!s) { location.href = "connexion.html?next=" + encodeURIComponent(location.pathname.split("/").pop() + location.search + location.hash) + (msg ? "&msg=" + encodeURIComponent(msg) : ""); return null; }
    return s;
  };

  /* ================= API ================= */
  let listingsCache = null;
  L.getListings = async function (force) {
    if (listingsCache && !force) return listingsCache;
    let rows;
    if (!DEMO) {
      // Affichage immédiat depuis la dernière copie gardée dans le navigateur (moins de 12 h),
      // puis mise à jour discrète en arrière-plan pour la visite suivante.
      const CK = "lakay_listings_v1";
      if (!force) {
        try {
          const c = JSON.parse(localStorage.getItem(CK) || "null");
          if (c && c.csv && Date.now() - c.t < 12 * 3600e3) {
            listingsCache = L.parseCSV(c.csv).map(normalize).filter((l) => l.id && l.titre && l.statut !== "masquee" && l.statut !== "supprimee");
            fetch(CFG.API_URL + "?action=annonces&t=" + Date.now()).then((r) => (r.ok ? r.text() : null)).then((t) => { if (t && t.startsWith("id,")) try { localStorage.setItem(CK, JSON.stringify({ t: Date.now(), csv: t })); } catch (_) {} }).catch(() => {});
            return listingsCache;
          }
        } catch (_) {}
      }
      // Réseau mobile instable : un second essai avant d'afficher une erreur claire en français
      const get = () => fetch(CFG.API_URL + "?action=annonces&t=" + Date.now());
      let r;
      try { r = await get(); } catch (e1) {
        try { await new Promise((ok) => setTimeout(ok, 1200)); r = await get(); }
        catch (e2) { L.track("erreur", { detail: "chargement annonces réseau" }); throw new Error("Impossible de charger les annonces pour le moment. Vérifiez votre connexion Internet puis rechargez la page."); }
      }
      if (!r.ok) { L.track("erreur", { detail: "chargement annonces " + r.status }); throw new Error("Les annonces ne sont pas joignables (" + r.status + ")."); }
      const csv = await r.text();
      if (csv.startsWith("id,")) try { localStorage.setItem("lakay_listings_v1", JSON.stringify({ t: Date.now(), csv })); } catch (_) {}
      rows = L.parseCSV(csv).map(normalize);
    } else {
      const r = await fetch("data/annonces.csv", { cache: "no-store" });
      rows = r.ok ? L.parseCSV(await r.text()).map(normalize) : [];
      const deleted = store.get("demo_deleted", []);
      const patches = store.get("demo_patches", {});
      rows = rows.filter((l) => !deleted.includes(l.id)).map((l) => Object.assign(l, patches[l.id] || {}));
      rows = rows.concat(store.get("demo_listings", []).map(normalize));
    }
    listingsCache = rows.filter((l) => l.id && l.titre && l.statut !== "masquee" && l.statut !== "supprimee");
    return listingsCache;
  };
  L.getAllForOwner = async function () { listingsCache = null; return L.getListings(true); };

  L.api = async function (action, data) {
    const s = L.session();
    if (DEMO) return demoApi(action, data || {}, s);
    const isPublic = action === "contact" || action === "report";
    if (isPublic) {
      const r = await fetch(CFG.API_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(Object.assign({ action }, data || {})) });
      const out = await r.json().catch(() => ({ ok: false, error: "Réponse illisible du serveur." }));
      if (!out.ok) throw new Error(out.error || "Erreur inconnue.");
      if (action === "contact") L.track("contact");
      return out;
    }
    if (!s) throw Object.assign(new Error("Connectez-vous pour continuer."), { code: "auth" });
    if (!L.tokenValid(s)) throw Object.assign(new Error("Votre session Google a expiré. Reconnectez-vous."), { code: "reauth" });
    const r = await fetch(CFG.API_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(Object.assign({ action, idToken: s.idToken }, data || {})) });
    let out; try { out = await r.json(); } catch (_) { throw new Error("Réponse illisible du serveur. Vérifiez l'URL API_URL."); }
    if (!out.ok) { L.track("erreur", { detail: action + ": " + (out.error || "") }); throw Object.assign(new Error(out.error || "Erreur inconnue."), { code: out.code || "" }); }
    if (/Listing|createListing|deleteListing|updateListing/.test(action)) listingsCache = null;
    trackApi(action, data, out);
    return out;
  };

  function trackApi(action, d, out) {
    d = d || {};
    if (action === "toggleFavorite" && out.favorite) L.track("favori", { annonce: d.annonceId });
    else if (action === "sendRequest") L.track("demande", { annonce: d.annonceId });
    else if (action === "createListing") L.track("publication", { annonce: out.id, detail: (d.listing && d.listing.ville) || "" });
    else if (action === "login") L.track("connexion", { detail: (out.user && out.user.role) || d.role || "" });
  }
  /* --- mode démo : imite le script Google Apps Script dans le navigateur --- */
  function demoApi(action, d, s) {
    const need = () => { if (!s) throw Object.assign(new Error("Connectez-vous pour continuer."), { code: "auth" }); return s; };
    const users = store.get("demo_users", {});
    const now = new Date().toISOString();
    switch (action) {
      case "login": {
        need(); const u = users[s.id] || { id: s.id, email: s.email, nom: s.name, role: "", date: now };
        if (d.role && !u.role) u.role = d.role; users[s.id] = u; store.set("demo_users", users); return { ok: true, user: u };
      }
      case "setRole": { need(); const u = users[s.id] || { id: s.id, email: s.email, nom: s.name }; u.role = d.role; users[s.id] = u; store.set("demo_users", users); return { ok: true, user: u }; }
      case "createListing": {
        need(); const list = store.get("demo_listings", []);
        const l = Object.assign({}, d.listing, { id: "d" + Date.now().toString(36), proprietaire_id: s.id, proprietaire_nom: s.name, statut: "active", exemple: "", date: now, photos: (d.photos || []).join("|") });
        list.push(l);
        if (!store.set("demo_listings", list)) { l.photos = ""; list[list.length - 1] = l; store.set("demo_listings", list); }
        listingsCache = null; return { ok: true, id: l.id };
      }
      case "updateListing": {
        need(); const list = store.get("demo_listings", []); const l = list.find((x) => x.id === d.id);
        if (l) { if (l.proprietaire_id !== s.id) throw new Error("Cette annonce ne vous appartient pas."); Object.assign(l, d.fields); store.set("demo_listings", list); }
        listingsCache = null; return { ok: true };
      }
      case "deleteListing": {
        need(); let list = store.get("demo_listings", []); const l = list.find((x) => x.id === d.id);
        if (l && l.proprietaire_id !== s.id) throw new Error("Cette annonce ne vous appartient pas.");
        store.set("demo_listings", list.filter((x) => x.id !== d.id)); listingsCache = null; return { ok: true };
      }
      case "myListings": {
        need(); return { ok: true, csv: null, listings: store.get("demo_listings", []).filter((x) => x.proprietaire_id === s.id) };
      }
      case "toggleFavorite": {
        need(); const f = store.get("demo_favs_" + s.id, []); const i = f.indexOf(d.annonceId);
        if (i >= 0) f.splice(i, 1); else f.push(d.annonceId); store.set("demo_favs_" + s.id, f); return { ok: true, favorite: i < 0, favorites: f };
      }
      case "myFavorites": { need(); return { ok: true, favorites: store.get("demo_favs_" + s.id, []) }; }
      case "sendRequest": {
        need(); const all = store.get("demo_requests", []);
        all.push({ id: "r" + Date.now().toString(36), annonce_id: d.annonceId, annonce_titre: d.annonceTitre || "", proprietaire_id: d.proprietaireId || "", locataire_id: s.id, locataire_nom: s.name, locataire_email: s.email, telephone: d.telephone || "", date_souhaitee: d.date || "", message: d.message || "", date: now, statut: "nouvelle" });
        store.set("demo_requests", all); return { ok: true };
      }
      case "myRequests": {
        need(); const all = store.get("demo_requests", []);
        return { ok: true, received: all.filter((r) => r.proprietaire_id === s.id), sent: all.filter((r) => r.locataire_id === s.id) };
      }
      case "contact": { const m = store.get("demo_messages", []); m.push(Object.assign({ date: now }, d)); store.set("demo_messages", m); return { ok: true }; }
      case "report": { const m = store.get("demo_reports", []); m.push(Object.assign({ date: now }, d)); store.set("demo_reports", m); return { ok: true }; }
      default: throw new Error("Action inconnue : " + action);
    }
  }

  /* ================= mesure d'audience (anonyme) ================= */
  // Aucun cookie publicitaire, aucune adresse IP : un identifiant aléatoire par navigateur et par visite.
  // Pour ne pas compter vos propres visites : ouvrez une page du site avec ?nostat=1 (et ?nostat=0 pour annuler).
  (function () {
    const q = new URLSearchParams(location.search).get("nostat");
    if (q === "1") store.set("nostat", true); else if (q === "0") store.del("nostat");
  })();
  const rid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  function visitorId() { let v = store.get("vid", ""); if (!v) { v = rid(); store.set("vid", v); } return v; }
  function sessionId() {
    try {
      const now = Date.now(); let s = JSON.parse(sessionStorage.getItem("lakay_sid") || "null");
      if (!s || now - s.t > 30 * 60 * 1000) s = { id: rid(), t: now };
      s.t = now; sessionStorage.setItem("lakay_sid", JSON.stringify(s)); return s.id;
    } catch (_) { return "na"; }
  }
  function source() {
    const utm = new URLSearchParams(location.search).get("utm_source");
    if (utm) return utm.toLowerCase().slice(0, 30);
    let h = ""; try { h = document.referrer ? new URL(document.referrer).hostname : ""; } catch (_) {}
    if (!h || h === location.hostname) return "direct";
    if (/google\./.test(h)) return "google";
    if (/facebook|fb\.|messenger/.test(h)) return "facebook";
    if (/instagram/.test(h)) return "instagram";
    if (/whatsapp|wa\.me/.test(h)) return "whatsapp";
    if (/tiktok/.test(h)) return "tiktok";
    if (/bing|yahoo|duckduckgo|qwant|ecosia/.test(h)) return "autre moteur";
    if (/t\.co$|twitter|x\.com/.test(h)) return "x";
    return h.replace(/^www\./, "").slice(0, 40);
  }
  const device = () => (/iPad|Tablet/i.test(navigator.userAgent) ? "tablette" : /Mobi|Android|iPhone/i.test(navigator.userAgent) ? "mobile" : "ordinateur");
  L.track = function (type, extra) {
    if (DEMO || store.get("nostat", false)) return;
    extra = extra || {};
    const body = {
      action: "hit", t: type, p: document.body.dataset.page || location.pathname.split("/").pop() || "index",
      a: extra.annonce || L.param("id") || "", s: sessionStorage.getItem("lakay_src") || source(), d: device(),
      z: (Intl.DateTimeFormat().resolvedOptions().timeZone || ""), l: (navigator.language || "").slice(0, 10),
      v: visitorId(), x: sessionId(), detail: String(extra.detail || "").slice(0, 200)
    };
    try { sessionStorage.setItem("lakay_src", body.s); } catch (_) {}
    try { fetch(CFG.API_URL, { method: "POST", mode: "no-cors", keepalive: true, headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(body) }); } catch (_) {}
  };
  // Page vue
  const firePV = () => L.track("pageview");
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", firePV); else firePV();
  // Clic sur un lien WhatsApp (principal contact entre locataire et propriétaire)
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href*="wa.me"]'); if (!a) return;
    L.track("whatsapp", { annonce: L.param("id"), detail: a.closest(".socials") ? "contact LakayRent" : "propriétaire" });
  }, true);
  // Erreurs JavaScript
  window.addEventListener("error", (e) => L.track("erreur", { detail: "JS: " + (e.message || "") }));

  /* ================= favoris ================= */
  L.favs = () => store.get("favs", []);
  L.loadFavs = async function () {
    const s = L.session(); if (!s) return [];
    try { const o = await L.api("myFavorites"); store.set("favs", o.favorites || []); return o.favorites || []; } catch (_) { return L.favs(); }
  };
  L.toggleFav = async function (id, btn) {
    const s = L.session();
    if (!s) { location.href = "connexion.html?msg=" + encodeURIComponent("Connectez-vous pour enregistrer vos maisons préférées.") + "&next=" + encodeURIComponent(location.pathname.split("/").pop() + location.search); return; }
    const cur = L.favs(); const on = !cur.includes(id);
    store.set("favs", on ? cur.concat(id) : cur.filter((x) => x !== id));
    if (btn) btn.setAttribute("aria-pressed", on);
    try { const o = await L.api("toggleFavorite", { annonceId: id }); store.set("favs", o.favorites || L.favs()); L.toast(on ? "Ajoutée à vos favoris" : "Retirée de vos favoris"); }
    catch (e) { store.set("favs", cur); if (btn) btn.setAttribute("aria-pressed", !on); L.handleError(e); }
  };
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-fav]"); if (!b) return;
    e.preventDefault(); e.stopPropagation(); L.toggleFav(b.dataset.fav, b);
  });

  L.handleError = function (e) {
    if (e && (e.code === "reauth" || e.code === "auth")) {
      L.modal(`<h3>Reconnexion nécessaire</h3><p>${esc(e.message)}</p><a class="btn btn-primary" href="connexion.html?next=${encodeURIComponent(location.pathname.split("/").pop() + location.search)}">Se reconnecter</a>`);
    } else L.toast((e && e.message) || "Une erreur est survenue.");
  };
  L.modal = function (html) {
    let m = $("#modal");
    if (!m) { m = document.createElement("div"); m.id = "modal"; m.className = "modal"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true"); document.body.appendChild(m); m.addEventListener("click", (e) => { if (e.target === m || e.target.closest("[data-close]")) m.classList.remove("open"); }); }
    m.innerHTML = `<div class="modal-box">${html}<button class="btn btn-ghost" data-close type="button">Fermer</button></div>`;
    m.classList.add("open");
    return m;
  };
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { const m = $("#modal"); m && m.classList.remove("open"); } });

  /* ================= cartes ================= */
  L.card = function (l, opt) {
    opt = opt || {};
    const favOn = L.favs().includes(l.id);
    const where = [l.quartier, l.ville].filter(Boolean).join(", ");
    const url = "annonce.html?id=" + encodeURIComponent(l.id);
    const second = l.photos && l.photos[1] ? `<img class="alt" src="${esc(L.thumb(l.photos[1]))}" alt="" loading="lazy" decoding="async">` : "";
    return `<article class="card">
      <div class="card-media">
        <img src="${esc(L.thumb(L.photoOf(l)))}" alt="${esc(l.type)} à ${esc(l.ville)}" loading="lazy" decoding="async">${second}
        ${l.exemple || l.verifie ? `<div class="card-badges">${l.verifie ? `<span class="badge badge-verif">${L.icon("shield")}Propriétaire vérifié</span>` : ""}${l.exemple ? '<span class="badge badge-dark">Exemple</span>' : ""}</div>` : ""}
        <button class="fav" type="button" data-fav="${esc(l.id)}" aria-pressed="${favOn}" aria-label="Ajouter « ${esc(l.titre)} » aux favoris">${L.icon("heart")}</button>
        <span class="price-chip ${l.periode} num">${L.money(l.prix)}<small>/ ${L.periodLabel(l.periode)}</small></span>
        ${opt.rank ? `<span class="badge badge-sun rank num" title="Rang parmi les loyers les plus bas">N° ${opt.rank}</span>` : ""}
      </div>
      <div class="card-body">
        <h3 class="card-title"><a href="${url}">${esc(l.titre)}</a></h3>
        <div class="loc">${L.icon("pin")}${esc(where)}</div>
        ${l.disponible ? `<div class="avail ${l.disponible <= new Date().toISOString().slice(0, 10) ? "now" : ""}">${l.disponible <= new Date().toISOString().slice(0, 10) ? "Disponible maintenant" : "Disponible dès le " + esc(L.dateFr(l.disponible))}</div>` : ""}
        <div class="specs num">
          ${l.type === "Terrain" ? `<span>${L.icon("trees")}Terrain</span>` : `<span>${L.icon("bed")}${l.chambres} ch.</span><span>${L.icon("bath")}${l.sdb} sdb</span>`}
          ${l.surface ? `<span>${L.icon("ruler")}${l.surface} m²</span>` : ""}
        </div>
      </div>
    </article>`;
  };

  /* ================= en-tête & pied de page ================= */
  function curSwitch() { const c = L.cur(); return ["USD", "HTG"].map((x) => `<button type="button" data-cur="${x}" aria-pressed="${c === x}">${x}</button>`).join(""); }
  function header() {
    const page = document.body.dataset.page || "";
    const s = L.session();
    const cur = (p) => (page === p ? ' aria-current="page"' : "");
    const userBlock = s
      ? `<a class="user-chip" href="espace.html" title="Mon espace" aria-label="Mon espace">${s.picture ? `<img class="avatar" src="${esc(s.picture)}" alt="" referrerpolicy="no-referrer">` : `<span class="avatar">${esc((s.name || "?")[0].toUpperCase())}</span>`}<span class="hide-sm">${esc((s.name || "").split(" ")[0])}</span></a>`
      : `<a class="btn btn-primary" href="connexion.html" aria-label="Se connecter">${L.icon("login")}<span>Se connecter</span></a>`;
    return `<div class="container"><div class="header-bar">
      <a class="logo" href="index.html" aria-label="LakayRent, accueil">${L.logoMark}<span><span class="logo-name">Lakay<span>Rent</span></span><span class="logo-tag">Louez malin, vivez mieux</span></span></a>
      <nav class="main-nav" id="mainNav" aria-label="Navigation principale">
        <div class="dropdown" id="ddMaisons">
          <button class="nav-link" type="button" aria-expanded="false"${cur("annonces")}>${L.icon("search")}<span class="lbl-long">Explorer les logements</span><span class="lbl-short">Explorer</span> ${L.icon("chevron")}</button>
          <div class="dropdown-menu">
            <a href="annonces.html">${L.icon("search")}Toutes les annonces</a>
            <a href="annonces.html?periode=mois">${L.icon("calendar")}Location au mois</a>
            <a href="annonces.html?periode=nuit">${L.icon("clock")}Location à la nuit</a>
            ${L.TYPES.map((t) => `<a href="annonces.html?type=${encodeURIComponent(t.v)}">${L.icon(t.icon)}${t.pl}</a>`).join("")}
          </div>
        </div>
        <a class="nav-link" href="carte.html"${cur("carte")}>${L.icon("map")}Carte des prix</a>
        <a class="nav-link" href="index.html#comment">${L.icon("help")}Comment ça marche</a>
        <a class="nav-link" href="a-propos.html"${cur("apropos")}>${L.icon("info")}À propos</a>
        <a class="nav-link mobile-only" href="espace.html#favoris">${L.icon("heart")}Mes favoris</a>
        <a class="nav-link mobile-only" href="a-propos.html#contact">${L.icon("mail")}Contact</a>
        <div class="nav-cur mobile-only" role="group" aria-label="Devise d'affichage">${curSwitch()}</div>
      </nav>
      <div class="header-actions">
        <div class="cur-switch hide-sm" role="group" aria-label="Devise d'affichage">${curSwitch()}</div>
        <a class="icon-btn hide-sm" href="espace.html#favoris" aria-label="Mes favoris">${L.icon("heart")}</a>
        <a class="btn btn-sun btn-post" href="${s ? "espace.html#publier" : "connexion.html?role=proprietaire"}">${L.icon("plus")}<span class="lbl-long">Déposer une annonce</span><span class="lbl-short">Publier</span></a>
        ${userBlock}
        <button class="icon-btn burger" type="button" id="burger" aria-label="Ouvrir le menu" aria-expanded="false">${L.icon("menu")}</button>
      </div>
    </div></div>`;
  }
  function footer() {
    const soc = [["facebook", CFG.FACEBOOK_URL, "Facebook"], ["youtube", CFG.YOUTUBE_URL, "YouTube"], ["whatsapp", CFG.WHATSAPP_URL, "WhatsApp"]].filter((x) => x[1]);
    return `<svg class="wave" viewBox="0 0 1440 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40V22C180 2 360 0 540 14s360 26 540 12 270-24 360-20v34z" fill="#13296B"/></svg>
    <div class="container">
      <div class="footer-top"><div class="tagline">LakayRent, plus qu'un site… une solution pour tous !</div>
        <div class="socials">${soc.map(([i, u, n]) => `<a href="${esc(u)}" aria-label="${n}" rel="noopener" target="_blank">${L.icon(i)}</a>`).join("")}${L.flag}</div></div>
      <div class="footer-cols">
        <div><h4>LakayRent</h4><p>Des propriétaires en Haïti louent leurs maisons, appartements, villas et terrains à des locataires du monde entier. Les annonces sont classées du loyer le plus bas au plus élevé.</p></div>
        <div><h4>Louer</h4><a href="annonces.html">Toutes les annonces</a><a href="annonces.html?periode=mois">Location au mois</a><a href="annonces.html?periode=nuit">Location à la nuit</a><a href="carte.html">Carte des prix</a></div>
        <div><h4>Propriétaires</h4><a href="connexion.html?role=proprietaire">Créer mon compte</a><a href="espace.html#publier">Publier une annonce</a><a href="a-propos.html#aide">Conseils</a></div>
        <div><h4>Aide</h4><a href="a-propos.html#aide">Questions fréquentes</a><a href="a-propos.html#contact">Nous contacter</a><a href="a-propos.html">À propos</a><a href="confidentialite.html">Confidentialité</a></div>
      </div>
      <svg class="skyline" viewBox="0 0 1200 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 60V40l60-14 50 10 70-22 60 18 40-8 20-10 10-14h4l2-8 2 8h4l10 14 20 10 40 8 30-10 50 6 60-20 80 18 70-12 60 10 80-16 70 14 60-6 70 10 80-18 60 16 40-6v52z" fill="#fff"/></svg>
      <div class="copy"><span>© ${new Date().getFullYear()} LakayRent · Haïti · Photos : <a href="https://unsplash.com" target="_blank" rel="noopener" style="color:inherit">Unsplash</a></span><span>${DEMO ? "Mode démo : les données restent dans votre navigateur" : "Connexion sécurisée avec Google"}</span></div>
    </div>`;
  }
  function mountChrome() {
    const h = $("#site-header"); if (h) { h.className = "site-header"; h.innerHTML = header(); }
    const f = $("#site-footer"); if (f) { f.className = "site-footer"; f.innerHTML = footer(); }
    const dd = $("#ddMaisons");
    if (dd) {
      const b = dd.querySelector("button");
      b.addEventListener("click", (e) => { e.stopPropagation(); const o = dd.classList.toggle("open"); b.setAttribute("aria-expanded", o); });
      document.addEventListener("click", () => { dd.classList.remove("open"); b.setAttribute("aria-expanded", "false"); });
    }
    $$("[data-cur]").forEach((b) => b.addEventListener("click", () => { if (b.dataset.cur !== L.cur()) L.setCur(b.dataset.cur); }));
    const burger = $("#burger");
    if (burger) burger.addEventListener("click", () => { const o = $("#mainNav").classList.toggle("open"); burger.setAttribute("aria-expanded", o); });
  }

  /* Liquid glass : pastille glissante des contrôles segmentés + reflet au clic */
  function glassSeg(seg){
    if (seg.dataset.lg) return; seg.dataset.lg = "1";
    const th = document.createElement("span"); th.className = "seg-thumb"; th.setAttribute("aria-hidden","true"); seg.prepend(th);
    const btns = () => [...seg.querySelectorAll("button")];
    const place = () => {
      const on = btns().find(b => b.getAttribute("aria-pressed") === "true" || b.getAttribute("aria-selected") === "true");
      if (!on) { th.style.width = "0"; return; }
      th.style.width = on.offsetWidth + "px"; th.style.transform = "translateX(" + on.offsetLeft + "px)";
    };
    place(); requestAnimationFrame(() => seg.classList.add("lg-ready"));
    new MutationObserver(place).observe(seg, { subtree:true, attributes:true, attributeFilter:["aria-pressed","aria-selected"] });
    if ("ResizeObserver" in window) new ResizeObserver(place).observe(seg);
    seg.addEventListener("pointerdown", () => seg.classList.add("lg-press"));
    ["pointerup","pointerleave","pointercancel"].forEach(e => seg.addEventListener(e, () => seg.classList.remove("lg-press")));
  }
  function glassAll(){
    document.querySelectorAll(".seg").forEach(glassSeg);
    document.querySelectorAll(".btn,.nav-link,.cat,.g-all,.city").forEach(el => el.classList.add("lg-tap"));
  }
  document.addEventListener("pointerdown", (e) => {
    const el = e.target.closest && e.target.closest(".btn,.nav-link,.cat,.g-all,.city");
    if (!el) return; el.classList.add("lg-tap");
    const r = el.getBoundingClientRect();
    el.style.setProperty("--lx", (e.clientX - r.left) + "px"); el.style.setProperty("--ly", (e.clientY - r.top) + "px");
    el.classList.add("lg-on"); const off = () => { el.classList.remove("lg-on"); };
    el.addEventListener("pointerup", off, { once:true }); el.addEventListener("pointerleave", off, { once:true }); setTimeout(off, 600);
  }, { passive:true });
  L.glass = glassAll;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(glassAll)); else setTimeout(glassAll);
  new MutationObserver(() => { if (document.querySelector(".seg:not([data-lg])")) glassAll(); }).observe(document.documentElement, { childList:true, subtree:true });

  /* ===== Listes déroulantes sur mesure (remplacent l'affichage natif, gardent le <select> pour la logique) ===== */
  const VAL = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value");
  const IDX = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "selectedIndex");
  let openSel = null;
  function optIcon(o) {
    if (o.dataset.icon) return o.dataset.icon;
    const t = o.textContent.trim();
    const ty = L.TYPES.find(x => x.v === t || x.pl === t || x.v === o.value);
    if (ty) return ty.icon;
    if (/^Tout Haïti$/.test(t)) return "map";
    if (L.VILLES.includes(t) || L.VILLES.includes(o.value)) return "pin";
    if (/^Tous|^Toutes/.test(t)) return "home";
    return "";
  }
  function enhanceSelect(sel) {
    if (sel.dataset.lsel || sel.dataset.native !== undefined || sel.multiple) return;
    sel.dataset.lsel = "1";
    const minimal = !!sel.closest(".sb-field");
    const wrap = document.createElement("div");
    wrap.className = "lsel" + (minimal ? " lsel-min" : "");
    if (sel.style.width) wrap.style.width = sel.style.width;
    sel.parentNode.insertBefore(wrap, sel); wrap.appendChild(sel);
    sel.classList.add("lsel-native"); sel.tabIndex = -1; sel.setAttribute("aria-hidden", "true");
    const uid = "ls" + Math.random().toString(36).slice(2, 8);
    const btn = document.createElement("button");
    btn.type = "button"; btn.className = "lsel-btn"; btn.id = sel.id ? sel.id + "-btn" : uid + "b";
    btn.setAttribute("aria-haspopup", "listbox"); btn.setAttribute("aria-expanded", "false");
    const lab = sel.id && document.querySelector(`label[for="${sel.id}"]`);
    if (lab) { lab.id = lab.id || uid + "l"; btn.setAttribute("aria-labelledby", lab.id + " " + btn.id); lab.addEventListener("click", e => { e.preventDefault(); btn.focus(); open(); }); }
    else if (sel.getAttribute("aria-label")) btn.setAttribute("aria-label", sel.getAttribute("aria-label"));
    btn.innerHTML = `<span class="lsel-val"></span>${L.icon("chevron", "lsel-chev")}`;
    wrap.appendChild(btn);
    if (minimal) { const f = sel.closest(".sb-field"); f.addEventListener("click", e => { if (!btn.contains(e.target) && !(pop && pop.contains(e.target))) { e.preventDefault(); btn.focus(); open(); } }); }
    const sync = () => { const o = sel.options[sel.selectedIndex]; btn.querySelector(".lsel-val").textContent = o ? o.textContent : ""; wrap.classList.toggle("is-set", !!(o && o.value)); };
    Object.defineProperty(sel, "value", { configurable: true, get() { return VAL.get.call(this); }, set(v) { VAL.set.call(this, v); sync(); } });
    Object.defineProperty(sel, "selectedIndex", { configurable: true, get() { return IDX.get.call(this); }, set(v) { IDX.set.call(this, v); sync(); } });
    new MutationObserver(sync).observe(sel, { childList: true, subtree: true, characterData: true });
    sel.addEventListener("change", sync); sync();
    sel.addEventListener("invalid", () => { wrap.classList.add("is-invalid"); btn.focus(); });

    let pop, list, search, active = -1, items = [], q = "";
    function build() {
      pop = document.createElement("div"); pop.className = "lsel-pop"; pop.id = uid + "p";
      const many = sel.options.length > 9;
      pop.innerHTML = (many ? `<div class="lsel-search">${L.icon("search")}<input type="text" placeholder="Rechercher…" aria-label="Filtrer la liste" autocomplete="off" spellcheck="false"></div>` : "")
        + `<ul class="lsel-list" role="listbox" id="${uid}x" tabindex="-1"></ul>`;
      if (lab) pop.querySelector("ul").setAttribute("aria-labelledby", lab.id);
      document.body.appendChild(pop);
      list = pop.querySelector("ul"); search = pop.querySelector("input");
      if (search) {
        search.addEventListener("input", () => { q = search.value; render(); });
        search.addEventListener("keydown", keys);
      }
      list.addEventListener("keydown", keys);
      list.addEventListener("pointermove", e => { const li = e.target.closest("li[role=option]"); if (li) setActive(items.indexOf(li), false); });
      list.addEventListener("click", e => { const li = e.target.closest("li[role=option]"); if (li) choose(+li.dataset.i); });
    }
    const norm = t => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    function render() {
      const nq = norm(q.trim());
      const opts = [...sel.options].map((o, i) => ({ o, i })).filter(({ o }) => !o.hidden && (!nq || norm(o.textContent).includes(nq)));
      list.innerHTML = opts.length ? opts.map(({ o, i }) => {
        const ic = optIcon(o), on = i === sel.selectedIndex;
        return `<li role="option" id="${uid}o${i}" data-i="${i}" aria-selected="${on}"${o.disabled ? ' aria-disabled="true"' : ""}>`
          + (ic ? `<span class="lsel-ic">${L.icon(ic)}</span>` : "")
          + `<span class="lsel-t">${L.esc(o.textContent)}</span>`
          + (o.dataset.meta ? `<span class="lsel-meta num">${L.esc(o.dataset.meta)}</span>` : "")
          + `<span class="lsel-ok">${L.icon("check")}</span></li>`;
      }).join("") : `<li class="lsel-empty">Aucun résultat pour « ${L.esc(q)} »</li>`;
      items = [...list.querySelectorAll("li[role=option]")];
      const cur = items.findIndex(li => +li.dataset.i === sel.selectedIndex);
      setActive(nq ? 0 : Math.max(cur, 0), true);
    }
    function setActive(i, scroll) {
      if (!items.length) { active = -1; return; }
      active = Math.max(0, Math.min(items.length - 1, i));
      items.forEach((li, k) => li.classList.toggle("is-active", k === active));
      const li = items[active]; (search || list).setAttribute("aria-activedescendant", li.id);
      if (scroll) li.scrollIntoView({ block: "nearest" });
    }
    function place() {
      const r = (minimal ? sel.closest(".sb-field") : btn).getBoundingClientRect(), mobile = innerWidth <= 640;
      pop.classList.toggle("is-sheet", mobile);
      if (mobile) { pop.style.cssText = ""; return; }
      const w = Math.min(Math.max(r.width, 310), innerWidth - 16), left = Math.min(Math.max(8, r.left), innerWidth - w - 8);
      const below = innerHeight - r.bottom - 12, above = r.top - 12, up = below < 260 && above > below;
      pop.style.left = left + "px"; pop.style.width = w + "px";
      pop.style.maxHeight = Math.min(380, (up ? above : below) - 8) + "px";
      if (up) { pop.style.top = ""; pop.style.bottom = (innerHeight - r.top + 8) + "px"; pop.classList.add("is-up"); }
      else { pop.style.bottom = ""; pop.style.top = (r.bottom + 8) + "px"; pop.classList.remove("is-up"); }
    }
    function open() {
      if (openSel && openSel !== api) openSel.close(false);
      if (!pop) build();
      q = ""; if (search) search.value = "";
      render(); place(); openSel = api;
      document.documentElement.classList.toggle("lsel-lock", innerWidth <= 640);
      pop.classList.add("is-open"); wrap.classList.add("is-open"); btn.setAttribute("aria-expanded", "true");
      btn.setAttribute("aria-controls", list.id);
      requestAnimationFrame(() => { (search && innerWidth > 640 ? search : list).focus({ preventScroll: true }); items[active] && items[active].scrollIntoView({ block: "nearest" }); });
    }
    function close(refocus) {
      if (!pop || !pop.classList.contains("is-open")) return;
      pop.classList.remove("is-open"); wrap.classList.remove("is-open"); btn.setAttribute("aria-expanded", "false");
      document.documentElement.classList.remove("lsel-lock");
      if (openSel === api) openSel = null;
      if (refocus !== false) btn.focus({ preventScroll: true });
    }
    function choose(i) {
      const o = sel.options[i]; if (!o || o.disabled) return;
      const changed = sel.selectedIndex !== i;
      sel.selectedIndex = i; wrap.classList.remove("is-invalid");
      if (changed) { sel.dispatchEvent(new Event("input", { bubbles: true })); sel.dispatchEvent(new Event("change", { bubbles: true })); }
      close();
    }
    let ta = "", taT;
    function keys(e) {
      const k = e.key;
      if (k === "ArrowDown") { e.preventDefault(); setActive(active + 1, true); }
      else if (k === "ArrowUp") { e.preventDefault(); setActive(active - 1, true); }
      else if (k === "Home" && e.target === list) { e.preventDefault(); setActive(0, true); }
      else if (k === "End" && e.target === list) { e.preventDefault(); setActive(items.length - 1, true); }
      else if (k === "PageDown") { e.preventDefault(); setActive(active + 6, true); }
      else if (k === "PageUp") { e.preventDefault(); setActive(active - 6, true); }
      else if (k === "Enter" || (k === " " && e.target === list)) { e.preventDefault(); if (items[active]) choose(+items[active].dataset.i); }
      else if (k === "Escape") { e.preventDefault(); close(); }
      else if (k === "Tab") { close(false); }
      else if (e.target === list && k.length === 1 && !e.ctrlKey && !e.metaKey) {
        ta += norm(k); clearTimeout(taT); taT = setTimeout(() => ta = "", 600);
        const j = items.findIndex(li => norm(li.textContent).startsWith(ta)); if (j >= 0) setActive(j, true);
      }
    }
    btn.addEventListener("click", () => (pop && pop.classList.contains("is-open")) ? close() : open());
    btn.addEventListener("keydown", e => {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) { e.preventDefault(); open(); }
    });
    const api = { close, place, contains: n => wrap.contains(n) || (pop && pop.contains(n)) };
  }
  document.addEventListener("pointerdown", e => { if (openSel && !openSel.contains(e.target)) openSel.close(false); }, true);
  addEventListener("resize", () => openSel && openSel.place());
  addEventListener("scroll", () => openSel && innerWidth > 640 && openSel.place(), { passive: true, capture: true });
  function enhanceAll() { document.querySelectorAll("select").forEach(enhanceSelect); }
  L.enhanceSelects = enhanceAll;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(enhanceAll)); else setTimeout(enhanceAll);
  new MutationObserver(() => { if (document.querySelector("select:not([data-lsel]):not([data-native]):not([multiple])")) enhanceAll(); }).observe(document.documentElement, { childList: true, subtree: true });

  /* Lentille de verre qui suit le survol dans un groupe (catégories…) */
  L.lens = function (box, sel) {
    if (!box || box.dataset.lens) return; box.dataset.lens = "1";
    const lens = document.createElement("span"); lens.className = "glass-lens"; lens.setAttribute("aria-hidden", "true"); box.prepend(lens);
    let cur = null;
    const to = (el) => {
      if (!el) { lens.classList.remove("on"); cur = null; return; }
      const b = box.getBoundingClientRect(), r = el.getBoundingClientRect();
      const first = !lens.classList.contains("on");
      if (first) lens.style.transition = "none";
      lens.style.width = r.width + "px"; lens.style.height = r.height + "px";
      lens.style.transform = `translate(${r.left - b.left}px,${r.top - b.top}px)`;
      if (first) { lens.offsetWidth; lens.style.transition = ""; }
      lens.classList.add("on"); cur = el;
    };
    box.addEventListener("pointerover", e => { const el = e.target.closest(sel); if (el && el !== cur) to(el); });
    box.addEventListener("pointerleave", () => to(null));
    box.addEventListener("focusin", e => { const el = e.target.closest(sel); if (el) to(el); });
    box.addEventListener("focusout", e => { if (!box.contains(e.relatedTarget)) to(null); });
    box.addEventListener("pointermove", e => { const b = box.getBoundingClientRect(); box.style.setProperty("--mx", (e.clientX - b.left) + "px"); box.style.setProperty("--my", (e.clientY - b.top) + "px"); }, { passive: true });
    box.addEventListener("pointerdown", e => { if (e.target.closest(sel)) lens.classList.add("press"); });
    ["pointerup", "pointercancel", "pointerleave"].forEach(t => box.addEventListener(t, () => lens.classList.remove("press")));
    addEventListener("resize", () => cur && to(cur));
  };

  /* ===== Panneaux ancrés (autocomplétion, budget) ===== */
  function anchorPop(pop, el, minW) {
    const r = el.getBoundingClientRect();
    const w = Math.min(Math.max(r.width, minW || 300), innerWidth - 16), left = Math.min(Math.max(8, r.left), innerWidth - w - 8);
    const below = innerHeight - r.bottom - 12, above = r.top - 12, up = below < 240 && above > below;
    pop.style.left = left + "px"; pop.style.width = w + "px"; pop.style.maxHeight = Math.min(420, (up ? above : below) - 8) + "px";
    if (up) { pop.style.top = ""; pop.style.bottom = (innerHeight - r.top + 8) + "px"; pop.classList.add("is-up"); }
    else { pop.style.bottom = ""; pop.style.top = (r.bottom + 8) + "px"; pop.classList.remove("is-up"); }
  }
  const fold = (t) => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const hiMatch = (t, q) => { if (!q) return esc(t); const i = fold(t).indexOf(fold(q)); return i < 0 ? esc(t) : esc(t.slice(0, i)) + "<mark>" + esc(t.slice(i, i + q.length)) + "</mark>" + esc(t.slice(i + q.length)); };

  /* Localisation : villes, communes et quartiers, avec autocomplétion */
  L.placePicker = function (input, opt) {
    opt = opt || {};
    const anchor = input.closest(".sb-field") || input;
    let cities = L.VILLES.map((v) => ({ kind: "ville", label: v, ville: v, n: 0 })), hoods = [], state = {}, items = [], active = -1;
    const pop = document.createElement("div"); pop.className = "lsel-pop ac-pop"; const lid = "ac" + Math.random().toString(36).slice(2, 7);
    pop.innerHTML = `<ul class="lsel-list" role="listbox" id="${lid}"></ul>`; document.body.appendChild(pop);
    const list = pop.firstChild;
    input.setAttribute("role", "combobox"); input.setAttribute("aria-autocomplete", "list"); input.setAttribute("aria-expanded", "false"); input.setAttribute("aria-controls", lid);
    function setData(listings) {
      const cnt = {}, hq = {};
      listings.forEach((l) => { cnt[l.ville] = (cnt[l.ville] || 0) + 1; if (l.quartier && fold(l.quartier) !== fold(l.ville)) { const k = l.quartier + "|" + l.ville; hq[k] = (hq[k] || 0) + 1; } });
      const vs = Array.from(new Set(L.VILLES.concat(Object.keys(cnt))));
      cities = vs.map((v) => ({ kind: "ville", label: v, ville: v, n: cnt[v] || 0 }));
      hoods = Object.keys(hq).map((k) => { const [q, v] = k.split("|"); return { kind: "quartier", label: q, ville: v, n: hq[k] }; });
      if (opt.initial) set(opt.initial);
    }
    function set(v) { state = v || {}; input.value = state.ville || state.q || ""; }
    function rows() {
      const q = input.value.trim(), fq = fold(q);
      if (!fq) return [{ kind: "all", label: "Tout Haïti", n: cities.reduce((a, c) => a + c.n, 0) }].concat(cities.slice().sort((a, b) => b.n - a.n).slice(0, 6));
      const m = (x) => fold(x.label).includes(fq), starts = (x) => fold(x.label).startsWith(fq) ? 0 : 1;
      const c = cities.filter(m).sort((a, b) => starts(a) - starts(b) || b.n - a.n).slice(0, 5);
      const h = hoods.filter((x) => m(x) || fold(x.ville).includes(fq)).sort((a, b) => starts(a) - starts(b) || b.n - a.n).slice(0, 6);
      return c.concat(h).concat([{ kind: "text", label: q }]);
    }
    function render() {
      const q = input.value.trim(); items = rows();
      list.innerHTML = items.map((it, i) => {
        const ic = it.kind === "all" ? "map" : it.kind === "text" ? "search" : it.kind === "quartier" ? "home" : "pin";
        const sub = it.kind === "quartier" ? `Quartier · ${esc(it.ville)}` : it.kind === "ville" ? "Ville / commune" : it.kind === "text" ? "Rechercher ce mot dans les annonces" : "Toutes les villes";
        const title = it.kind === "text" ? `Rechercher « ${esc(it.label)} »` : hiMatch(it.label, it.kind === "all" ? "" : q);
        return `<li role="option" id="${lid}o${i}" data-i="${i}" aria-selected="false"><span class="lsel-ic">${L.icon(ic)}</span><span class="lsel-t"><span class="ac-t">${title}</span><small class="ac-s">${sub}</small></span>${it.n ? `<span class="lsel-meta num">${it.n}</span>` : ""}</li>`;
      }).join("");
      setActive(q ? 0 : -1);
    }
    function setActive(i) {
      const lis = [...list.children]; active = lis.length ? Math.max(-1, Math.min(lis.length - 1, i)) : -1;
      lis.forEach((li, k) => li.classList.toggle("is-active", k === active));
      if (active >= 0) { input.setAttribute("aria-activedescendant", lis[active].id); lis[active].scrollIntoView({ block: "nearest" }); } else input.removeAttribute("aria-activedescendant");
    }
    function open() { render(); anchorPop(pop, anchor, 320); pop.classList.add("is-open"); input.setAttribute("aria-expanded", "true"); anchor.classList.add("is-open"); }
    function close() { pop.classList.remove("is-open"); input.setAttribute("aria-expanded", "false"); anchor.classList.remove("is-open"); }
    function pick(i) {
      const it = items[i]; if (!it) return;
      if (it.kind === "all") set({}); else if (it.kind === "ville") set({ ville: it.ville }); else if (it.kind === "quartier") { state = { q: it.label, ville: it.ville }; input.value = it.label + ", " + it.ville; } else set({ q: it.label });
      close(); input.dispatchEvent(new CustomEvent("place", { bubbles: true, detail: get() }));
    }
    function get() {
      const v = input.value.trim();
      if (!v) return {};
      if (state.ville && !state.q && fold(v) === fold(state.ville)) return { ville: state.ville };
      if (state.q && state.ville && fold(v) === fold(state.q + ", " + state.ville)) return { ville: state.ville, q: state.q };
      const c = cities.find((x) => fold(x.label) === fold(v)); if (c) return { ville: c.ville };
      return { q: v };
    }
    input.addEventListener("focus", open);
    input.addEventListener("click", () => { if (!pop.classList.contains("is-open")) open(); });
    input.addEventListener("input", () => { state = {}; open(); });
    input.addEventListener("keydown", (e) => {
      const isOpen = pop.classList.contains("is-open");
      if (e.key === "ArrowDown") { e.preventDefault(); isOpen ? setActive(active + 1) : open(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); setActive(active - 1); }
      else if (e.key === "Enter" && isOpen && active >= 0) { e.preventDefault(); pick(active); }
      else if (e.key === "Escape") { close(); }
      else if (e.key === "Tab") close();
    });
    list.addEventListener("pointerdown", (e) => e.preventDefault());
    list.addEventListener("click", (e) => { const li = e.target.closest("li[role=option]"); if (li) pick(+li.dataset.i); });
    list.addEventListener("pointermove", (e) => { const li = e.target.closest("li[role=option]"); if (li) setActive(+li.dataset.i); });
    document.addEventListener("pointerdown", (e) => { if (!anchor.contains(e.target) && !pop.contains(e.target)) close(); }, true);
    addEventListener("resize", () => pop.classList.contains("is-open") && anchorPop(pop, anchor, 320));
    addEventListener("scroll", () => pop.classList.contains("is-open") && anchorPop(pop, anchor, 320), { passive: true, capture: true });
    if (opt.initial) set(opt.initial);
    return { get, set, setData, close };
  };

  /* Budget : minimum et maximum, saisis dans la devise affichée, gardés en USD */
  L.budgetPicker = function (btn, valEl, opt) {
    opt = opt || {};
    let min = Number(opt.min) || 0, max = Number(opt.max) || 0;
    const anchor = btn.closest(".sb-field") || btn, c = L.cur();
    const presets = [[0, 250], [250, 500], [500, 1000], [1000, 2500], [2500, 0]];
    const pop = document.createElement("div"); pop.className = "lsel-pop bud-pop"; pop.setAttribute("role", "dialog"); pop.setAttribute("aria-label", "Budget");
    const fmtIn = (usd) => usd ? String(Math.round(L.toCur(usd))) : "";
    pop.innerHTML = `<div class="bud">
      <div class="bud-row"><label>Minimum<span class="bud-in"><input type="number" min="0" inputmode="numeric" placeholder="0" id="budMin"><em>${c}</em></span></label>
      <span class="bud-dash" aria-hidden="true">–</span>
      <label>Maximum<span class="bud-in"><input type="number" min="0" inputmode="numeric" placeholder="Sans limite" id="budMax"><em>${c}</em></span></label></div>
      <div class="bud-chips" role="group" aria-label="Fourchettes rapides">${presets.map(([a, b], i) => `<button type="button" data-p="${i}">${b ? (a ? L.money(a) + " – " + L.money(b) : "Jusqu'à " + L.money(b)) : "Plus de " + L.money(a)}</button>`).join("")}</div>
      <p class="bud-note">Comparé au prix affiché de chaque annonce (par mois ou par nuit).${c === "HTG" ? ` Taux indicatif : 1 USD = ${L.RATE.toLocaleString("fr-FR")} HTG (BRH).` : ""}</p>
      <div class="bud-act"><button type="button" class="btn btn-ghost btn-sm" data-act="clear">Effacer</button><button type="button" class="btn btn-primary btn-sm" data-act="ok">Valider</button></div></div>`;
    document.body.appendChild(pop);
    const iMin = pop.querySelector("#budMin"), iMax = pop.querySelector("#budMax");
    iMin.removeAttribute("id"); iMax.removeAttribute("id");
    function label() {
      if (!min && !max) return "Aucune limite";
      if (min && max) return L.money(min) + " – " + L.money(max);
      return max ? "Jusqu'à " + L.money(max) : "Dès " + L.money(min);
    }
    function show() { valEl.textContent = label(); anchor.classList.toggle("is-set", !!(min || max)); [...pop.querySelectorAll("[data-p]")].forEach((b) => { const [a, z] = presets[+b.dataset.p]; b.setAttribute("aria-pressed", a === min && z === max); }); }
    function read() { min = Math.round(L.fromCur(Number(iMin.value) || 0)); max = Math.round(L.fromCur(Number(iMax.value) || 0)); if (min && max && min > max) [min, max] = [max, min]; }
    function open() { iMin.value = fmtIn(min); iMax.value = fmtIn(max); show(); anchorPop(pop, anchor, 340); pop.classList.add("is-open"); btn.setAttribute("aria-expanded", "true"); anchor.classList.add("is-open"); setTimeout(() => (innerWidth > 640 ? iMax : btn).focus({ preventScroll: true }), 30); }
    function close(apply) { if (!pop.classList.contains("is-open")) return; if (apply) { read(); show(); btn.dispatchEvent(new CustomEvent("budget", { bubbles: true, detail: { min, max } })); } pop.classList.remove("is-open"); btn.setAttribute("aria-expanded", "false"); anchor.classList.remove("is-open"); }
    btn.addEventListener("click", () => (pop.classList.contains("is-open") ? close(true) : open()));
    pop.addEventListener("click", (e) => {
      const p = e.target.closest("[data-p]"), a = e.target.closest("[data-act]");
      if (p) { [min, max] = presets[+p.dataset.p]; iMin.value = fmtIn(min); iMax.value = fmtIn(max); show(); close(true); btn.focus(); }
      if (a) { if (a.dataset.act === "clear") { iMin.value = iMax.value = ""; } close(true); btn.focus(); }
    });
    pop.addEventListener("keydown", (e) => { if (e.key === "Escape") { close(false); btn.focus(); } if (e.key === "Enter" && e.target.tagName === "INPUT") { e.preventDefault(); close(true); btn.focus(); } });
    document.addEventListener("pointerdown", (e) => { if (!anchor.contains(e.target) && !pop.contains(e.target)) close(true); }, true);
    addEventListener("resize", () => pop.classList.contains("is-open") && anchorPop(pop, anchor, 340));
    addEventListener("scroll", () => pop.classList.contains("is-open") && anchorPop(pop, anchor, 340), { passive: true, capture: true });
    show();
    return { get: () => ({ min, max }), set: (a, b) => { min = Number(a) || 0; max = Number(b) || 0; show(); } };
  };
  L.refreshHeader = mountChrome;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mountChrome); else mountChrome();
})();
