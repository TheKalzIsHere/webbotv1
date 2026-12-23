import { tierBadge } from "./premium.js?v=20261223m";
/* Kallparker MD — satu file script (config + notifikasi + Firebase malas + aplikasi + efek). */
import { initChat } from "./chat.js?v=20261223m";
let Chat = null;   // diisi di bawah setelah S/api/go/esc/toast siap (lihat dekat route())
/* ===== efek & animasi ===== */
/* Kallparker MD — mesin efek (fx.js) — versi RINGAN
   Berdiri sendiri (tidak mengubah app.js). Dibuang dari versi berat: tilt 3D, tombol magnetik, orb kursor (rAF terus-menerus),
   partikel ber-shadow & garis ke kursor, interval pemantau marquee. Partikel hanya di desktop berspek cukup;
   HP cukup latar gradient + reveal + ripple. */
(() => {
  "use strict";
  if (window.__yuukaFx) return; window.__yuukaFx = true;

  const doc = document, root = doc.documentElement;
  const $ = (s, r = doc) => r.querySelector(s);
  const RM = window.matchMedia("(prefers-reduced-motion: reduce)");
  const FINE = window.matchMedia("(hover: hover) and (pointer: fine)");
  const mk = (tag, cls, parent) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (parent) parent.appendChild(e); return e; };
  const mouse = { x: -999, y: -999, on: false };
  const STRONG = false;   // versi ringan: tanpa partikel/parallax/percikan

  /* ---------- 1. latar ---------- */
  function buildBackground() {
    if ($(".fx-bg")) return;
    const bg = mk("div", "fx-bg"); bg.setAttribute("aria-hidden", "true");
    ["b b1", "b b2", "grid"].forEach((c) => mk("div", c, bg));
    doc.body.prepend(bg);
  }

  /* ---------- 2. partikel (desktop saja, ringan) ---------- */
  function particles() {
    const cv = mk("canvas"); cv.id = "fx-canvas"; cv.setAttribute("aria-hidden", "true"); doc.body.prepend(cv);
    const ctx = cv.getContext("2d"); if (!ctx) return;
    let W = 0, H = 0, P = [], col = "255,138,31", raf = 0, last = 0;
    const readColor = () => {
      const v = getComputedStyle(root).getPropertyValue("--accent-2").trim();
      if (v[0] === "#") { const h = v.length === 4 ? "#" + [...v.slice(1)].map((c) => c + c).join("") : v; const n = parseInt(h.slice(1), 16); col = `${n >> 16},${(n >> 8) & 255},${n & 255}`; }
    };
    const spawn = (any) => ({ x: Math.random() * W, y: any ? Math.random() * H : H + 8, r: Math.random() * 1.4 + 0.6, vx: (Math.random() - 0.5) * 0.2, vy: -(Math.random() * 0.26 + 0.06) });
    const size = () => {
      W = cv.width = innerWidth; H = cv.height = innerHeight;      // tanpa devicePixelRatio: cukup untuk titik kecil, jauh lebih hemat
      const n = Math.min(34, Math.round((W * H) / 42000));
      while (P.length < n) P.push(spawn(true)); P.length = n;
    };
    const LINK = 100, L2 = LINK * LINK;
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      if (now - last < 33) return; last = now;                      // ±30fps
      ctx.clearRect(0, 0, W, H);
      const a0 = root.dataset.theme === "light" ? 0.3 : 0.55;
      ctx.fillStyle = `rgba(${col},${a0})`;
      ctx.beginPath();
      for (let i = 0; i < P.length; i++) {
        const p = P[i]; p.x += p.vx; p.y += p.vy;
        if (mouse.on) { const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy; if (d2 < 14400) { const d = Math.sqrt(d2) || 1, f = (120 - d) / 120; p.x += (dx / d) * f * 1.6; p.y += (dy / d) * f * 1.6; } }
        if (p.y < -10 || p.x < -10 || p.x > W + 10) { P[i] = spawn(false); continue; }
        ctx.moveTo(p.x + p.r, p.y); ctx.arc(p.x, p.y, p.r, 0, 6.2832);
      }
      ctx.fill();
      ctx.lineWidth = 1; ctx.strokeStyle = `rgba(${col},${a0 * 0.35})`;   // semua garis dalam SATU path (1 stroke, bukan ratusan)
      ctx.beginPath();
      for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
        const dx = P[i].x - P[j].x, dy = P[i].y - P[j].y;
        if (dx * dx + dy * dy < L2) { ctx.moveTo(P[i].x, P[i].y); ctx.lineTo(P[j].x, P[j].y); }
      }
      ctx.stroke();
    };
    const start = () => { if (!raf && !RM.matches) raf = requestAnimationFrame(frame); };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };
    readColor(); size(); start();
    let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(size, 200); });
    doc.addEventListener("visibilitychange", () => (doc.hidden ? stop() : start()));
    new MutationObserver(readColor).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    RM.addEventListener?.("change", () => (RM.matches ? (stop(), ctx.clearRect(0, 0, W, H)) : start()));
  }

  /* ---------- 3. progress scroll, tombol ke atas, parallax halus ---------- */
  function scrollFx() {
    const prog = mk("div", "fx-prog"); prog.setAttribute("aria-hidden", "true"); doc.body.appendChild(prog);
    const topBtn = mk("button", "fx-top"); topBtn.type = "button"; topBtn.setAttribute("aria-label", "Ke atas");
    topBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>'; doc.body.appendChild(topBtn);
    topBtn.addEventListener("click", () => scrollTo({ top: 0, behavior: RM.matches ? "auto" : "smooth" }));
    let ticking = false;
    const upd = () => {
      ticking = false;
      const h = Math.max(1, doc.documentElement.scrollHeight - innerHeight), y = scrollY;
      prog.style.transform = `scaleX(${Math.min(1, y / h)})`;
      if (STRONG) root.style.setProperty("--fx-sy", String(y));
      const hd = $(".top"); if (hd) hd.classList.toggle("fx-stuck", y > 8);
      topBtn.classList.toggle("on", y > 600);
    };
    addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(upd); } }, { passive: true });
    addEventListener("resize", upd);
    upd();
    if (FINE.matches) {
      addEventListener("pointermove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = true; }, { passive: true });
      root.addEventListener("pointerleave", () => { mouse.on = false; });
      addEventListener("blur", () => { mouse.on = false; });
    }
  }

  /* ---------- 4. hover: spotlight (di-throttle rAF, tanpa tilt/magnetik) ---------- */
  const SPOT = ".kpi, .feat > div, .plan, .stat, .card, .board, .chips > div, .tf-card, .steps li, .faq details, .about, .conn, .prof, .limit, .vip-ad";
  function hoverFx() {
    if (!FINE.matches || RM.matches) return;
    let pend = null, ev = null;
    const run = () => {
      const t = pend; pend = null; if (!t || !ev) return;
      if (!t.classList.contains("fx-spot")) { t.classList.add("fx-spot"); if (getComputedStyle(t).position === "static") t.style.position = "relative"; }
      const r = t.getBoundingClientRect();
      t.style.setProperty("--mx", ev.clientX - r.left + "px"); t.style.setProperty("--my", ev.clientY - r.top + "px");
    };
    doc.addEventListener("pointermove", (e) => {
      const t = e.target.closest ? e.target.closest(SPOT) : null; if (!t) return;
      ev = e; if (!pend) { pend = t; requestAnimationFrame(run); } else pend = t;
    }, { passive: true });
  }

  /* ---------- 5. ripple + percik kecil ---------- */
  const RIP = ".btn, .icon-btn, .seg button, .tabs a, .faq summary, .top nav a, .np-ask-b button, .eye";
  function clickFx() {
    if (RM.matches) return;
    doc.addEventListener("pointerdown", (e) => {
      if (e.button > 0) return;
      const el = e.target.closest ? e.target.closest(RIP) : null; if (!el || el.disabled) return;
      const r = el.getBoundingClientRect(), s = Math.max(r.width, r.height) * 2;
      let host = el.querySelector(":scope > .fx-rip-host");
      if (!host) { host = mk("span", "fx-rip-host", el); host.setAttribute("aria-hidden", "true"); if (getComputedStyle(el).position === "static") el.style.position = "relative"; }
      const d = mk("span", "fx-rip", host); d.style.cssText = `width:${s}px;height:${s}px;left:${e.clientX - r.left - s / 2}px;top:${e.clientY - r.top - s / 2}px`;
      setTimeout(() => d.remove(), 600);
      if (STRONG && el.matches(".btn.primary, .btn.google")) burst(e.clientX, e.clientY);
    }, { passive: true });
  }
  function burst(x, y) {
    if (!Element.prototype.animate) return;
    for (let i = 0; i < 6; i++) {
      const s = mk("i", "fx-spark", doc.body), a = (Math.PI * 2 * i) / 6 + Math.random() * 0.5, d = 28 + Math.random() * 30;
      s.style.left = x - 3 + "px"; s.style.top = y - 3 + "px";
      const an = s.animate([{ transform: "translate(0,0) scale(1)", opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d + 10}px) scale(.2)`, opacity: 0 }], { duration: 450, easing: "ease-out" });
      an.onfinish = () => s.remove();
    }
  }

  /* ---------- 6. reveal saat scroll + judul per kata + hitung angka ---------- */
  const RV = ".sec .eyebrow, .sec h2, .sec .sub, .steps li, .feat > div, .plan, .faq details, .about, .tf-card, .tf-spark, .board, .hero .pill, .hero .lead, .hero .cta-row, .kpi, .chips > div, .stack > .vid, .stat, .page-h, .card, .conn, .limit, .foot .wrap";
  const WORDS = ".hero h1, .sec h2, .page-h h1, .auth h1, .auth h2";
  const COUNT = "[data-count], .kpi b, .stat b, .tf-card b, .board b, .price, .limit b";
  let io = null, cio = null;

  function splitWords(h) {
    if (h.dataset.fxs) return; h.dataset.fxs = "1";
    let i = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((c) => {
        if (c.nodeType === 3) {
          const f = doc.createDocumentFragment();
          c.nodeValue.split(/(\s+)/).forEach((p) => { if (!p) return; if (/^\s+$/.test(p)) f.appendChild(doc.createTextNode(p)); else { const w = mk("span", "fx-w"); w.style.setProperty("--i", i++); w.textContent = p; f.appendChild(w); } });
          c.replaceWith(f);
        } else if (c.nodeType === 1) {
          if (c.matches("mark, .hl")) { c.classList.add("fx-wm"); c.style.setProperty("--i", i++); }
          else if (!c.matches("svg, img, input, button, select, textarea")) walk(c);
        }
      });
    };
    walk(h);
  }

  function parseNum(txt) {
    const m = txt.trim().match(/^(\D*?)(\d[\d.,]*)(\D*)$/); if (!m) return null;
    const n = m[2];
    if (!(/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(n) || /^\d+(,\d+)?$/.test(n))) return null;
    const dec = n.includes(",") ? n.split(",")[1].length : 0;
    return { pre: m[1], suf: m[3], val: parseFloat(n.replace(/\./g, "").replace(",", ".")), dec, lead: txt.match(/^\s*/)[0], tail: txt.match(/\s*$/)[0] };
  }
  function runCount(el) {
    if (el.dataset.fxc) return; el.dataset.fxc = "1";
    if (el.hasAttribute("data-v")) return;
    let node = el.childElementCount === 0 ? el.firstChild : [...el.childNodes].find((c) => c.nodeType === 3 && /\d/.test(c.nodeValue));
    if (!node || node.nodeType !== 3) return;
    const p = parseNum(node.nodeValue); if (!p || p.val <= 0 || RM.matches) return;
    const nf = new Intl.NumberFormat("id-ID", { minimumFractionDigits: p.dec, maximumFractionDigits: p.dec });
    const t0 = performance.now(), D = Math.min(1100, 500 + Math.log10(p.val + 1) * 180);
    let lastTxt = node.nodeValue;
    const step = (t) => {
      if (!node.isConnected || node.nodeValue !== lastTxt) return;
      const k = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - k, 3);
      lastTxt = p.lead + p.pre + nf.format(p.val * e) + p.suf + p.tail; node.nodeValue = lastTxt;
      if (k < 1) requestAnimationFrame(step);
    };
    node.nodeValue = p.lead + p.pre + nf.format(0) + p.suf + p.tail; lastTxt = node.nodeValue; requestAnimationFrame(step);
  }

  function initObservers() {
    if (!("IntersectionObserver" in window)) return;
    io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("fx-in"); io.unobserve(e.target); } }), { threshold: 0.1, rootMargin: "0px 0px -5% 0px" });
    cio = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { runCount(e.target); cio.unobserve(e.target); } }), { threshold: 0.4 });
  }

  function scan(scope) {
    if (!io || !scope || scope.nodeType !== 1) return;
    const list = [...(scope.matches(RV) ? [scope] : []), ...scope.querySelectorAll(RV)];
    list.forEach((el, idx) => {
      if (el.dataset.fx) return; el.dataset.fx = "1";
      if (RM.matches) return;
      if (el.closest("#modal, .np-wrap, .toasts, #np-top")) return;
      el.classList.add("fx-rv");
      const sib = el.parentElement ? [...el.parentElement.children].indexOf(el) : idx;
      el.style.setProperty("--fx-d", Math.min(sib, 6) * 55 + "ms");
      io.observe(el);
    });
    const ws = [...(scope.matches(WORDS) ? [scope] : []), ...scope.querySelectorAll(WORDS)];
    ws.forEach((h) => { if (RM.matches || h.dataset.fxs) return; splitWords(h); io.observe(h); });
    [...(scope.matches(COUNT) ? [scope] : []), ...scope.querySelectorAll(COUNT)].forEach((el) => { if (!el.dataset.fxc) cio.observe(el); });
    const km = scope.querySelector && scope.querySelector("#kpi-msg[data-v]");
    if (km && !km.dataset.fxk && !RM.matches) { km.dataset.fxk = "1"; km.dataset.v = "0"; km.textContent = "0"; }
  }

  /* ---------- 7. transisi halaman ---------- */
  function pageTransition() {
    const cur = mk("div", "fx-curtain"); cur.setAttribute("aria-hidden", "true"); doc.body.appendChild(cur);
    const app = $("#app"); if (!app) return;
    let tmr;
    const sweep = () => {};   // gorden transisi dimatikan (ringan)
    const sec = () => location.pathname.split("/")[1] || ""; let prev = sec();
    ["popstate", "kz-route"].forEach((ev) => addEventListener(ev, () => { const n = sec(); if (n !== prev) sweep(); prev = n; }));   // gorden hanya saat pindah bagian (landing/masuk/app/owner)
    cur.addEventListener("animationend", () => cur.classList.remove("go"));
    let firstEl = null;
    const mo = new MutationObserver((muts) => {
      let full = false;
      for (const m of muts) {
        if (m.target === app && m.addedNodes.length) full = true;
        m.addedNodes.forEach((n) => { if (n.nodeType === 1 && n.id !== "fx-skip") scan(n); });
      }
      if (full && app.firstElementChild !== firstEl) {
        firstEl = app.firstElementChild;
        if (!RM.matches && !(firstEl && firstEl.classList.contains("boot"))) { app.classList.remove("fx-enter"); void app.offsetWidth; app.classList.add("fx-enter"); clearTimeout(tmr); tmr = setTimeout(() => app.classList.remove("fx-enter"), 600); }
      }
    });
    mo.observe(app, { childList: true, subtree: true });
    scan(app);
    // jaring pengaman: hanya jalan bila ada elemen tertunda & tab terlihat
    setInterval(() => {
      if (doc.hidden) return;
      doc.querySelectorAll(".fx-rv:not(.fx-in), h1[data-fxs]:not(.fx-in), h2[data-fxs]:not(.fx-in)").forEach((el) => { const r = el.getBoundingClientRect(); if (r.height && r.top < innerHeight && r.bottom > 0) el.classList.add("fx-in"); });
    }, 2500);
  }

  function init() {
    scrollFx(); clickFx(); initObservers(); pageTransition();   // latar blob, partikel & spotlight hover dibuang (ringan)
  }
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", init); else init();
})();

/* ===== config ===== */
// Pengaturan tampilan. Nomor owner juga dikirim dari server (/api/public) dan memakai nilai server.
const CFG = {
  brand: "Kallparker MD",
  domain: "hayase.my.id",
  ownerWa: "6282258898141",
  channel: "https://whatsapp.com/channel/0029Vb8KFvB5K3zXkMDEiv1M"
};

/* ===== notifikasi ===== */
const N = (() => {
// Pusat notifikasi — Kallparker MD
//
// Dua sumber digabung (dedupe lewat id yang sama):
//   1. Firebase Realtime Database  notifications/broadcast  -> siaran owner, MASUK SEKETIKA (websocket), pengunjung pun bisa menerima
//   2. Server (/api/notices)       notifikasi pribadi + siaran -> dicek tiap ±12 detik saat login (cadangan bila Firebase mati)
// Notifikasi baru: toast di halaman + (bila diizinkan) notifikasi sistem browser lewat service worker.

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const lsGet = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } };
const lsSet = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, String(v)); } catch (_) {} };
const K_READ = "kz-notif-read", K_ASK = "kz-notif-ask";
const LEVELS = ["info", "ok", "warn", "bad"];
const MAX_FB = 50;      // jumlah siaran yang disimpan di Firebase (yang lama dihapus owner saat mengirim)

const ICON = {
  bell: "M6 9a6 6 0 1112 0c0 6 2 7 2 7H4s2-1 2-7zM10 20a2 2 0 004 0",
  info: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 11v5M12 8h.01",
  ok: "M12 21a9 9 0 100-18 9 9 0 000 18zM8 12.5l3 3 5-6",
  warn: "M12 3l10 18H2L12 3zM12 10v5M12 18h.01",
  bad: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v6M12 16.5h.01",
  x: "M6 6l12 12M18 6L6 18",
  check: "M5 12l5 5 9-10"
};
const svg = (n, c = "") => `<svg class="ico ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[n] || ""}"/></svg>`;

const ago = (t) => { const s = Math.max(0, Math.floor((Date.now() - t) / 1000)); if (s < 45) return "baru saja"; if (s < 3600) return Math.floor(s / 60) + " mnt lalu"; if (s < 86400) return Math.floor(s / 3600) + " jam lalu"; if (s < 86400 * 7) return Math.floor(s / 86400) + " hari lalu"; return new Date(t).toLocaleDateString("id-ID", { day: "numeric", month: "short" }); };

// ---------- state ----------
const N = {
  items: new Map(),     // id -> { id, at, title, body, level, scope: "all"|"me", src: "fb"|"srv" }
  fb: "off",            // off | connecting | live | error
  fbErr: "",
  open: false,
  loggedIn: false
};
let readAt = Number(lsGet(K_READ));      // 0/NaN = belum pernah
let seededSrv = false, fbReady = false, started = false, baseTitle = document.title;
let fbRefs = null;
// preferensi notifikasi pengguna (disimpan di server lewat tab Akun)
const P = { toast: true, system: true, vibrate: true, broadcast: true, chat: true };
function setPrefs(p) { if (p && typeof p === "object") for (const k of Object.keys(P)) if (typeof p[k] === "boolean") P[k] = p[k]; }

const sorted = () => [...N.items.values()].sort((a, b) => b.at - a.at);
const unreadCount = () => { let n = 0; for (const it of N.items.values()) if (it.at > readAt) n++; return n; };
const perm = () => (typeof Notification === "undefined" ? "unsupported" : Notification.permission);

// ---------- tombol lonceng (dipakai topbar di app.js) ----------
function bellHtml() {
  const c = unreadCount();
  return `<button type="button" class="icon-btn bell ${c ? "has" : ""}" data-act="bell" aria-label="Notifikasi${c ? ", " + c + " belum dibaca" : ""}" aria-haspopup="dialog" aria-expanded="${N.open}">${svg("bell")}<b class="bell-n" ${c ? "" : "hidden"}>${c > 9 ? "9+" : c}</b><i class="bell-live ${N.fb === "live" ? "on" : ""}" title="Realtime"></i></button>`;
}
function refreshBell() {
  const c = unreadCount();
  document.querySelectorAll(".bell").forEach((b) => {
    b.classList.toggle("has", !!c);
    const n = b.querySelector(".bell-n"); if (n) { n.hidden = !c; n.textContent = c > 9 ? "9+" : String(c); }
    const l = b.querySelector(".bell-live"); if (l) l.classList.toggle("on", N.fb === "live");
    b.setAttribute("aria-expanded", String(N.open));
    b.setAttribute("aria-label", "Notifikasi" + (c ? ", " + c + " belum dibaca" : ""));
  });
  document.title = (c ? `(${c}) ` : "") + baseTitle;
}

// ---------- data masuk ----------
function add(it, live) {
  if (!it || !it.id) return false;
  const level = LEVELS.includes(it.level) ? it.level : "info";
  const fresh = !N.items.has(it.id);
  const cur = N.items.get(it.id);
  // satu id dari dua sumber: simpan sekali (sumber server menang karena membawa status "pribadi")
  N.items.set(it.id, { id: it.id, at: Number(it.at) || Date.now(), title: String(it.title || "").slice(0, 80), body: String(it.body || "").slice(0, 500), level, scope: it.scope === "me" ? "me" : (cur ? cur.scope : "all"), src: it.src || (cur && cur.src) || "srv" });
  if (fresh && live && N.items.get(it.id).at > readAt) announce(N.items.get(it.id));
  return fresh;
}
function remove(id) { if (N.items.delete(id)) paint(); }

// Dipanggil app.js tiap kali server mengirim daftar notifikasi (/me atau /notices).
function ingestServer(list, loggedIn = true) {
  N.loggedIn = loggedIn;
  if (!Array.isArray(list)) return;
  // perangkat baru: samakan penanda "sudah dibaca" dengan status dari server
  if (!readAt && !seededSrv) {
    const seen = list.filter((n) => n.unread === false).map((n) => n.at);
    readAt = seen.length ? Math.max(...seen) : 0;
    lsSet(K_READ, readAt);
  }
  const live = seededSrv;           // kiriman pertama = riwayat, tidak dibunyikan
  let changed = false;
  for (const n of list) if (add({ ...n, src: "srv" }, live)) changed = true;
  seededSrv = true;
  if (changed || !live) paint();
}
function resetServer() {
  for (const [id, it] of N.items) if (it.src === "srv" && it.scope === "me") N.items.delete(id);
  seededSrv = false; N.loggedIn = false; paint();
}

// ---------- notifikasi baru ----------
function announce(it) {
  // Siaran owner dimatikan pengguna: tetap masuk ke daftar lonceng, tanpa popup/bunyi.
  if (it.scope !== "me" && !P.broadcast) { paint(); return; }
  // Sudah diizinkan -> banner gaya SMS di ATAS layar (+ notifikasi sistem saat tab tidak dilihat). Belum -> toast biasa di bawah.
  if (P.toast) { if (perm() === "granted") topBanner(it); else toast(it); }
  if (P.system) showSystem(it).catch(() => {});
  paint();
}
// pesan chat global: banner + notifikasi sistem saja, tidak ditumpuk di daftar lonceng
function chatPush(m) {
  if (!P.chat) return;
  const it = { id: "chat-" + m.id, tag: "yw-chat", at: m.at, title: m.title, body: m.body, level: "info", url: "/chat" };
  if (P.toast) { if (perm() === "granted") topBanner(it); else toast(it); }
  if (P.system) showSystem(it).catch(() => {});
}
const MAX_BANNER = 3;
function topBanner(it) {
  if (N.open) return;                                           // panel notifikasi terbuka: cukup masuk ke daftar
  let box = $("#np-top");
  if (!box) { box = document.createElement("div"); box.id = "np-top"; box.setAttribute("aria-live", "polite"); document.body.appendChild(box); }
  while (box.children.length >= MAX_BANNER) box.firstElementChild.remove();
  const b = document.createElement("button");
  b.type = "button"; b.className = "sms " + it.level;
  b.innerHTML = `<img class="sms-i" src="assets/icon.png" alt="" width="38" height="38"><span class="sms-t"><span class="sms-h"><em>YUUKA WEBSITE BOT</em><time>sekarang</time></span><b>${esc(it.title)}</b>${it.body ? `<small>${esc(it.body)}</small>` : ""}</span>`;
  let y0 = null, dy = 0, timer = 0;
  const kill = () => { clearTimeout(timer); if (!b.isConnected) return; b.classList.add("out"); setTimeout(() => b.remove(), 260); };
  const arm = () => { clearTimeout(timer); timer = setTimeout(kill, 6000); };
  b.addEventListener("pointerdown", (e) => { y0 = e.clientY; dy = 0; clearTimeout(timer); });
  b.addEventListener("pointermove", (e) => { if (y0 == null) return; dy = Math.min(0, e.clientY - y0); b.style.transform = `translateY(${dy}px)`; });
  b.addEventListener("pointerup", () => { if (y0 == null) return; const swiped = dy < -28; y0 = null; if (swiped) kill(); else { b.style.transform = ""; arm(); } });
  b.addEventListener("pointercancel", () => { y0 = null; b.style.transform = ""; arm(); });
  b.addEventListener("click", () => { if (dy < -6) return; kill(); if (it.url) go(it.url); else setOpen(true); });
  box.appendChild(b); arm();
  try { if (P.vibrate) navigator.vibrate && navigator.vibrate([60, 40, 60]); } catch (_) {}
}
function toast(it) {
  const box = $("#toasts"); if (!box || N.open) return;
  const t = document.createElement("button");
  t.type = "button"; t.className = "toast n " + it.level;
  t.innerHTML = `<span class="tn-i">${svg(it.level)}</span><span class="tn-t"><b>${esc(it.title)}</b>${it.body ? `<small>${esc(it.body)}</small>` : ""}</span>`;
  t.addEventListener("click", () => { t.remove(); if (it.url) go(it.url); else setOpen(true); });
  box.appendChild(t);
  setTimeout(() => { t.classList.add("out"); setTimeout(() => t.remove(), 300); }, 6500);
}
async function showSystem(it, force) {
  if (perm() !== "granted") return false;
  if (!force && !document.hidden && document.hasFocus()) return false;      // sedang dilihat: cukup toast
  const opts = { body: it.body || "", icon: "/assets/icon-192.png", badge: "/assets/badge.png", tag: it.tag || "yw-" + it.id, vibrate: P.vibrate ? [60, 40, 60] : [], renotify: true, data: { id: it.id, url: location.origin + (it.url || "/app/beranda") }, timestamp: it.at };
  try {
    const reg = navigator.serviceWorker && (await navigator.serviceWorker.getRegistration());
    // sudah ditampilkan lebih dulu oleh Web Push: jangan bunyi dua kali
    if (reg && reg.getNotifications && (await reg.getNotifications({ tag: opts.tag })).some((n) => n.data && n.data.id === it.id)) return true;
    if (reg && reg.showNotification) { await reg.showNotification(it.title, opts); return true; }
  } catch (_) {}
  try { const n = new Notification(it.title, opts); n.onclick = () => { window.focus(); if (it.url) go(it.url); else setOpen(true); n.close(); }; return true; } catch (_) { return false; }
}

let swListening = false;
async function registerSW() {
  if (!("serviceWorker" in navigator)) return null;
  try {
    const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
    if (!swListening) { swListening = true; navigator.serviceWorker.addEventListener("message", (e) => { if (e.data && e.data.type === "open-notif") setOpen(true); else if (e.data && e.data.type === "open-chat") go("/chat"); }); }
    return reg;
  } catch (_) { return null; }
}

// ---------- Web Push: notifikasi tetap masuk walau web / APK sudah ditutup ----------
let pushHost = null, pushOn = false, pushKey = "", pushRetryAt = 0, pushJob = null;
const setPushHost = (h) => { pushHost = h; };
const pushActive = () => pushOn;
const canPush = () => "serviceWorker" in navigator && "PushManager" in window && perm() !== "unsupported";
const fromB64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (s.length % 4)) % 4)), (c) => c.charCodeAt(0));
const sameBytes = (a, b) => !!a && a.byteLength === b.length && new Uint8Array(a).every((v, i) => v === b[i]);
const currentSub = async () => { const reg = await navigator.serviceWorker.getRegistration(); return reg ? reg.pushManager.getSubscription() : null; };
// dipanggil berulang kali (tiap data akun datang); hanya bekerja bila sesi / pengaturan berubah
function syncPush(force) {
  if (!pushHost || !canPush()) return Promise.resolve(false);
  const token = pushHost.token();
  if (!token || perm() !== "granted") { pushOn = false; pushKey = ""; return Promise.resolve(false); }
  if (pushJob) return pushJob;
  const key = token + "|" + P.system;
  if (!force && (key === pushKey || Date.now() < pushRetryAt)) return Promise.resolve(pushOn);
  pushJob = (async () => {
    try {
      if (!(await registerSW())) throw new Error("Service worker gagal dipasang");
      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!P.system) {
        if (sub) { await pushHost.api("/push/unsubscribe", "POST", { endpoint: sub.endpoint }); await sub.unsubscribe(); }
        pushOn = false;
      } else {
        const vk = fromB64((await pushHost.api("/push/key")).key);
        if (sub && !sameBytes(sub.options.applicationServerKey, vk)) { await sub.unsubscribe(); sub = null; }
        if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: vk });
        await pushHost.api("/push/subscribe", "POST", { subscription: sub.toJSON() });
        pushOn = true;
      }
      pushKey = key;
    } catch (e) { pushOn = false; pushKey = ""; pushRetryAt = Date.now() + 60e3; console.warn("[push]", e && e.message); }
    return pushOn;
  })().finally(() => { pushJob = null; });
  return pushJob;
}
// keluar dari akun: perangkat ini berhenti menerima notifikasi akun tersebut
async function dropPush(token) {
  pushOn = false; pushKey = ""; pushRetryAt = 0;
  if (!canPush()) return;
  try {
    const sub = await currentSub(); if (!sub) return;
    if (token) fetch("/api/push/unsubscribe", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token }, body: JSON.stringify({ endpoint: sub.endpoint }) }).catch(() => {});
    await sub.unsubscribe();
  } catch (_) {}
}

async function requestPermission() {
  if (perm() === "unsupported") return "unsupported";
  let r = Notification.permission;
  try { if (r === "default") r = await Notification.requestPermission(); } catch (_) { r = Notification.permission; }
  lsSet(K_ASK, "1");
  await registerSW();
  if (r === "granted") await syncPush(true);
  paint(); hideAsk();
  if (r === "granted") showSystem({ id: "welcome" + Date.now(), title: "Notifikasi aktif", body: "Kamu akan menerima info terbaru dari Kallparker MD di sini.", at: Date.now() }, true);
  return r;
}
// kalau push aktif, tes dikirim dari SERVER setelah 10 detik supaya bisa dicoba dengan aplikasi tertutup
async function testNotification() {
  if (await syncPush(true)) {
    try { await pushHost.api("/push/test", "POST", {}); pushHost.toast("Tutup web/APK sekarang, notifikasi dikirim 10 detik lagi"); return true; }
    catch (e) { pushHost.toast(e.message, true); return true; }
  }
  return showSystem({ id: "tes" + Date.now(), title: "Tes notifikasi", body: "Jika kamu melihat ini, notifikasi browser sudah berfungsi.", at: Date.now() }, true);
}

// ---------- Firebase realtime ----------
function setFb(state, err) {
  if (N.fb === state && N.fbErr === (err || "")) return;
  N.fb = state; N.fbErr = err || ""; refreshBell(); if (N.open) paint();
  window.dispatchEvent(new CustomEvent("kz-fb-state"));
}
async function startRealtime() {
  if (fbRefs) return;
  setFb("connecting");
  if (!readAt && !N.loggedIn && lsGet(K_READ) == null) { readAt = Date.now(); lsSet(K_READ, readAt); }   // pengunjung baru: riwayat lama tidak dihitung "belum dibaca"
  try {
    const fb = await loadFirebase();
    const { m, db } = await fb.rtdb();
    const q = m.query(m.ref(db, "notifications/broadcast"), m.orderByChild("at"), m.limitToLast(30));
    fbRefs = { m, db, q };
    m.onChildAdded(q, (s) => { const v = s.val() || {}; if (add({ id: s.key, at: v.at, title: v.title, body: v.body, level: v.level, scope: "all", src: "fb" }, fbReady)) paint(); },
      (e) => setFb("error", (e && e.code) || "denied"));
    m.onChildRemoved(q, (s) => remove(s.key));
    m.onValue(q, () => { fbReady = true; paint(); }, () => {}, { onlyOnce: true });    // semua riwayat awal sudah masuk -> sisanya "live"
    m.onValue(m.ref(db, ".info/connected"), (s) => setFb(s.val() ? "live" : "connecting"));
  } catch (e) { fbRefs = null; setFb("error", (e && e.code) || "offline"); }
}

// ---- khusus owner: kirim / hapus siaran di Firebase (aturan DB hanya mengizinkan email owner) ----
async function fbOwnerReady() {
  try { const fb = await loadFirebase(); return !!(await fb.authReady()); } catch (_) { return false; }
}
async function fbOwnerLogin(ownerEmail, password) {
  const fb = await loadFirebase();

  if (!ownerEmail || !password) {
    throw new Error("Email dan password wajib diisi.");
  }

  const u = await fb.signInEmail(ownerEmail, password);

  if (String(u.email || "").toLowerCase() !== String(ownerEmail).trim().toLowerCase()) {
    await fb.signOut(fb.auth);
    throw new Error("Email akun tidak sesuai.");
  }

  return true;
}
async function fbPublish(n) {
  const fb = await loadFirebase();
  if (!(await fb.authReady())) throw Object.assign(new Error("Owner belum login Firebase"), { code: "needs-login" });
  const { m, db } = await fb.rtdb();
  await m.set(m.ref(db, "notifications/broadcast/" + n.id), { title: n.title, body: n.body || "", level: LEVELS.includes(n.level) ? n.level : "info", at: m.serverTimestamp(), by: "owner" });
  // rapikan: simpan MAX_FB siaran terbaru
  const olds = [...N.items.values()].filter((x) => x.src === "fb" || x.scope === "all").sort((a, b) => a.at - b.at);
  for (const o of olds.slice(0, Math.max(0, olds.length - MAX_FB))) m.remove(m.ref(db, "notifications/broadcast/" + o.id)).catch(() => {});
}
async function fbRemove(id) {
  try { const fb = await loadFirebase(); if (!(await fb.authReady())) return; const { m, db } = await fb.rtdb(); await m.remove(m.ref(db, "notifications/broadcast/" + id)); } catch (_) {}
  remove(id);
}
const fbLabel = () => ({ off: "belum dimulai", connecting: "menyambung…", live: "tersambung (realtime)", error: "tidak tersambung" + (N.fbErr ? " (" + N.fbErr + ")" : "") }[N.fb]);

// ---------- panel ----------
function root() {
  let r = $("#notif-root");
  if (!r) { r = document.createElement("div"); r.id = "notif-root"; document.body.appendChild(r); }
  return r;
}
function permCard() {
  const p = perm();
  if (p === "unsupported") return `<div class="np-perm"><div><b>Notifikasi browser</b><small>Browser ini belum mendukung notifikasi sistem. Notifikasi tetap muncul di halaman.</small></div></div>`;
  if (p === "granted") return `<div class="np-perm ok"><div><b>${svg("check")} Notifikasi browser aktif</b><small>${pushOn ? "Chat dan info owner tetap masuk walau web/APK ditutup." : "Info muncul selama web masih terbuka. Masuk ke akun supaya tetap masuk saat ditutup."}</small></div><button type="button" class="btn sm" data-nact="test">Tes</button></div>`;
  if (p === "denied") return `<div class="np-perm bad"><div><b>Notifikasi diblokir</b><small>Buka pengaturan situs di browser (ikon gembok) → Notifikasi → Izinkan, lalu muat ulang halaman.</small></div></div>`;
  return `<div class="np-perm"><div><b>Aktifkan notifikasi browser</b><small>Dapat chat dan info owner, walau web/APK sudah ditutup.</small></div><button type="button" class="btn sm primary" data-nact="perm">Izinkan</button></div>`;
}
function paint() {
  refreshBell();
  const r = root();
  if (!N.open) { if (r.firstElementChild && r.firstElementChild.classList.contains("np-wrap")) r.querySelector(".np-wrap").remove(); return; }
  const list = sorted(), c = unreadCount();
  const state = N.fb === "live" ? `<span class="np-st on"><i></i>Realtime</span>` : N.fb === "error" ? `<span class="np-st warn"><i></i>Cek tiap 12 dtk</span>` : `<span class="np-st"><i></i>Menyambung…</span>`;
  const html = `<div class="np-wrap"><div class="np-back" data-nact="close"></div>
    <section class="np" role="dialog" aria-modal="true" aria-label="Notifikasi">
      <header><div><h2>Notifikasi</h2>${state}</div><div class="np-h-r">${c ? `<button type="button" class="btn sm" data-nact="read">Tandai dibaca</button>` : ""}<button type="button" class="icon-btn sm" data-nact="close" aria-label="Tutup">${svg("x")}</button></div></header>
      ${permCard()}
      <ul class="np-list">${list.length ? list.slice(0, 40).map((it) => `<li class="${it.level} ${it.at > readAt ? "new" : ""}"><span class="np-ic">${svg(it.level)}</span><div><b>${esc(it.title)}</b>${it.body ? `<p>${esc(it.body)}</p>` : ""}<small>${ago(it.at)}${it.scope === "me" ? " · khusus kamu" : ""}</small></div></li>`).join("") : `<li class="np-empty">${svg("bell")}<b>Belum ada notifikasi</b><small>Info dari owner akan muncul di sini secara langsung.</small></li>`}</ul>
    </section></div>`;
  const cur = r.querySelector(".np-wrap");
  if (cur) { const list0 = cur.querySelector(".np-list"); const sc = list0 ? list0.scrollTop : 0; cur.outerHTML = html; const l = r.querySelector(".np-list"); if (l) l.scrollTop = sc; }
  else r.insertAdjacentHTML("beforeend", html);
}
function setOpen(v) {
  N.open = !!v;
  if (N.open) document.querySelectorAll("#toasts .toast.n").forEach((t) => t.remove());   // toast lama tidak boleh menutupi panel
  document.documentElement.classList.toggle("np-open", N.open);
  paint();
  if (N.open) { const b = $(".np [data-nact=close].icon-btn"); if (b) b.focus(); } else { const b = $(".bell"); if (b) b.focus({ preventScroll: true }); }
}
const toggle = () => setOpen(!N.open);
function markAllRead() {
  let m = readAt; for (const it of N.items.values()) if (it.at > m) m = it.at;
  readAt = m || Date.now(); lsSet(K_READ, readAt); paint();
}

// ---------- ajakan izin (sekali saja) ----------
function showAsk() {
  if (perm() !== "default" || lsGet(K_ASK) || $("#np-ask")) return;
  const el = document.createElement("div"); el.id = "np-ask"; el.className = "np-ask";
  el.innerHTML = `<span class="np-ic">${svg("bell")}</span><div><b>Aktifkan notifikasi realtime?</b><small>Dapat chat dan info owner, walau web/APK sudah ditutup.</small></div><div class="np-ask-b"><button type="button" class="btn sm primary" data-nact="perm">Izinkan</button><button type="button" class="btn sm" data-nact="later">Nanti</button></div>`;
  root().appendChild(el);
}
function hideAsk() { const a = $("#np-ask"); if (a) a.remove(); }

// ---------- start ----------
function init() {
  if (started) return; started = true;
  baseTitle = document.title.replace(/^\(\d+\)\s*/, "");
  root().addEventListener("click", async (e) => {
    const a = e.target.closest("[data-nact]"); if (!a) return;
    const k = a.dataset.nact;
    if (k === "close") setOpen(false);
    else if (k === "read") { markAllRead(); window.dispatchEvent(new CustomEvent("kz-notif-read")); }
    else if (k === "perm") await requestPermission();
    else if (k === "later") { lsSet(K_ASK, "1"); hideAsk(); }
    else if (k === "test") { if (!(await testNotification())) alert("Notifikasi tidak bisa ditampilkan. Periksa pengaturan notifikasi perangkat/browser."); }
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && N.open) setOpen(false); });
  setInterval(() => { if (N.open && !document.hidden) paint(); else refreshBell(); }, 30000);   // "baru saja" -> "2 mnt lalu"
  setTimeout(() => { startRealtime(); }, 800);
  setTimeout(showAsk, 5000);
  refreshBell();
}

return { N, chatPush, setPrefs, unreadCount, perm, bellHtml, ingestServer, resetServer, registerSW, requestPermission, testNotification, startRealtime, fbOwnerReady, fbOwnerLogin, fbPublish, fbRemove, fbLabel, setOpen, toggle, markAllRead, init, setPushHost, syncPush, dropPush, pushActive };
})();

/* ===== firebase (malas) ===== */
let _fbP = null;
// Firebase dimuat malas: SDK baru diunduh saat dibutuhkan (login Google / notifikasi realtime).
const loadFirebase = () => _fbP || (_fbP = (async () => {
  const { initializeApp, getApps, getApp } = await import("https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js");
  const {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithEmailAndPassword,
  signOut
} = await import("https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js");
// Firebase Authentication — konfigurasi publik web (bukan service-account).
// Verifikasi token dilakukan di SERVER (server/lib/googleauth.js) tanpa API key; apiKey di sini hanya dipakai SDK web untuk membuka popup Google.
const firebaseConfig = {
    apiKey: "AIzaSyAP2QmenAPtz1BiqyGonOkHtHFRm8isIPE",
    authDomain: "xi1-class.firebaseapp.com",
    databaseURL: "https://xi1-class-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "xi1-class",
    storageBucket: "xi1-class.firebasestorage.app",
    messagingSenderId: "682654068788",
    appId: "1:682654068788:web:fea39945737427120f1a61"
};
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

const REDIRECT_FLAG = "kz-google-redirect";
const flag = (v) => { try { v ? sessionStorage.setItem(REDIRECT_FLAG, "1") : sessionStorage.removeItem(REDIRECT_FLAG); } catch (_) {} };
const redirectPending = () => { try { return sessionStorage.getItem(REDIRECT_FLAG) === "1"; } catch (_) { return false; } };

// Popup dulu (paling andal di domain sendiri). Bila popup diblokir / browser dalam aplikasi tidak mendukung -> redirect.
// Mengembalikan user Firebase, atau null bila halaman sedang berpindah (redirect).

async function signInGoogle() {
  try {
    return (await signInWithPopup(auth, googleProvider)).user;
  } catch (e) {
    if (["auth/popup-blocked", "auth/operation-not-supported-in-this-environment", "auth/web-storage-unsupported"].includes(e && e.code)) {
      flag(true);
      await signInWithRedirect(auth, googleProvider);
      return null;
    }
    throw e;
  }
}

async function signInEmail(email, password) {
  const credential = await signInWithEmailAndPassword(
    auth,
    String(email).trim(),
    password
  );
  return credential.user;
}

// Dipanggil saat halaman dimuat ulang setelah redirect Google.
async function finishRedirect() {
  flag(false);
  const r = await getRedirectResult(auth);
  return r ? r.user : null;
}

// Pesan Indonesia yang menjelaskan penyebab sebenarnya, bukan sekadar "gagal".
function explain(e) {
  const c = (e && e.code) || "";
  const host = location.hostname;
  const map = {
    "auth/unauthorized-domain": `Domain ${host} belum diizinkan. Firebase Console → Authentication → Settings → Authorized domains → tambahkan ${host}.`,
    "auth/operation-not-allowed": "Login Google belum diaktifkan. Firebase Console → Authentication → Sign-in method → aktifkan Google.",
    "auth/invalid-api-key": "API key Firebase di web/js/firebase.js tidak valid. Salin ulang dari Project settings → General → Your apps.",
    "auth/api-key-not-valid.-please-pass-a-valid-api-key.": "API key Firebase di web/js/firebase.js tidak valid. Salin ulang dari Project settings → General → Your apps.",
    "auth/popup-closed-by-user": "Jendela Google ditutup sebelum selesai.",
    "auth/cancelled-popup-request": "Login dibatalkan, coba tekan tombol sekali saja.",
    "auth/network-request-failed": "Koneksi ke Google terputus. Periksa internet lalu coba lagi.",
    "auth/too-many-requests": "Terlalu banyak percobaan. Tunggu beberapa menit.",
    "auth/user-disabled": "Akun Google ini dinonaktifkan di Firebase."
  };
  return map[c] || (c ? `Login Google gagal (${c}).` : (e && e.message) || "Login Google gagal.");
}


// ---------- Realtime Database (notifikasi realtime) ----------
// SDK database dimuat malas (hanya saat dibutuhkan). Aturan akses ada di firebase.database.rules.json.
let rtdbP = null;
function rtdb() {
  if (!rtdbP) rtdbP = import("https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js").then((m) => ({ m, db: m.getDatabase(app) }));
  rtdbP.catch(() => { rtdbP = null; });   // gagal (offline / diblokir) -> boleh dicoba lagi nanti
  return rtdbP;
}
// Tunggu Firebase selesai memulihkan sesi login (owner tetap login di perangkat yang sama).
async function authReady() {
  try { if (auth.authStateReady) await auth.authStateReady(); } catch (_) {}
  return auth.currentUser;
}

  return {
  app,
  auth,
  authReady,
  explain,
  finishRedirect,
  googleProvider,
  redirectPending,
  rtdb,
  signInGoogle,
  signInEmail,
  signOut
};
})().catch((e) => { _fbP = null; throw e; }));

/* ===== aplikasi ===== */

// ---------- util ----------
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const rp = (n) => "Rp" + Number(n).toLocaleString("id-ID");
const fdate = (t) => new Date(t).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
const ago = (t) => { if (!t) return "belum pernah"; const s = Math.floor((Date.now() - t) / 1000); if (s < 60) return "baru saja"; if (s < 3600) return Math.floor(s / 60) + " mnt lalu"; if (s < 86400) return Math.floor(s / 3600) + " jam lalu"; return Math.floor(s / 86400) + " hari lalu"; };
const ftime = (t) => new Date(t).toLocaleString("id-ID", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", second: "2-digit" });
const until = (u) => (u.permanent ? "Permanen" : fdate(u.planUntil));
const dur = (s) => (s < 60 ? s + " dtk" : s < 3600 ? Math.floor(s / 60) + " mnt" : s < 86400 ? Math.floor(s / 3600) + " jam " + Math.floor((s % 3600) / 60) + " mnt" : Math.floor(s / 86400) + " hari");
const safeGet = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } };
const safeSet = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (_) {} };

const IC = {
  home: "M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10", phone: "M7 2h10a1 1 0 011 1v18a1 1 0 01-1 1H7a1 1 0 01-1-1V3a1 1 0 011-1zM11 18h2", gear: "M12 15a3 3 0 100-6 3 3 0 000 6zM19 12a7 7 0 00-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 00-2-1.2L14 3h-4l-.4 2.6a7 7 0 00-2 1.2l-2.4-1-2 3.4 2 1.6A7 7 0 005 12c0 .4 0 .8.1 1.2l-2 1.6 2 3.4 2.4-1c.6.5 1.3.9 2 1.2L10 21h4l.4-2.6c.7-.3 1.4-.7 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z",
  user: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0", crown: "M3 8l4 4 5-7 5 7 4-4-2 11H5L3 8z", check: "M5 12l5 5 9-10", sun: "M12 17a5 5 0 100-10 5 5 0 000 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4", menu: "M4 7h16M4 12h16M4 17h16",
  bell: "M6 9a6 6 0 1112 0c0 6 2 7 2 7H4s2-1 2-7zM10 20a2 2 0 004 0", shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z", users: "M9 11a4 4 0 100-8 4 4 0 000 8zM2 21a7 7 0 0114 0M17 4a4 4 0 010 8M22 21a7 7 0 00-4-6", gift: "M4 12h16v9H4zM3 8h18v4H3zM12 8v13M12 8S9 8 9 5.5 12 3 12 8zM12 8s3 0 3-2.5S12 3 12 8z", pulse: "M3 12h4l3-8 4 16 3-8h4", out: "M9 4H5v16h4M16 8l4 4-4 4M20 12H9", wrench: "M14 6a4 4 0 005 5l-9 9a2 2 0 01-3-3l9-9a4 4 0 00-2-2z", chat: "M4 5h16v11H9l-5 4V5z", list: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01", trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13",
  camera: "M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 100-8 4 4 0 000 8z", lock: "M6 11h12v10H6zM8 11V8a4 4 0 018 0v3", pen: "M4 20h4L19 9l-4-4L4 16v4zM13 7l4 4", image: "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M9 9.5h.01"
};
const ico = (n) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n] || ""}"/></svg>`;

// ---------- centang terverifikasi: hanya Owner (merah) ----------
const SEAL = (() => { const pts = []; for (let i = 0; i < 32; i++) { const a = (Math.PI * i) / 16 - Math.PI / 2, r = i % 2 ? 9.7 : 11.3; pts.push((12 + r * Math.cos(a)).toFixed(2) + " " + (12 + r * Math.sin(a)).toFixed(2)); } return "M" + pts.join("L") + "Z"; })();
(function sprite() {
  if (document.getElementById("vb-sprite")) return;
  const st = (c) => `<stop offset="0" stop-color="${c[0]}"/><stop offset=".5" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/>`;
  document.body.insertAdjacentHTML("afterbegin", `<svg id="vb-sprite" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
    <linearGradient id="vb-red" x1="0" y1="0" x2="1" y2="1">${st(["#ff9a9a", "#ff2b3d", "#9c0018"])}</linearGradient>
    <linearGradient id="vb-blue" x1="0" y1="0" x2="1" y2="1">${st(["#9be8ff", "#2e8cff", "#0b3fd0"])}</linearGradient>
    <linearGradient id="vb-shine" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <clipPath id="vb-clip"><path d="${SEAL}"/></clipPath></defs></svg>`);
})();
const verifiedOf = (u) => (u && u.role === "owner" ? "owner" : "");

const vbadge = (u) => {
  const vf = verifiedOf(u); if (!vf) return tierBadge(u && u.verified);
  const o = true, g = "vb-red", label = "Owner terverifikasi";
  return `<span class="vb ${o ? "owner" : "prem"}" role="img" aria-label="${label}" title="${label}"><svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="${SEAL}" fill="url(#${g})" stroke="url(#${g})" stroke-width="1" stroke-linejoin="round"/>
    <path d="${SEAL}" fill="none" stroke="rgba(255,255,255,.6)" stroke-width=".45" stroke-linejoin="round"/>
    <g clip-path="url(#vb-clip)"><ellipse cx="8.6" cy="7" rx="5.4" ry="3" fill="#fff" opacity=".28" transform="rotate(-32 8.6 7)"/><path class="vb-sh" d="M-10 0h5.5l-5 24h-5.5z" fill="url(#vb-shine)"/></g>
    <path d="M7.3 12.4l3.2 3.2 6.1-6.7" fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
    <path class="vb-sp" d="M21 1.2l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" fill="#fff"/></svg></span>`;
};
const avatarHtml = (u, cls = "") => (u.avatar ? `<img class="avatar ${cls}" src="${esc(u.avatar)}" alt="" width="76" height="76">` : `<div class="avatar ${cls}">${esc(u.username[0].toUpperCase())}</div>`);
const fdt = (t) => new Date(t).toLocaleString("id-ID", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
const leftTxt = (t) => { const s = Math.max(0, Math.floor((t - Date.now()) / 1000)), d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60); return d ? `${d} hari ${h} jam` : h ? `${h} jam ${m} mnt` : `${m} mnt`; };
setInterval(() => document.querySelectorAll("[data-left]").forEach((el) => { el.textContent = leftTxt(+el.dataset.left); }), 30000);
// kecilkan & potong gambar di perangkat sebelum diunggah (hemat kuota, server menerima file kecil)
function fitImage(file, w, h, maxKb) {
  return new Promise((resolve, reject) => {
    if (!/^image\//.test(file.type || "")) return reject(new Error("Pilih file gambar (JPG, PNG, atau WebP)"));
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const sw = img.naturalWidth, sh = img.naturalHeight; if (!sw || !sh) return reject(new Error("Gambar tidak bisa dibaca"));
      const r = Math.max(w / sw, h / sh), cw = w / r, ch = h / r;
      const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
      const c = cv.getContext("2d"); c.fillStyle = "#111"; c.fillRect(0, 0, w, h); c.imageSmoothingQuality = "high"; c.drawImage(img, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, w, h);
      for (const q of [0.88, 0.76, 0.62, 0.48]) {
        let out = cv.toDataURL("image/webp", q); if (!out.startsWith("data:image/webp")) out = cv.toDataURL("image/jpeg", q);
        if (out.length * 0.75 <= maxKb * 1024) return resolve(out);
      }
      reject(new Error("Gambar terlalu rumit untuk dikecilkan. Pilih gambar lain."));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Gambar tidak bisa dibaca. Coba file lain.")); };
    img.src = url;
  });
}
// cermin profil (non-sensitif) ke Firebase Realtime Database, hanya bila pengguna masuk lewat Google. Password TIDAK pernah dikirim ke sini.
async function fbMirror(u, extra) {
  if (!u || safeGet("kz-fb") !== "1") return;
  try {
    const fb = await loadFirebase(), cu = await fb.authReady(); if (!cu) return;
    const { m, db } = await fb.rtdb(), abs = (x) => (x ? location.origin + x : "");
    await m.update(m.ref(db, "users/" + cu.uid + "/profile"), { username: u.username, avatar: abs(u.avatar), banner: abs(u.banner), verified: u.verified || "", prefs: u.prefs || {}, updatedAt: m.serverTimestamp(), ...(extra || {}) });
  } catch (_) {}
}

// Editor foto persegi: geser & perbesar sampai pas, hasilnya JPEG (diterima WhatsApp). done(null) tidak dipanggil bila batal.
function cropImage(file, size, maxKb, done) {
  if (!/^image\//.test(file.type || "")) return toast("Pilih file gambar (JPG, PNG, atau WebP)", true);
  const url = URL.createObjectURL(file), img = new Image();
  img.onerror = () => { URL.revokeObjectURL(url); toast("Gambar tidak bisa dibaca. Coba file lain.", true); };
  img.onload = () => {
    URL.revokeObjectURL(url);
    const sw = img.naturalWidth, sh = img.naturalHeight; if (!sw || !sh) return toast("Gambar tidak bisa dibaca", true);
    const cover = Math.max(size / sw, size / sh), fit = Math.min(size / sw, size / sh) / cover;   // zoom < 1 = seluruh foto terlihat
    let z = 1, x = 0, y = 0;
    modal(`<h2>Sesuaikan foto</h2><p>Geser foto dan atur ukurannya.</p>
      <canvas class="crop-cv" width="${size}" height="${size}" aria-label="Pratinjau foto"></canvas>
      <input class="crop-zoom" type="range" min="${fit.toFixed(3)}" max="4" step="0.01" value="1" aria-label="Ukuran foto">
      <div class="row"><button type="button" class="btn" data-close>Batal</button><button type="button" class="btn" id="crop-fit">Muat semua</button><button type="button" class="btn primary" id="crop-ok">Pakai foto</button></div>`, (m, close) => {
      const cv = $(".crop-cv", m), c = cv.getContext("2d"), range = $(".crop-zoom", m);
      const draw = () => {
        const w = sw * cover * z, h = sh * cover * z, mx = Math.abs(w - size) / 2, my = Math.abs(h - size) / 2;
        x = Math.max(-mx, Math.min(mx, x)); y = Math.max(-my, Math.min(my, y));
        c.fillStyle = "#111"; c.fillRect(0, 0, size, size); c.imageSmoothingQuality = "high";
        c.drawImage(img, (size - w) / 2 + x, (size - h) / 2 + y, w, h);
      };
      let last = null;
      cv.addEventListener("pointerdown", (e) => { last = e; cv.setPointerCapture(e.pointerId); });
      cv.addEventListener("pointermove", (e) => { if (!last) return; const k = size / cv.clientWidth; x += (e.clientX - last.clientX) * k; y += (e.clientY - last.clientY) * k; last = e; draw(); });
      cv.addEventListener("pointerup", () => { last = null; }); cv.addEventListener("pointercancel", () => { last = null; });
      range.addEventListener("input", () => { z = +range.value; draw(); });
      $("#crop-fit", m).addEventListener("click", () => { z = fit; x = y = 0; range.value = z; draw(); });
      $("#crop-ok", m).addEventListener("click", () => {
        for (const q of [0.9, 0.8, 0.68, 0.55, 0.42]) { const out = cv.toDataURL("image/jpeg", q); if (out.length * 0.75 <= maxKb * 1024) { close(); return done(out); } }
        toast("Gambar terlalu rumit untuk dikecilkan. Pilih gambar lain.", true);
      });
      draw();
    });
  };
  img.src = url;
}
function toast(msg, bad) { const t = document.createElement("div"); t.className = "toast" + (bad ? " bad" : ""); t.textContent = msg; $("#toasts").appendChild(t); setTimeout(() => t.remove(), 3800); }

// ---------- state & api ----------
const S = { token: safeGet("kz-token"), me: null, pub: null, tab: null, busy: false, pairBot: null, pairMode: "code", ownerData: {}, countries: null };
let lastTouch = 0; // waktu terakhir pengguna menyentuh/mengetik: polling tidak boleh menggambar ulang saat itu
["pointerdown", "keydown", "focusin", "input"].forEach((ev) => document.addEventListener(ev, () => { lastTouch = Date.now(); }, { passive: true, capture: true }));
let device = safeGet("kz-dev");
if (!/^[a-f0-9]{20}$/.test(device || "")) { device = Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) => b.toString(16).padStart(2, "0")).join(""); safeSet("kz-dev", device); }

async function api(path, method = "GET", body) {
  let res;
  try { res = await fetch("/api" + path, { method, headers: { "Content-Type": "application/json", ...(S.token ? { Authorization: "Bearer " + S.token } : {}) }, body: body ? JSON.stringify(body) : undefined }); }
  catch (_) { throw Object.assign(new Error("Tidak bisa terhubung ke server"), { code: "NET" }); }
  let j = {}; try { j = await res.json(); } catch (_) {}
  if (!res.ok) {
    if (res.status === 401 && S.token && path !== "/login") { logout(true); }
    if (j.error === "MAINTENANCE") { S.maint = j.message; }
    if (res.status === 404 && j.error === "NOT_FOUND" && /^\/(profile|password)/.test(path)) j.message = "Server belum diperbarui. Restart server/panel setelah mengganti file, lalu muat ulang halaman.";
    throw Object.assign(new Error(j.message || "Terjadi kesalahan"), { code: j.error, status: res.status });
  }
  return j;
}
function setSession(j) { const was = !!S.token; if (j.token) { S.token = j.token; safeSet("kz-token", j.token); } if (j.user) { S.me = j; S.pub = j; if (j.user.prefs) N.setPrefs(j.user.prefs); if (j.notices) N.ingestServer(j.notices, true); } if (!was && S.token && Chat) Chat.start(); N.syncPush(); }
function logout(silent) {
  const wasOwner = isOwner();
  N.dropPush(S.token);
  S.token = null; S.me = null; safeSet("kz-token", null); N.resetServer();
  if (Chat) Chat.stop();
  if (wasOwner || safeGet("kz-fb") === "1") { safeSet("kz-fb", null); loadFirebase().then((fb) => fb.signOut(fb.auth)).catch(() => {}); }   // sesi Firebase ikut keluar
  if (!silent) toast("Kamu sudah keluar"); go("/");
}
const isOwner = () => S.me && S.me.user.role === "owner";
// Routing memakai URL bersih (/app/beranda), tanpa "#". Link lama berformat //app/beranda otomatis dialihkan.
const curUrl = () => location.pathname.replace(/(.)\/+$/, "$1") + location.search;
const go = (p, replace) => { if (curUrl() !== p) history[replace ? "replaceState" : "pushState"](null, "", p); window.dispatchEvent(new Event("kz-route")); route(); };
const err = (e) => { toast(e.message, true); };
const ownerWa = () => (S.pub && S.pub.ownerWa) || CFG.ownerWa;
const waLink = () => `https://wa.me/${ownerWa()}?text=` + encodeURIComponent(`Halo owner ${CFG.brand}${S.me ? ", username saya " + S.me.user.username : ""}`);

// ---------- modal ----------
function modal(html, onMount) {
  const m = $("#modal"); m.innerHTML = `<div class="modal" role="dialog" aria-modal="true"><div class="box">${html}</div></div>`;
  const close = () => { m.innerHTML = ""; };
  m.querySelector(".modal").addEventListener("mousedown", (e) => { if (e.target.classList.contains("modal")) close(); });
  m.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", close));
  if (onMount) onMount(m, close);
  const f = m.querySelector("input,textarea,select"); if (f) f.focus();
  return close;
}
function ask(title, fields, okText, fn, text) {
  modal(`<h2>${esc(title)}</h2>${text ? `<p>${text}</p>` : ""}<form>${fields.map((f) => `<div class="field"><label>${esc(f.label)}</label>${f.type === "textarea" ? `<textarea class="input" name="${f.name}" maxlength="${f.max || 500}" placeholder="${esc(f.ph || "")}"></textarea>` : `<input class="input" name="${f.name}" type="${f.type || "text"}" value="${esc(f.value ?? "")}" placeholder="${esc(f.ph || "")}" autocomplete="off" ${f.max ? `maxlength="${f.max}"` : ""}>`}</div>`).join("")}<div class="row"><button type="button" class="btn" data-close>Batal</button><button class="btn primary">${esc(okText)}</button></div></form>`, (m, close) => {
    m.querySelector("form").addEventListener("submit", async (e) => { e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)); try { await fn(d); close(); } catch (x) { err(x); } });
  });
}
const confirmBox = (title, text, okText, fn, danger = true) => modal(`<h2>${esc(title)}</h2><p>${text}</p><div class="row"><button class="btn" data-close>Batal</button><button class="btn ${danger ? "danger" : "primary"}" id="ok">${esc(okText)}</button></div>`, (m, close) => m.querySelector("#ok").addEventListener("click", async () => { try { await fn(); close(); } catch (x) { err(x); } }));

// ---------- Asisten Yu (chat AI, tombol kiri bawah) ----------
// logo "A" (path sama dengan MARK di bawah)
const ASST_ICON = `<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><ellipse cx="50" cy="13" rx="19" ry="5.5" stroke-width="3.2" transform="rotate(-8 50 13)" opacity=".75"/><path d="M19 86 L44.5 29 Q50 19 55.5 29 L81 86" stroke-width="15"/><path d="M34 55 L50 71 L66 55 M50 71 V86" stroke-width="10"/></svg>`;
const ASST_CHECK = `<svg viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11" r="11" fill="#0a84ff"/><path d="M6 11.2l3.1 3L16 7" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const ASST_SEND = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`;
let asstMsgs = [];
function asstBubble(role, text) {
  return `<div class="asst-m ${role}">${role === "ai" ? `<span class="asst-av">${ASST_ICON}</span>` : ""}<div class="asst-b">${esc(text).replace(/\n/g, "<br>")}</div></div>`;
}
function openAssistant() {
  modal(`<div class="asst">
    <div class="asst-h"><span class="asst-av lg">${ASST_ICON}</span><div class="asst-ht"><b>Asisten Yu <i class="asst-chk">${ASST_CHECK}</i></b><small>Asisten AI ${esc(CFG.brand)}</small></div><button type="button" class="icon-btn" data-close aria-label="Tutup">${imi("x")}</button></div>
    <div class="asst-body" id="asst-body">${asstMsgs.length ? asstMsgs.map((x) => asstBubble(x.role === "user" ? "me" : "ai", x.content)).join("") : `<div class="asst-m ai"><span class="asst-av">${ASST_ICON}</span><div class="asst-b">Yo! Gue Asisten Yu 🤖 Mau nanya-nanya soal ${esc(CFG.brand)}, atau sekadar curhat juga boleh. Gas tanya aja.</div></div>`}</div>
    <form class="asst-f" id="asst-f"><input class="input" id="asst-in" placeholder="Tulis pesan…" autocomplete="off" maxlength="1000"><button class="c-send" type="submit" aria-label="Kirim">${ASST_SEND}</button></form>
  </div>`, (m) => {
    const body = m.querySelector("#asst-body"), form = m.querySelector("#asst-f"), input = m.querySelector("#asst-in");
    const scroll = () => { body.scrollTop = body.scrollHeight; };
    scroll();
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const text = input.value.trim(); if (!text) return;
      input.value = ""; input.disabled = true;
      asstMsgs.push({ role: "user", content: text }); asstMsgs = asstMsgs.slice(-20);
      body.insertAdjacentHTML("beforeend", asstBubble("me", text)); scroll();
      const wait = document.createElement("div"); wait.className = "asst-m ai asst-wait"; wait.innerHTML = `<span class="asst-av">${ASST_ICON}</span><div class="asst-b"><i></i><i></i><i></i></div>`;
      body.appendChild(wait); scroll();
      try {
        const j = await api("/assistant", "POST", { message: text, history: asstMsgs.slice(0, -1) });
        wait.remove();
        asstMsgs.push({ role: "assistant", content: j.reply }); asstMsgs = asstMsgs.slice(-20);
        body.insertAdjacentHTML("beforeend", asstBubble("ai", j.reply));
      } catch (x) { wait.remove(); body.insertAdjacentHTML("beforeend", asstBubble("ai", (x && x.message) ? x.message : "Lagi gangguan nih, coba sebentar lagi ya.")); }
      finally { input.disabled = false; input.focus(); scroll(); }
    });
  });
}

// ---------- nomor semua negara ----------
const flagOf = (iso) => (/^[A-Z]{2}$/.test(iso) ? String.fromCodePoint(...[...iso].map((c) => 127397 + c.charCodeAt(0))) : "🌐");
async function loadCountries() { if (S.countries) return; try { S.countries = (await api("/countries")).countries; } catch (_) {} }
const dialOfIso = (iso) => { const c = (S.countries || []).find((x) => x.iso === iso); return c ? c.dial : iso === "ID" || !iso ? "62" : ""; };
// negara awal: pilihan terakhir, atau tebakan dari awalan nomor bila sudah ada
function guessIso(num) {
  const d = String(num || "").replace(/\D/g, "");
  for (let n = 3; n >= 1 && d; n--) { const c = (S.countries || []).find((x) => x.dial === d.slice(0, n)); if (c) return c.iso; }
  return safeGet("kz-country") || "ID";
}
function countrySelect(sel, name = "country") {
  const list = S.countries || [{ iso: "ID", name: "Indonesia", dial: "62" }];
  return `<select class="input" name="${name}" aria-label="Negara">${list.map((c) => `<option value="${c.iso}" ${c.iso === sel ? "selected" : ""}>${flagOf(c.iso)} ${esc(c.name)} (+${c.dial})</option>`).join("")}</select>`;
}

// ---------- bagian umum ----------
const MARK = `<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><ellipse cx="50" cy="13" rx="19" ry="5.5" stroke-width="3.2" transform="rotate(-8 50 13)" opacity=".75"/><path d="M19 86 L44.5 29 Q50 19 55.5 29 L81 86" stroke-width="15"/><path d="M34 55 L50 71 L66 55 M50 71 V86" stroke-width="10"/></svg>`;
function logo() { return `<a class="logo" href="/" aria-label="${esc(CFG.brand)}"><span class="lg">${MARK}</span><span>${esc(CFG.brand)}</span></a>`; }
const IM = {
  compass: "M12 21a9 9 0 100-18 9 9 0 000 18zM15.5 8.5l-2 5-5 2 2-5z", bot: "M5 9h14a1 1 0 011 1v8a1 1 0 01-1 1H5a1 1 0 01-1-1v-8a1 1 0 011-1zM12 9V5M9.5 14h.01M14.5 14h.01", help: "M12 21a9 9 0 100-18 9 9 0 000 18zM9.6 9.5a2.5 2.5 0 114 2c-.9.6-1.6 1-1.6 2M12 17h.01",
  chev: "M6 9l6 6 6-6", x: "M6 6l12 12M18 6L6 18", menu: "M5 8h14M5 12h14M5 16h9", chart: "M4 20V10M10 20V4M16 20v-7M22 20H2", steps: "M5 6h14M5 12h14M5 18h14", tag: "M3 12V4h8l10 10-8 8L3 12zM7.5 8h.01", list: "M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01", wa: "M4 20l1.4-4.2A8 8 0 118 18.6L4 20z", plus: "M12 5v14M5 12h14", gift: "M4 11h16v9H4zM3 8h18v3H3zM12 8v12M12 8c-3 0-4-3-2-4s3 1 2 4zM12 8c3 0 4-3 2-4s-3 1-2 4z", chat: "M5 5h14a1 1 0 011 1v9a1 1 0 01-1 1H10l-5 4v-4a1 1 0 01-1-1V6a1 1 0 011-1z"
};
const imi = (n) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${IM[n] || IC[n] || ""}"/></svg>`;
// ---------- pasang sebagai aplikasi ----------
let installEvt = null;
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installEvt = e; });
addEventListener("appinstalled", () => { installEvt = null; toast("Aplikasi terpasang"); });
const isInstalled = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
async function installApp() {
  if (installEvt) { const e = installEvt; installEvt = null; e.prompt(); return; }
  modal(`<h2>Pasang aplikasi</h2><p><b>Android (Chrome):</b> ketuk ⋮ di kanan atas, lalu pilih <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b>.</p><p><b>iPhone (Safari):</b> ketuk tombol Bagikan, lalu <b>Tambah ke Layar Utama</b>.</p><div class="row"><button class="btn" data-close>Tutup</button></div>`);
}
function drawer() {
  const loggedIn = !!S.token, dash = isOwner() ? "/owner/ringkasan" : "/app/beranda";
  const sc = (id, l, i) => `<a href="/" data-scroll="${id}" data-close>${imi(i)}<span>${l}</span></a>`;
  const grp = (k, ic, title, body, open) => `<div class="dg ${open ? "open" : ""}"><button class="dg-h" data-act="grp" aria-expanded="${open}">${imi(ic)}<b>${title}</b>${imi("chev")}</button><div class="dg-b"><div>${body}</div></div></div>`;
  return `<div class="drawer-back" data-act="menuclose"></div>
  <aside class="drawer" id="drawer" aria-label="Menu" aria-hidden="true">
    <div class="drawer-h"><span class="drawer-t">${esc(CFG.brand.replace("Archive", "Arch"))}</span><button class="icon-btn sm" data-act="menuclose" aria-label="Tutup menu">${imi("x")}</button></div>
    <div class="drawer-s">
      ${grp("u", "compass", "Utama", `<a href="/" data-close ${location.pathname === "/" ? 'aria-current="page"' : ""}>${ico("home")}<span>Beranda</span></a>${sc("statistik", "Statistik", "chart")}${sc("cara", "Cara kerja", "steps")}${sc("harga", "Gratis", "tag")}`, true)}
      ${grp("b", "bot", "Bot", `<a href="${loggedIn ? "/app/nomor" : "/masuk?daftar=1"}" data-close>${imi("plus")}<span>Buat Bot</span></a><a href="${loggedIn ? dash : "/masuk"}" data-close>${imi("bot")}<span>${loggedIn ? "Dashboard" : "Bot Saya"}</span></a><a href="${CFG.channel}" target="_blank" rel="noopener">${imi("chat")}<span>Saluran WhatsApp</span></a><a href="/am-premium.html">${ico("star")}<span>AM Premium</span></a>`, true)}
      ${loggedIn ? `<a class="dsolo" href="/chat" data-close>${imi("chat")}<span>Chat Global</span>${Chat ? Chat.badgeHtml() : ""}</a>` : ""}
      ${grp("h", "help", "Bantuan", `${sc("faq", "FAQ", "help")}<a href="https://wa.me/${ownerWa()}" target="_blank" rel="noopener">${imi("wa")}<span>Chat owner</span></a>`, false)}
      ${isInstalled() ? "" : `<button type="button" class="dsolo" data-act="install">${imi("plus")}<span>Pasang Aplikasi</span></button>`}
      <div class="dsep"></div>
      <div class="dcard"><div class="dtheme"><span>Tampilan</span><button class="sw" data-act="theme" role="switch" aria-label="Ganti tema"><i></i></button><em class="sw-l"></em></div>
        <a class="dwa" href="https://wa.me/${ownerWa()}" target="_blank" rel="noopener"><span class="dwa-i">${imi("wa")}</span><span><b>Chat owner</b><small>Tanya-tanya atau lapor kendala</small></span>${imi("chev")}</a></div>
    </div>
  </aside>`;
}
function topbar(extra = "") {
  const dest = isOwner() ? "/owner/ringkasan" : "/app/beranda";
  const prof = S.token
    ? `<a class="icon-btn me" href="${dest}" aria-label="${isOwner() ? "Panel owner" : "Dashboard"}">${S.me ? (S.me.user.avatar ? `<img src="${esc(S.me.user.avatar)}" alt="">` : esc(S.me.user.username[0].toUpperCase())) : ico("user")}</a>`
    : `<a class="icon-btn" href="/masuk" aria-label="Masuk">${ico("user")}</a>`;
  // #top-slot: tempat kosong di sebelah kiri ikon (kanan atas) untuk tambahan milikmu. extra dipakai nav desktop (kiri).
  return `<header class="top"><nav class="top-nav" aria-label="Menu">${extra}</nav><div class="top-pill"><span class="top-slot" id="top-slot"></span>${S.token ? `<a class="icon-btn" href="/chat" data-go="chat" aria-label="Chat Global">${imi("chat")}${Chat ? Chat.badgeHtml() : ""}</a>` : ""}${N.bellHtml()}<button class="icon-btn" data-act="theme" aria-label="Ganti tema"><svg class="ico t-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z"/></svg><svg class="ico t-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M5 19l1.4-1.4M17.6 6.4L19 5"/></svg></button>${prof}<button class="icon-btn menu-btn" data-act="menu" aria-label="Buka menu" aria-controls="drawer">${imi("menu")}</button></div></header>${drawer()}
  <button type="button" class="fab-chat asst-fab" data-act="assistant" aria-label="Chat Asisten Yu"><span class="asst-fab-ico">${ASST_ICON}</span><i class="asst-fab-chk" aria-hidden="true">${ASST_CHECK}</i></button>`;
}

// ringkasan bot
function botSummary(stats) {
  return `<div class="kv"><div><span>Bot online</span><b>${stats ? stats.online : "-"}</b></div><div><span>Total bot terdaftar</span><b>${stats ? stats.total : "-"}</b></div><div><span>Harga</span><b>Gratis</b></div></div>`;
}

// ---------- ringkasan pesan bot (realtime, beranda) ----------
const nfInt = new Intl.NumberFormat("id-ID"), nfDec = new Intl.NumberFormat("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const fmtInt = (n) => nfInt.format(Math.round(Number(n) || 0)), fmtDec = (n) => nfDec.format(Number(n) || 0);
let tfTimer = null, tfBusy = false;
function sparkD(series) {
  const W = 300, H = 56, n = series.length || 1, max = Math.max(1, ...series);
  const pts = series.map((v, i) => [(i * W) / Math.max(1, n - 1), H - 4 - (v / max) * (H - 10)]);
  const line = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join("");
  return { line: line || `M0 ${H - 4}L${W} ${H - 4}`, area: (line || `M0 ${H - 4}L${W} ${H - 4}`) + `L${W} ${H}L0 ${H}Z` };
}
function trafficSection() {
  const t = (S.pub && S.pub.traffic) || { total: 0, avg: 0, peak: 0 }, sp = sparkD(t.series || []);
  return `<section class="sec" id="statistik"><div class="wrap"><span class="eyebrow">LIVE · REALTIME</span><h2>Ringkasan Pesan Bot</h2>
    <p class="sub">Bot telah mengirim pesan sebanyak <b id="tf-sub">${fmtInt(t.total)}</b> kali sejak mulai dihitung (angka ini hanya naik).</p>
    <div class="tf-grid">
      <div class="tf-card c1"><small>TOTAL PESAN</small><b id="tf-total" data-v="${t.total}">${fmtInt(t.total)}</b></div>
      <div class="tf-card c2"><small>RATA-RATA PER MENIT</small><b id="tf-avg" data-v="${t.avg}">${fmtDec(t.avg)}</b><em>msg/min</em></div>
      <div class="tf-card c3"><small>PUNCAK TRAFFIC</small><b id="tf-peak" data-v="${t.peak}">${fmtInt(t.peak)}</b><em>msg/min (puncak)</em></div>
    </div>
    <div class="tf-spark" aria-label="Grafik pesan 60 menit terakhir"><svg viewBox="0 0 300 56" preserveAspectRatio="none" role="img"><path id="tf-area" d="${sp.area}"/><path id="tf-line" d="${sp.line}"/></svg>
      <div class="tf-foot"><span><i class="dot" id="tf-dot"></i><span id="tf-state">menyambung…</span></span><span>60 menit terakhir</span></div></div></div></section>`;
}
// angka naik/turun halus (dimatikan bila pengguna memilih mengurangi animasi)
function tweenTo(el, to, fmt) {
  if (!el) return;
  const from = Number(el.dataset.v) || 0; el.dataset.v = String(to);
  if (from === to || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { el.textContent = fmt(to); return; }
  const t0 = performance.now(), dur = 700;
  const step = (t) => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(from + (to - from) * e); if (k < 1 && el.isConnected) requestAnimationFrame(step); else el.textContent = fmt(to); };
  requestAnimationFrame(step);
}
function paintTraffic(t, ok) {
  tweenTo($("#kpi-msg"), t.total, fmtInt); tweenTo($("#tf-total"), t.total, fmtInt); tweenTo($("#tf-avg"), t.avg, fmtDec); tweenTo($("#tf-peak"), t.peak, fmtInt);
  const sub = $("#tf-sub"); if (sub) sub.textContent = fmtInt(t.total);
  const sp = sparkD(t.series || []), a = $("#tf-area"), l = $("#tf-line"); if (a) a.setAttribute("d", sp.area); if (l) l.setAttribute("d", sp.line);
  const d = $("#tf-dot"), st = $("#tf-state");
  if (d) d.className = "dot " + (ok ? "ok" : "warn");
  if (st) st.textContent = ok ? "langsung dari server · " + new Date(t.at || Date.now()).toLocaleTimeString("id-ID") : "menyambung ulang…";
}
async function pullTraffic() {
  if (tfBusy || !$("#tf-total")) return; tfBusy = true;
  try { const j = await api("/public/traffic"); if (S.pub) S.pub.traffic = j; paintTraffic(j, true); }
  catch (_) { paintTraffic((S.pub && S.pub.traffic) || { total: 0, avg: 0, peak: 0 }, false); }
  finally { tfBusy = false; }
}
function stopTraffic() { clearInterval(tfTimer); tfTimer = null; }
function startTraffic() { stopTraffic(); pullTraffic(); tfTimer = setInterval(() => { if (!document.hidden) pullTraffic(); else if (!$("#tf-total")) stopTraffic(); }, 5000); }
document.addEventListener("visibilitychange", () => { if (!document.hidden && $("#tf-total")) pullTraffic(); });
// jam hero + sapaan (1 interval ringan, berhenti saat tab tersembunyi)
function tickClock() {
  if (document.hidden) return;
  const c = document.querySelectorAll("[data-clock]"); if (!c.length) return;
  const d = new Date(), h = d.getHours(), p = (n) => String(n).padStart(2, "0");
  const txt = p(h) + ":" + p(d.getMinutes()) + ":" + p(d.getSeconds());
  const g = h < 11 ? "Selamat pagi" : h < 15 ? "Selamat siang" : h < 18 ? "Selamat sore" : "Selamat malam";
  c.forEach((e) => { e.textContent = txt; });
  document.querySelectorAll("[data-greet]").forEach((e) => { if (e.textContent !== g) e.textContent = g; });
}
setInterval(tickClock, 1000);
new MutationObserver(tickClock).observe(document.getElementById("app"), { childList: true });
// drawer menu: tutup saat memilih tautan / berpindah halaman / tombol Esc
const closeMenu = () => { document.body.classList.remove("menu-open"); const d = document.getElementById("drawer"); if (d) d.setAttribute("aria-hidden", "true"); };
document.addEventListener("click", (e) => { if (e.target.closest("#drawer [data-close]")) closeMenu(); });
window.addEventListener("kz-route", closeMenu);
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenu(); });

// ---------- landing ----------
// ---------- unduh APK dengan persen ----------
const apkDl = { state: "idle", got: 0, total: 0, blobUrl: "", error: "", stop: null };
const APK_NAME = "Yuuka_Archive.apk";
const mb = (n) => fmtDec(n / 1048576) + " MB";
function apkBody() {
  const a = S.pub.apk, d = apkDl;
  const pct = d.state === "done" ? 100 : d.total ? Math.min(99, Math.floor((d.got / d.total) * 100)) : 0;
  const bar = `<div class="apk-bar" role="progressbar" aria-label="Unduhan APK" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>`;
  if (d.state === "load") return `${bar}<div class="apk-row"><b class="apk-pct">${pct}%</b><small>${mb(d.got)} dari ${mb(d.total)}</small><button type="button" class="btn sm" data-act="apkcancel">Batal</button></div>`;
  if (d.state === "done") return `${bar}<div class="apk-row"><b class="apk-pct">100%</b><small>Selesai diunduh</small><button type="button" class="btn sm" data-act="apksave">Simpan lagi</button></div><p class="apk-note">Buka <b>${APK_NAME}</b> dari notifikasi unduhan, lalu ketuk <b>Instal</b>. Kalau diblokir, izinkan "instal aplikasi dari sumber ini".</p>`;
  return `${d.error ? `<p class="apk-note bad" role="alert">${esc(d.error)}</p>` : ""}<button type="button" class="btn primary block" data-act="apk">${d.error ? "Coba lagi" : "Download APK"}</button><p class="apk-note">Tidak mulai-mulai? <a href="${a.url}" download="${APK_NAME}">Unduh langsung</a></p>`;
}
// disembunyikan kalau web sedang dibuka dari aplikasinya sendiri
function apkCard() {
  const a = S.pub && S.pub.apk;
  if (!a || isInstalled()) return "";
  return `<div class="apk-card" id="apk"><div class="apk-head"><img src="/assets/icon-192.png" alt="" width="52" height="52"><div><h2>Download versi APK</h2><small>Android · ${mb(a.size)}</small></div></div><div class="apk-body">${apkBody()}</div></div>`;
}
function paintApk() { const el = $("#apk .apk-body"); if (el && S.pub && S.pub.apk) el.innerHTML = apkBody(); }
function saveApk() { const a = document.createElement("a"); a.href = apkDl.blobUrl; a.download = APK_NAME; document.body.appendChild(a); a.click(); a.remove(); }
async function downloadApk() {
  const a = S.pub && S.pub.apk;
  if (!a || apkDl.state === "load") return;
  const ctl = new AbortController();
  Object.assign(apkDl, { state: "load", got: 0, total: a.size, error: "", stop: () => ctl.abort() });
  paintApk();
  try {
    const res = await fetch(a.url, { cache: "no-store", signal: ctl.signal });
    if (!res.ok || !res.body) throw new Error("gagal");
    const reader = res.body.getReader(), parts = [];
    let shown = -1;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      parts.push(value); apkDl.got += value.length;
      // persen mengikuti byte yang benar-benar sudah diterima; digambar ulang hanya saat angkanya berubah
      const pct = Math.floor((apkDl.got / apkDl.total) * 100);
      if (pct !== shown) { shown = pct; paintApk(); }
    }
    if (apkDl.got !== apkDl.total) throw new Error("tidak utuh");
    if (apkDl.blobUrl) URL.revokeObjectURL(apkDl.blobUrl);
    apkDl.blobUrl = URL.createObjectURL(new Blob(parts, { type: "application/vnd.android.package-archive" }));
    apkDl.state = "done"; saveApk();
  } catch (_) {
    Object.assign(apkDl, { state: "idle", error: ctl.signal.aborted ? "" : "Unduhan terputus. Cek jaringanmu, lalu coba lagi." });
  }
  paintApk();
}

function landing() {
  const st = S.pub && S.pub.stats;
  const t0 = (S.pub && S.pub.traffic) || { total: 0 };
  return `${topbar(`<a href="/" data-scroll="statistik">Statistik</a><a href="/" data-scroll="cara">Cara kerja</a><a href="/" data-scroll="harga">Gratis</a><a href="/" data-scroll="faq">FAQ</a>`)}
  <main>
  <section class="hero">
    <div class="hero-ban"><img src="assets/hero.webp" alt="Yuuka" width="900" height="428" fetchpriority="high" decoding="async"></div>
    <div class="wrap hero-in">
      <div class="hero-meta"><span class="hclock" data-clock>--:--:--</span><span class="hgreet"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 18h14M7 14a5 5 0 0110 0M12 4v3M4.5 9l2 1.5M19.5 9l-2 1.5"/></svg><b data-greet>Selamat datang</b>${imi("chev")}</span></div>
      <div class="hero-stats"><span><i class="dot ok"></i><b>${st ? st.online : "-"}</b> Bot online</span><span><b id="kpi-msg" data-v="${t0.total}">${fmtInt(t0.total)}</b> Total pesan</span></div>
      <h1>Bikin bot WhatsApp pribadimu di platform</h1>
      <div class="hero-brand" aria-hidden="true">KALLPARKER MD</div>
      <p class="lead">Hubungkan nomor WhatsApp, pilih nama bot, lalu bot langsung online lewat kode pairing atau QR. Gratis untuk semua orang, tanpa coding dan tanpa server sendiri. Gratis satu bot, premium sampai 10 bot.</p>
      <div class="cta-row"><a class="btn primary" href="/masuk?daftar=1">Buat Bot <svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a><a class="btn-link" href="/" data-scroll="slot"><i class="dot ok"></i>List Bot Online</a></div>
      ${apkCard()}
      <div class="board" id="slot"><div class="board-h"><h2>Bot Aktif</h2><span class="live"><i class="dot ok"></i>langsung dari server</span></div>
        ${botSummary(st)}</div>
    </div>
  </section>
  <div class="marq" aria-hidden="true"><div class="marq-t"><span>MULTI NOMOR</span><span>✦</span><span>PAIRING CODE</span><span>✦</span><span>BOT 24 JAM</span><span>✦</span><span>SEMUA NEGARA</span><span>✦</span><span>GRATIS</span><span>✦</span><span>MULTI NOMOR</span><span>✦</span><span>PAIRING CODE</span><span>✦</span><span>BOT 24 JAM</span><span>✦</span><span>SEMUA NEGARA</span><span>✦</span><span>GRATIS</span><span>✦</span></div></div>
  ${trafficSection()}
  <section class="sec" id="cara"><div class="wrap"><span class="eyebrow">01 · CARA KERJA</span><h2>Tiga langkah, tanpa server.</h2>
    <ol class="steps"><li><div><h3>Daftar &amp; beri nama</h3><p>Buat akun dengan username dan password, lalu pilih nama untuk botmu.</p></div></li>
    <li><div><h3>Tautkan nomor</h3><p>Masukkan nomor WhatsApp, lalu pakai kode pairing atau pindai QR dari menu Perangkat Tertaut.</p></div></li>
    <li><div><h3>Bot langsung hidup</h3><p>Bot Yuuka jalan 24 jam di server kami. Atur dari dashboard kapan saja.</p></div></li></ol></div></section>
  <section class="sec"><div class="wrap"><span class="eyebrow">02 · FITUR</span><h2>Yang kamu dapat.</h2><dl class="feat">
    <div><dt>Bot Kallparker MD</dt><dd>Ratusan fitur siap pakai: menu, sticker, downloader, grup, dan lainnya.</dd></div>
    <div><dt>Multi bot, multi nomor</dt><dd>Tautkan nomor WhatsApp dari negara mana pun lewat kode pairing atau QR. Setiap nomor jalan sebagai bot sendiri.</dd></div>
    <div><dt>Gratis, premium opsional</dt><dd>Fitur bot sama untuk semua. Premium menambah jumlah bot.</dd></div>
    <div><dt>Aman &amp; adil</dt><dd>Bot yang spam dihentikan otomatis supaya server tetap lancar untuk semua.</dd></div></dl></div></section>
  <section class="sec" id="harga"><div class="wrap"><span class="eyebrow">03 · HARGA</span><h2>Pilih paketmu.</h2><p class="sub">Gratis untuk satu bot. Premium 30 hari untuk bot lebih banyak.</p><div id="harga-slot"></div></div></section>
  <section class="sec"><div class="wrap about"><img src="assets/imagekiyzx.png" alt="Kallparker MD" loading="lazy"><div><h2>Dibuat oleh Kallparker.</h2><p class="sub">Layanan host bot WhatsApp yang ringan dan jujur soal batasnya. Ada kendala? Chat owner langsung.</p><div class="cta-row"><a class="btn" href="https://wa.me/${ownerWa()}" target="_blank" rel="noopener">Chat owner</a></div></div></div></section>
  <section class="sec" id="faq"><div class="wrap"><span class="eyebrow">04 · FAQ</span><h2>Pertanyaan umum.</h2><div class="faq">
    <details><summary>Kenapa 1 akun hanya 1 bot?</summary><p>Setiap bot memakai RAM dan CPU server. Satu bot per akun supaya semua orang kebagian. Premium bisa sampai 10 bot.</p></details>
    <details><summary>Apakah pesanku dibaca?</summary><p>Bot membaca pesan yang masuk ke nomor yang ditautkan agar bisa membalas. Gunakan nomor khusus bot. Owner hanya memantau jumlah aktivitas dan command untuk mencegah spam.</p></details>
    <details><summary>Bagaimana cara membuat bot?</summary><p>Daftar akun, pasang nama dan foto bot, lalu tautkan nomor WhatsApp lewat kode pairing atau QR.</p></details>
    <details><summary>Bagaimana cara beli Premium?</summary><p>Pilih paket, scan QR, transfer, lalu kirim foto buktinya dari akunmu. Premium 30 hari aktif setelah disetujui owner.</p></details></div></div></section></main>
  <footer class="foot"><div class="wrap">${logo()}<div class="cols"><p>Host bot WhatsApp untuk ${CFG.domain}. Dengan memakai layanan ini kamu setuju tidak melakukan spam atau penipuan.</p></div></div></footer>`;
}

// ---------- masuk / daftar ----------
const ownerEntry = () => location.pathname.replace(/\/+$/, "") === "/owner";
function ownerGate() {
  return `<main class="auth"><div class="card"><div class="mark"><img class="lg" src="assets/icon.png" alt=""></div>
  <div class="tagl">${CFG.brand}</div><h1>Pintu owner</h1><p>Owner hanya bisa masuk lewat Google.</p>
  <button type="button" class="btn google block" data-act="google-login" data-owner="1"><span aria-hidden="true">G</span> Masuk sebagai owner</button>
  <div class="err" id="autherr" role="alert"></div></div></main>`;
}
function authPage(reg) {
  return `${topbar()}<main class="auth"><div class="card"><div class="mark"><img class="lg" src="assets/icon.png" alt=""></div>
  <div class="tagl">${CFG.brand}</div><h1>${reg ? "Buat akun" : "Masuk"}</h1><p>${reg ? "Username dan password. Gratis." : "Masuk dengan username atau akun Google."}</p>
  <button type="button" class="btn google block" data-act="google-login"><span aria-hidden="true">G</span> Lanjutkan dengan Google</button>
  <p class="hint" style="text-align:center;margin:10px 0">atau gunakan akun username dan password</p>
  <div class="seg"><button type="button" aria-pressed="${!reg}" data-act="authtab" data-v="0">Masuk</button><button type="button" aria-pressed="${reg}" data-act="authtab" data-v="1">Daftar</button></div>
  <form data-form="${reg ? "register" : "login"}" style="text-align:left">
    <div class="field"><label for="f1">${reg ? "Username" : "Username atau email"}</label><input class="input" id="f1" name="id" autocomplete="username" required maxlength="80" ${reg ? 'placeholder="3–20 huruf/angka"' : ""}></div>
    <div class="field"><label for="f2">Password</label><input class="input" id="f2" name="password" type="password" autocomplete="${reg ? "new-password" : "current-password"}" required minlength="${reg ? 6 : 1}" maxlength="64"></div>
    <div class="err" id="autherr" role="alert"></div>
    <button class="btn primary block">${reg ? "Buat akun" : "Masuk"}</button></form>
  <a class="back" href="/">← Kembali</a></div></main>`;
}

// ---------- dashboard ----------
const TABS = [["beranda", "Beranda", "home"], ["nomor", "Nomor", "phone"], ["riwayat", "Riwayat", "list"], ["setelan", "Setelan", "gear"], ["akun", "Akun", "user"]];
const OTABS = [["ringkasan", "Ringkasan", "home"], ["pengguna", "Pengguna", "users"], ["notif", "Notif", "bell"], ["riwayat", "Pesan", "chat"], ["aktivitas", "Aktivitas", "pulse"], ["log", "Log", "list"]];
function shell(tab, body, owner) {
  const isO = S.me.user.role === "owner";
  const tabs = owner ? [...OTABS, ["~app/nomor", "Bot saya", "phone"]] : isO ? [...TABS, ["~owner/ringkasan", "Panel", "shield"]] : TABS, base = owner ? "owner" : "app";
  const u = S.me.user;
  return `${topbar()}${S.me.maintenance.on ? `<div class="banner-m">${ico("wrench")} Mode maintenance aktif${owner ? " (hanya owner yang bisa masuk)" : ""}: ${esc(S.me.maintenance.msg)}</div>` : ""}<div class="dash"><nav class="tabs" aria-label="Navigasi">${tabs.map(([k, l, i]) => `<a href="${k[0] === "~" ? "/" + k.slice(1) : "/" + base + "/" + k}" ${k === tab ? 'aria-current="page"' : ""}>${ico(i)}<span>${l}${k === "beranda" && S.me.unread ? ` <b class="pip">${S.me.unread}</b>` : ""}</span></a>`).join("")}</nav><div class="dash-in" id="view">${body}</div></div>`;
}
const stateBadge = (s) => ({ online: ["ok", "Online"], starting: ["warn", "Menyambung"], pairing: ["warn", "Menunggu tautan"], off: ["", "Mati"], error: ["bad", "Error"], suspended: ["bad", "Ditangguhkan"] }[s] || ["", s]);
const badge = (s) => { const [c, t] = stateBadge(s); return `<span class="badge ${c}"><i class="dot ${c}"></i>${t}</span>`; };
const planBadge = (u) => (u.role === "owner" ? `<span class="badge ok">Owner</span>` : `<span class="badge">Member</span>`);

const stat = (l, v, i, c) => `<div class="stat"><small>${l}</small><b>${esc(v)}</b><span class="si ${c}">${ico(i)}</span></div>`;
const firstState = (m) => { const b = m.bots.find((x) => x.state === "online") || m.bots[0]; return b ? stateBadge(b.state)[1] : "Belum ada bot"; };
function berandaView() {
  const m = S.me, u = m.user, st = m.stats;
  const suspended = m.bots.find((b) => b.suspend);
  return `<div class="page-h"><h1>Halo, ${esc(u.username)}${vbadge(u)}</h1><p>${planBadge(u)}</p></div>
  ${suspended ? `<div class="note bad stack-gap">${esc(suspended.suspend.msg)}</div>` : ""}
  <div class="stats">${stat("Status", firstState(m), "pulse", "")}${stat("Harga", "Gratis", "gift", "y")}${stat("Runtime", dur(Math.max(0, ...m.bots.map((b) => b.uptime || 0))), "gear", "g")}${stat("Role", u.role === "owner" ? "Owner" : "Member", "user", "y")}${stat("Limit bot", m.limits.botsMax == null ? "Unlimited" : m.limits.botsUsed + " / " + m.limits.botsMax, "phone", "")}</div>
  <div class="card"><div class="srv-h"><h2>Notifikasi</h2>${m.unread ? `<button class="btn sm" data-act="readall">Tandai dibaca</button>` : ""}</div>
    ${m.notices.length ? `<ul class="notes">${m.notices.slice(0, 6).map((n) => `<li class="${n.unread ? "new" : ""} ${n.level}"><b>${esc(n.title)}</b>${n.body ? `<p>${esc(n.body)}</p>` : ""}<small>${ago(n.at)}</small></li>`).join("")}</ul>` : `<p class="muted" style="margin-top:10px">Belum ada notifikasi.</p>`}</div>
  <div class="card"><h2 style="font-size:20px;margin-bottom:6px">Server</h2>${botSummary(st)}</div>`;
}
const draft = { num: "", mode: "code", country: "" };
const wiz = { id: null, step: "" };   // alur bikin bot: nama -> tautkan nomor
function wizSteps(cur) {
  const steps = [["nama", "Nama"], ["nomor", "Nomor"]];
  return `<div class="wiz-steps">${steps.map(([k, l], i) => {
    const done = steps.findIndex((s) => s[0] === cur) > i;
    return `<span class="wiz-s ${k === cur ? "cur" : ""} ${done ? "done" : ""}">${done ? ico("check") : `<b>${i + 1}</b>`}<small>${l}</small></span>`;
  }).join(`<i class="wiz-ln"></i>`)}</div>`;
}
function wizardCard(b) {
  return `<div class="card botc wiz" data-bot="${b.id}">${wizSteps("nomor")}
    <h2 style="font-size:19px;margin:16px 0 4px">Tautkan nomor WhatsApp</h2><p class="muted" style="font-size:14px">Bot “${esc(b.name)}” tinggal satu langkah lagi: hubungkan nomornya.</p>
    ${connForm(b)}</div>`;
}
function connForm(b) {
  const iso = draft.country || guessIso(draft.num);
  return `<form class="conn" data-form="conn" data-id="${b.id}" style="margin-top:16px"><div class="seg"><button type="button" data-act="cmode" data-v="qr" aria-pressed="${draft.mode === "qr"}">Scan QR</button><button type="button" data-act="cmode" data-v="code" aria-pressed="${draft.mode === "code"}">Pairing Code</button></div>${draft.mode === "code" ? `<div class="field" style="margin:0 0 10px">${countrySelect(iso)}</div><input class="input" name="number" type="tel" inputmode="tel" placeholder="Nomor WhatsApp (0812… / +60 10…)" value="${esc(draft.num)}" autocomplete="off"><p class="hint" style="margin-top:6px">Semua negara bisa. Pilih negara lalu tulis nomor lokal, atau tulis lengkap dengan +kode negara.</p>` : `<p class="hint">Kode QR muncul setelah menekan Run.</p>`}<button class="btn primary run">Run</button></form>`;
}
function botCard(b, wizardOnly) {
  const pairing = b.state === "pairing" && (b.code || b.qr);
  return `<div class="card botc" data-bot="${b.id}"><div class="srv-h"><span class="bot-ph ph-e">${ico("bot")}</span><div><h2>${esc(b.name)}</h2><small>Bot ${b.idx + 1}${b.number ? " · +" + esc(b.number) : ""}${b.uptime ? " · " + dur(b.uptime) : ""}</small></div>${badge(b.state)}</div>
   ${b.error && b.state === "error" ? `<div class="note bad" style="margin-top:12px">${esc(b.error)}</div>` : ""}
   ${b.suspend ? `<div class="note bad" style="margin-top:12px">${esc(b.suspend.msg)}</div>` : ""}
   ${pairing ? (b.code ? `<div class="code"><b>${esc(b.code)}</b><p>Buka WhatsApp → Perangkat Tertaut → Tautkan Perangkat → Tautkan dengan nomor telepon, lalu masukkan kode ini.</p></div>` : `<div class="qr" data-qr="${esc(b.qr)}"></div><p class="hint" style="text-align:center;margin-top:10px">Pindai dari WhatsApp → Perangkat Tertaut.</p>`) : ""}
   ${b.state === "starting" || (b.state === "pairing" && !pairing) ? `<div class="wait"><span class="spin"></span>${b.registered ? "Menyambungkan ke WhatsApp…" : "Menyiapkan kode… biasanya 5–20 detik"}</div>` : ""}
   ${!b.registered && !b.suspend && b.state !== "starting" ? connForm(b) : ""}
   <div class="row" style="margin-top:16px">${b.suspend ? "" : b.registered ? (b.state === "online" || b.state === "starting" ? `<button class="btn sm" data-act="stop" data-id="${b.id}">Hentikan</button>` : `<button class="btn sm primary" data-act="start" data-id="${b.id}">Jalankan</button>`) + `<button class="btn sm" data-act="unlink" data-id="${b.id}">Putus nomor</button>` : ``}<button class="btn sm" data-act="logs" data-id="${b.id}">Log</button><button class="btn sm danger" data-act="delbot" data-id="${b.id}">Hapus</button></div></div>`;
}
function nomorView() {
  const m = S.me, can = m.limits.botsMax == null || m.limits.botsUsed < m.limits.botsMax;
  return `<div class="page-h"><h1>Koneksi WhatsApp</h1><p>${m.limits.botsMax == null ? m.limits.botsUsed + " bot · tanpa batas" : "1 akun, 1 bot."}</p></div>
   ${m.bots.map((b) => (b.id === wiz.id && wiz.step ? wizardCard(b) : botCard(b))).join("")}
   ${can ? `<div class="card"><h2 style="font-size:20px;margin-bottom:14px">${m.bots.length ? "Tambah bot" : "Buat botmu"}</h2><form data-form="newbot"><div class="field"><label>Nama bot</label><input class="input" name="name" maxlength="20" placeholder="mis. Kallparker MD" required><div class="hint">3–20 karakter. Nama ini tampil sebagai nama bot.</div></div><button class="btn primary block">Buat bot</button></form></div>` : ""}`;
}
function setelanView() {
  const m = S.me;
  if (!m.bots.length) return `<div class="page-h"><h1>Setelan</h1></div><div class="card empty"><h2>Belum ada bot</h2><p>Buat bot di tab Nomor dulu.</p><a class="btn primary" href="/app/nomor">Ke Nomor</a></div>`;
  return `<div class="page-h"><h1>Setelan</h1><p>Perubahan akan memulai ulang bot yang sedang online.</p></div>${m.bots.map((b) => `<form class="card" data-form="settings" data-id="${b.id}"><h2 style="font-size:20px;margin-bottom:14px">${esc(b.name)}</h2>
   <div class="field"><label>Nama bot</label><input class="input" name="name" value="${esc(b.name)}" maxlength="20"></div>
   <div class="field"><label>Nomor owner bot</label>${countrySelect(guessIso(b.settings.owner), "country")}<input class="input" style="margin-top:8px" name="owner" type="tel" inputmode="tel" value="${b.settings.owner ? "+" + esc(b.settings.owner) : ""}" placeholder="+628xxxxxxxxxx atau nomor lokal"><div class="hint">Nomor yang bisa memakai command khusus owner. Semua negara bisa.</div></div>
   <label class="switch"><span><b>Mode publik</b><small class="hint">Mati = bot hanya merespons owner.</small></span><span class="toggle"><input type="checkbox" name="public" ${b.settings.public ? "checked" : ""}></span></label>
   <button class="btn primary block" style="margin-top:12px">Simpan</button></form>`).join("")}`;
}
function akunView() {
  const u = S.me.user, own = u.role === "owner", pf = u.prefs || {};
  const p = N.perm();
  const sw = (k, t, h) => `<label class="switch"><span><b>${t}</b><small class="hint">${h}</small></span><span class="toggle"><input type="checkbox" data-pref="${k}" ${pf[k] !== false ? "checked" : ""}></span></label>`;
  const permRow = p === "granted" ? `<div class="np-perm ok"><div><b>${ico("check")} Izin notifikasi browser aktif</b><small>${N.pushActive() ? "Notifikasi tetap masuk walau web/APK ditutup." : "Sedang menyambungkan notifikasi latar belakang. Tekan Tes untuk memastikan."}</small></div><button type="button" class="btn sm" data-act="ntest">Tes</button></div>`
    : p === "denied" ? `<div class="note bad">Notifikasi diblokir di browser ini. Ketuk ikon gembok di address bar → Notifikasi → Izinkan, lalu muat ulang halaman.</div>`
    : p === "unsupported" ? `<div class="note">Browser ini belum mendukung notifikasi sistem. Notifikasi tetap muncul di dalam halaman.</div>`
    : `<div class="np-perm"><div><b>Izinkan notifikasi browser</b><small>Dapat chat dan info owner, walau web/APK sudah ditutup.</small></div><button type="button" class="btn sm primary" data-act="nperm">Izinkan</button></div>`;
  const pwCard = own
    ? `<div class="note">Owner masuk hanya lewat Google (${esc(u.email || "")}). Tidak ada password yang bisa diganti.</div>`
    : `<form class="card" data-form="password"><h2 class="h-sm">${u.hasPassword ? "Ganti password" : "Buat password"}</h2>
      ${u.hasPassword ? `<div class="field"><label>Password lama</label><input class="input" type="password" name="old" autocomplete="current-password" required></div>` : `<p class="hint" style="margin-bottom:12px">Akunmu dibuat lewat Google. Buat password supaya juga bisa masuk dengan username dan password.</p>`}
      <div class="field"><label>Password baru</label><input class="input" type="password" name="password" autocomplete="new-password" minlength="6" maxlength="64" required></div>
      <div class="field"><label>Ulangi password baru</label><input class="input" type="password" name="confirm" autocomplete="new-password" minlength="6" maxlength="64" required></div>
      <div class="hint" style="margin-bottom:12px">Minimal 6 karakter. Perangkat lain akan otomatis keluar setelah password diganti.</div>
      <button class="btn primary block">Simpan password</button></form>`;
  return `<div class="page-h"><h1>Akun</h1></div>
   <div class="card prof-card">
     <div class="banner ${u.banner ? "has" : ""}" ${u.banner ? `style="background-image:url('${esc(u.banner)}')"` : ""}><label class="cam banner-cam" title="Ganti banner" aria-label="Ganti banner">${ico("image")}<input type="file" accept="image/*" hidden data-img="banner"></label></div>
     <div class="prof-body"><div class="av-wrap">${avatarHtml(u, "big")}<label class="cam av-cam" title="Ganti foto" aria-label="Ganti foto profil">${ico("camera")}<input type="file" accept="image/*" hidden data-img="avatar"></label></div>
       <div class="prof-name"><h2>${esc(u.username)}${vbadge(u)}</h2><div class="prof-tags">${planBadge(u)}</div>${u.email ? `<small class="muted">${esc(u.email)}</small>` : ""}</div></div>
     <div class="kv" style="padding:0 20px 6px;margin-top:4px"><div><span>Status</span><b>${own ? "Owner" : "Member"}</b></div>${u.createdAt ? `<div><span>Bergabung</span><b>${fdate(u.createdAt)}</b></div>` : ""}</div>
     ${u.avatar || u.banner ? `<div class="row" style="padding:8px 20px 18px">${u.avatar ? `<button class="btn sm" data-act="imgdel" data-k="avatar">Hapus foto</button>` : ""}${u.banner ? `<button class="btn sm" data-act="imgdel" data-k="banner">Hapus banner</button>` : ""}</div>` : `<div style="height:14px"></div>`}
   </div>
   <form class="card" data-form="profile"><h2 class="h-sm">Edit profil</h2><div class="field"><label>Username</label><input class="input" name="username" value="${esc(u.username)}" minlength="3" maxlength="20" pattern="[A-Za-z0-9_.\-]{3,20}" autocomplete="off" required><div class="hint">3–20 karakter: huruf, angka, titik, strip, garis bawah. Dipakai juga untuk masuk. Maks. 3 kali ganti per hari.</div></div>
     <button class="btn primary block">Simpan profil</button></form>
   <div class="card"><h2 class="h-sm">Notifikasi</h2><p class="muted" style="font-size:14px;margin:4px 0 12px">Atur apa saja yang kamu terima.</p>${permRow}
     ${sw("toast", "Popup di halaman", "Banner notifikasi muncul saat web dibuka.")}${sw("system", "Notifikasi sistem browser", "Muncul di bar notifikasi HP, termasuk saat web/APK ditutup (butuh izin di atas).")}${sw("vibrate", "Getar", "Getar singkat di HP saat ada notifikasi baru.")}${sw("chat", "Pesan chat global", "Pesan baru di Chat Global saat kamu tidak sedang membukanya.")}${sw("broadcast", "Siaran dari owner", "Pengumuman untuk semua pengguna.")}${sw("bot", "Status bot", "Bot dihentikan atau aktif lagi.")}</div>
   ${pwCard}
   <div class="card row"><button class="btn" data-act="logout">${ico("out")} Keluar</button><button class="btn" data-act="logoutall">Keluar dari semua perangkat</button></div>`;
}

// ---------- owner ----------
const ow = () => S.ownerData;
const HF = { bot: "", dir: "", q: "", limit: 60 };   // filter riwayat pesan
const LF = { q: "", limit: 80 };                      // filter log aktivitas
async function ownerLoad(tab) {
  const d = ow();
  if (tab === "ringkasan") d.over = await api("/owner/overview");
  if (tab === "pengguna") d.users = (await api("/owner/users")).users;
  if (tab === "notif") { d.notices = (await api("/owner/notices")).notices; d.fbOwner = await N.fbOwnerReady(); }
  if (tab === "aktivitas") d.act = await api("/owner/activity");
  if (tab === "riwayat") d.hist = await api("/owner/history?" + new URLSearchParams({ bot: HF.bot, dir: HF.dir, q: HF.q, limit: HF.limit }));
  if (tab === "log") d.audit = (await api("/owner/audit?" + new URLSearchParams({ q: LF.q, limit: LF.limit }))).items;
}
function ownerView(tab) {
  const d = ow();
  if (tab === "ringkasan" && d.over) { const o = d.over, ma = o.maintenance; return `<div class="page-h"><h1>Ringkasan</h1><p>Kondisi server saat ini.</p></div>
    ${!o.depsReady ? `<div class="note bad" style="margin-bottom:14px">Dependency bot Kallparker MD belum terpasang. Jalankan <code>cd bot && npm install</code>.</div>` : ""}
    <div class="card"><div class="kv"><div><span>Bot online</span><b>${o.stats.online} / ${o.stats.total}</b></div><div><span>Pengguna</span><b>${o.users.total} (${o.users.banned} diblokir)</b></div><div><span>Batas total sesi</span><b>${o.limits.sessions || "Tanpa batas"}</b></div><div><span>Auto-stop spam</span><b>&gt; ${o.limits.spam} cmd/menit</b></div><div><span>RAM maks. per bot</span><b>${o.botMem} MB</b></div></div></div>
    <form class="card" data-form="maint"><h2 style="font-size:20px;margin-bottom:12px">Maintenance</h2><label class="switch" style="border:0;padding-top:0"><span><b>Mode maintenance</b><small class="hint">Website tidak bisa dibuka: pengunjung hanya melihat teks maintenance. Bot tetap berjalan. Owner masuk lewat <code>/owner</code>.</small></span><span class="toggle"><input type="checkbox" name="on" ${ma.on ? "checked" : ""}></span></label><div class="field"><label>Pesan</label><input class="input" name="msg" maxlength="200" value="${esc(ma.msg)}" placeholder="Website sedang maintenance"></div><button class="btn primary block">Simpan</button></form>`; }
  if (tab === "pengguna" && d.users) return `<div class="page-h"><h1>Pengguna</h1><p>${d.users.length} akun.</p></div>
    <form class="card" data-form="mkuser"><h2 style="font-size:20px;margin-bottom:12px">Buat akun</h2><div class="field"><label>Username</label><input class="input" name="username" required maxlength="20" autocomplete="off"></div><div class="field"><label>Password</label><input class="input" name="password" required minlength="6" maxlength="64" autocomplete="off"></div><button class="btn primary block">Buat akun</button></form>
    <input class="input" id="usearch" placeholder="Cari username…" style="margin-bottom:14px">
    <div id="ulist">${d.users.map(userRow).join("") || `<div class="card empty"><p>Belum ada pengguna.</p></div>`}</div>`;
  if (tab === "notif" && d.notices) return `<div class="page-h"><h1>Notifikasi</h1><p>Muncul di lonceng semua pengguna. Notifikasi untuk semua dikirim lewat Firebase agar masuk seketika.</p></div>
    <div class="card"><div class="srv-h"><div><h2 style="font-size:18px">Siaran realtime (Firebase)</h2><small>Status: ${esc(N.fbLabel())}</small></div><span class="badge ${N.N.fb === "live" ? "ok" : N.N.fb === "error" ? "bad" : "warn"}"><i class="dot ${N.N.fb === "live" ? "ok" : N.N.fb === "error" ? "bad" : "warn"}"></i>${N.N.fb === "live" ? "Online" : N.N.fb === "error" ? "Error" : "…"}</span></div>
      <p class="muted" style="font-size:14px;margin:10px 0 12px">${d.fbOwner ? "Akun owner sudah terhubung ke Firebase: siaran langsung masuk ke semua pengguna yang sedang membuka website." : "Untuk mengirim siaran seketika, hubungkan akun owner (login Google yang sama). Tanpa ini, notifikasi tetap sampai lewat server dalam ±12 detik."}</p>
      ${d.fbOwner ? `<span class="badge ok">Owner terhubung</span>` : `<button class="btn primary sm" data-act="fblogin">Hubungkan akun owner (Google)</button>`}</div>
    <form class="card" data-form="mknotice"><div class="field"><label>Judul</label><input class="input" name="title" required maxlength="80"></div><div class="field"><label>Isi</label><textarea class="input" name="body" maxlength="500"></textarea></div><div class="field"><label>Tujuan (kosong = semua pengguna)</label><input class="input" name="to" placeholder="username" autocomplete="off"></div><div class="field"><label>Jenis</label><select class="input" name="level"><option value="info">Info</option><option value="ok">Kabar baik</option><option value="warn">Peringatan</option><option value="bad">Penting</option></select></div><button class="btn primary block">Kirim</button></form>
    ${d.notices.map((n) => `<div class="card"><div class="srv-h"><div><h2 style="font-size:18px">${esc(n.title)}</h2><small>${ago(n.at)} · ${n.target === "all" ? "semua" : "pribadi"}</small></div><button class="btn sm danger" data-act="ndel" data-id="${n.id}">Hapus</button></div>${n.body ? `<p class="muted" style="margin-top:8px">${esc(n.body)}</p>` : ""}</div>`).join("")}`;
  if (tab === "aktivitas" && d.act) return `<div class="page-h"><h1>Aktivitas bot</h1><p>Command/menit, CPU, RAM. Bot &gt; ${d.act.spamLimit} cmd/menit selama 3 menit dihentikan otomatis.</p></div>
    ${d.act.bots.map((b) => { const hot = b.cmdPerMin > d.act.spamLimit * 0.6; return `<div class="card"><div class="srv-h"><div><h2 style="font-size:18px">${esc(b.name)}</h2><small>${esc(b.user)} ${b.number ? "· +" + esc(b.number) : ""}</small></div>${badge(b.state)}</div>
      <div class="kv"><div><span>Command / menit</span><b class="${hot ? "hot" : ""}">${b.cmdPerMin}</b></div><div><span>CPU / RAM</span><b>${b.cpu}% · ${b.rss} MB</b></div><div><span>Total masuk / keluar / command</span><b>${b.tot.in} / ${b.tot.out} / ${b.tot.cmds}</b></div></div>
      ${b.recent.length ? `<details class="rec"><summary>Command terbaru (${b.recent.length})</summary><ul>${b.recent.map((r) => `<li><code>${esc(r.x)}</code><small>${r.g ? "grup" : "pribadi"} · ${ago(r.t)}</small></li>`).join("")}</ul></details>` : ""}
      <div class="row" style="margin-top:12px">${b.suspend ? `<button class="btn sm primary" data-act="unsus" data-id="${b.id}">Aktifkan lagi</button>` : `<button class="btn sm danger" data-act="sus" data-id="${b.id}">Hentikan bot</button>`}<button class="btn sm" data-act="blog" data-id="${b.id}">Log</button></div></div>`; }).join("") || `<div class="card empty"><p>Belum ada bot.</p></div>`}`;
  if (tab === "riwayat" && d.hist) { const h = d.hist;
    return `<div class="page-h"><h1>Riwayat pesan</h1><p>Pesan yang dikirim semua bot, plus command yang masuk. Obrolan biasa tidak direkam.</p></div>
    <form class="card" data-form="hfilter"><div class="field"><label>Bot</label><select class="input" name="bot"><option value="">Semua bot</option>${h.bots.map((b) => `<option value="${esc(b.id)}" ${b.id === HF.bot ? "selected" : ""}>${esc(b.name)} · ${esc(b.user)}</option>`).join("")}</select></div>
      <div class="field"><label>Arah</label><select class="input" name="dir"><option value="" ${!HF.dir ? "selected" : ""}>Terkirim &amp; command masuk</option><option value="out" ${HF.dir === "out" ? "selected" : ""}>Hanya terkirim (keluar)</option><option value="in" ${HF.dir === "in" ? "selected" : ""}>Hanya command masuk</option></select></div>
      <div class="field"><label>Cari teks / nomor</label><input class="input" name="q" value="${esc(HF.q)}" maxlength="40" autocomplete="off"></div>
      <div class="row"><button class="btn primary">Terapkan</button><button type="button" class="btn" data-act="hclear">Hapus riwayat${HF.bot ? " bot ini" : " semua"}</button></div></form>
    ${h.items.length ? `<div class="card hist">${h.items.map((m) => `<div class="hrow ${m.d}"><div class="hm"><b>${m.d === "out" ? "↑ keluar" : "↓ masuk"}</b><span>${esc(m.botName)} · ${esc(m.user)}</span><small>${ftime(m.t)}</small></div><div class="hb"><small>${m.d === "out" ? "ke" : "dari"} ${esc(m.j)}${m.g ? " (grup)" : ""} · ${esc(m.k)}</small><p>${esc(m.x) || "<i>(tanpa teks)</i>"}</p></div></div>`).join("")}</div>
      ${h.items.length >= HF.limit && HF.limit < 200 ? `<button class="btn block" data-act="hmore">Tampilkan lebih banyak</button>` : ""}` : `<div class="card empty"><p>Belum ada pesan terekam.</p></div>`}`; }
  if (tab === "log" && d.audit) return `<div class="page-h"><h1>Log aktivitas</h1><p>Daftar, login, bot, dan semua tindakan owner.</p></div>
    <form class="card" data-form="lfilter"><div class="field"><label>Cari (nama / aksi / detail)</label><input class="input" name="q" value="${esc(LF.q)}" maxlength="40" autocomplete="off"></div><div class="row"><button class="btn primary">Cari</button><button type="button" class="btn danger" data-act="lclear">Hapus log</button></div></form>
    ${d.audit.length ? `<div class="card hist">${d.audit.map((e) => `<div class="hrow"><div class="hm"><b>${esc(e.who)}</b><span>${esc(e.act)}</span><small>${ftime(e.t)}${e.ip ? " · " + esc(e.ip) : ""}</small></div>${e.d ? `<div class="hb"><p>${esc(e.d)}</p></div>` : ""}</div>`).join("")}</div>
    ${d.audit.length >= LF.limit && LF.limit < 200 ? `<button class="btn block" data-act="lmore">Tampilkan lebih banyak</button>` : ""}` : `<div class="card empty"><p>Belum ada log.</p></div>`}`;
  return `<div class="skel" style="height:200px"></div>`;
}
function userRow(x) {
  return `<div class="card urow" data-name="${esc(x.username.toLowerCase())}"><div class="srv-h"><div><h2 style="font-size:18px">${esc(x.username)} ${x.banned ? `<span class="badge bad">Diblokir</span>` : ""}</h2><small>${x.email ? esc(x.email) + " · " : ""}daftar ${fdate(x.createdAt)} · terakhir ${ago(x.lastSeen)}${x.ip ? " · " + esc(x.ip) : ""}</small></div>${planBadge({ role: "user" })}</div>
   ${x.initPw ? `<div class="note" style="margin-top:10px">Password awal: <code>${esc(x.initPw)}</code></div>` : ""}
   ${x.bots.length ? `<p class="muted" style="font-size:14px;margin-top:10px">${x.bots.map((b) => esc(b.name) + " (" + b.state + ")").join(", ")}</p>` : ""}
   <div class="row" style="margin-top:12px"><button class="btn sm" data-act="upw" data-id="${x.id}" data-n="${esc(x.username)}">Reset password</button><button class="btn sm" data-act="uban" data-id="${x.id}" data-on="${x.banned ? 0 : 1}">${x.banned ? "Buka blokir" : "Blokir"}</button><button class="btn sm danger" data-act="udel" data-id="${x.id}" data-n="${esc(x.username)}">Hapus</button></div></div>`;
}

// ---------- maintenance ----------
const maintView = (msg) => `<main class="maint-only"><p>${esc(msg || "Website sedang maintenance")}</p></main>`;

// ---------- router ----------
let pollT = null, rendering = false;
// Sinkronkan DOM yang ada dengan HTML baru TANPA membuang elemen yang tidak berubah. Inilah yang menghentikan
// kedip-kedip dan membuat kolom nomor tetap bisa dipencet/diketik: dulu setiap polling mengganti seluruh innerHTML.
function syncAttrs(a, b) {
  for (const at of Array.from(a.attributes)) if (!b.hasAttribute(at.name) && at.name !== "data-done") a.removeAttribute(at.name);
  for (const at of Array.from(b.attributes)) {
    if (a.tagName === "DETAILS" && at.name === "open") continue;           // jangan menutup <details> yang dibuka pengguna
    if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value);
  }
}
function morph(from, to) {
  const fc = Array.from(from.childNodes), tc = Array.from(to.childNodes);
  for (let i = 0; i < Math.max(fc.length, tc.length); i++) {
    const a = fc[i], b = tc[i];
    if (!b) { a.remove(); continue; }
    if (!a) { from.appendChild(b.cloneNode(true)); continue; }
    if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName) { a.replaceWith(b.cloneNode(true)); continue; }
    if (a.nodeType !== 1) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; continue; }
    if (a.id !== b.id && (a.id || b.id)) { a.replaceWith(b.cloneNode(true)); continue; }
    if (/^(pm|rw|sisa|nt|harga)-slot$/.test(a.id)) continue;                     // diisi premium.js, jangan dikosongkan saat refresh
    syncAttrs(a, b);
    if (a.hasAttribute("data-qr") && a.dataset.qr === b.dataset.qr) continue;   // canvas QR digambar oleh JS
    if (a.tagName === "INPUT" || a.tagName === "TEXTAREA") continue;            // isi ketikan pengguna tidak disentuh
    morph(a, b);
  }
}
function filterUsers() { const v = $("#usearch"); if (!v) return; const q = v.value.toLowerCase(); document.querySelectorAll(".urow").forEach((r) => { r.style.display = r.dataset.name.includes(q) ? "" : "none"; }); }
function paint(html, soft) {
  const a = $("#app");
  if (soft && a.firstElementChild) { const t = document.createElement("div"); t.innerHTML = html; morph(a, t); }
  else a.innerHTML = html;
  wireQr();
  const v = $("#usearch"); if (v) { v.oninput = filterUsers; filterUsers(); }
}
let qrLib = null;
async function wireQr() {
  const els = document.querySelectorAll("[data-qr]"); if (!els.length) return;
  if (!qrLib) { qrLib = new Promise((res) => { if (window.QRCode) return res(window.QRCode); const s = document.createElement("script"); s.src = "https://cdn.jsdelivr.net/npm/qrcode@1.5.4/build/qrcode.min.js"; s.onload = () => res(window.QRCode); s.onerror = () => res(null); document.head.appendChild(s); }); }
  const Q = await qrLib; if (!Q) return;
  els.forEach((el) => { if (el.dataset.done === el.dataset.qr) return; el.dataset.done = el.dataset.qr; el.innerHTML = ""; const c = document.createElement("canvas"); el.appendChild(c); Q.toCanvas(c, el.dataset.qr, { width: 212, margin: 0 }); });
}

const APP_VIEWS = { beranda: () => `<div id="pm-slot"></div>` + berandaView(), nomor: nomorView, setelan: () => `<div id="sisa-slot"></div>` + setelanView(), akun: () => `<div id="sisa-slot"></div><div id="nt-slot"></div>` + akunView(), riwayat: () => `<div id="rw-slot"></div>` };

const isTyping = () => { const x = document.activeElement; return !!(x && /^(INPUT|TEXTAREA|SELECT)$/.test(x.tagName) && x.closest("#view")); };
// aman menggambar ulang? tidak bila ada modal, kolom sedang difokus, atau pengguna baru menyentuh layar (supaya bisa dipencet/diketik)
const canRepaint = () => !$("#modal").innerHTML && !isTyping() && Date.now() - lastTouch > 4000;

// soft = true: muat ulang di tempat (setelah aksi / polling): tanpa skeleton, tanpa lompat ke atas, DOM disinkronkan (tidak dibangun ulang)
async function route(soft) {
  soft = soft === true;
  clearTimeout(pollT);
  if (!soft) stopTraffic();
  const path = location.pathname, query = location.search.slice(1);
  const seg = path.split("/").filter(Boolean);
  if (!soft) window.scrollTo(0, 0);
  try { if (!S.pub) S.pub = await api("/public"); } catch (_) {}
  if (S.token && !S.me) { try { setSession(await api("/me")); } catch (e) { if (e.code !== "MAINTENANCE") S.token = null; } }
  if (S.me && S.me.maintenance) S.maint = S.me.maintenance.on && !isOwner() ? S.me.maintenance.msg : S.maint;
  if (S.pub && S.pub.maintenance) { if (S.pub.maintenance.on && !isOwner()) S.maint = S.pub.maintenance.msg || "Website sedang maintenance"; else if (!S.pub.maintenance.on) S.maint = null; }
  // pintu owner (/owner): login Google khusus owner. Selama maintenance hanya pintu ini yang terbuka.
  if (ownerEntry() && !isOwner() && (!S.me || S.maint)) { if (!S.me) return paint(ownerGate()); }
  if (S.maint && !isOwner()) return paint(maintView(S.maint));
  if (ownerEntry() && isOwner()) return go("/owner/ringkasan", true);
  const first = seg[0] || "";
  if (Chat) Chat.view(first === "chat");
  if (!first) { paint(landing()); startTraffic(); return; }
  if (first === "masuk" || first === "daftar") { if (S.me) return go(isOwner() ? "/owner/ringkasan" : "/app/beranda", true); return paint(authPage(first === "daftar" || /daftar=1/.test(query || ""))); }
  if (!S.me) return go("/masuk", true);
  if (first === "chat") { paint(Chat.page()); Chat.mount(); return; }
  if (first === "owner") {
    if (!isOwner()) return go("/app/beranda", true);
    const tab = OTABS.some((t) => t[0] === seg[1]) ? seg[1] : "ringkasan"; S.tab = tab;
    if (!soft) paint(shell(tab, ownerView(tab), true));
    try { await ownerLoad(tab); } catch (e) { return err(e); }
    if (S.tab === tab) paint(shell(tab, ownerView(tab), true), true);
    if (tab === "aktivitas" || tab === "ringkasan") {
      const tick = async () => {
        if (S.tab !== tab || !location.pathname.startsWith("/owner/" + tab)) return;
        if (canRepaint()) { try { await ownerLoad(tab); if (S.tab === tab && canRepaint()) paint(shell(tab, ownerView(tab), true), true); } catch (_) {} }
        pollT = setTimeout(tick, 6000);
      };
      pollT = setTimeout(tick, 6000);
    }
    return;
  }
  if (first === "app") {
    if (isOwner() && !seg[1]) return go("/owner/ringkasan", true);
    const tab = TABS.some((t) => t[0] === seg[1]) ? seg[1] : "beranda"; S.tab = tab;
    if (tab === "nomor" || tab === "setelan") await loadCountries();
    paint(shell(tab, APP_VIEWS[tab]()), soft);
    const poll = async () => {
      if (S.tab !== tab || !location.pathname.startsWith("/app/" + tab) && !(tab === "beranda" && /^\/app\/?$/.test(location.pathname))) return;
      try {
        const j = await api("/me"); setSession(j);
        // hanya Beranda & Nomor yang berubah sendiri (status bot); tab lain cukup menyimpan data terbaru tanpa menggambar ulang
        if (S.tab === tab && (tab === "beranda" || tab === "nomor") && canRepaint()) paint(shell(tab, APP_VIEWS[tab]()), true);
      } catch (_) { if (S.maint && !isOwner()) return paint(maintView(S.maint)); }
      const busy = S.me && S.me.bots.some((b) => ["pairing", "starting"].includes(b.state));
      pollT = setTimeout(poll, busy ? 2500 : 8000);
    };
    pollT = setTimeout(poll, 2500);
    return;
  }
  go("/", true);
}

// ---------- login Google ----------
async function finishGoogle(fb, user) {
  const idToken = await user.getIdToken(true);
  const j = await api("/google-login", "POST", { idToken, device, ownerOnly: ownerEntry() });
  setSession(j); S.redirected = false;
  safeSet("kz-fb", "1");   // sesi Firebase dipertahankan: owner untuk siaran realtime, semua pengguna Google untuk cermin profil
  fbMirror(S.me.user);
  go(isOwner() ? "/owner/ringkasan" : "/app/beranda");
}
// kembali dari redirect Google (dipakai bila popup diblokir, mis. browser dalam aplikasi)
async function resumeGoogleRedirect() {
  try {
    const fb = await loadFirebase();
    if (!fb.redirectPending()) return;
    const user = await fb.finishRedirect();
    if (user) await finishGoogle(fb, user);
  } catch (x) { try { const fb = await loadFirebase(); toast(x.code ? fb.explain(x) : x.message, true); } catch (_) { err(x); } }
}
try { if (sessionStorage.getItem("kz-google-redirect") === "1") resumeGoogleRedirect(); } catch (_) {}

// ---------- aksi ----------
const refresh = async () => { setSession(await api("/me")); route(true); };
document.addEventListener("click", (e) => {
  const b = e.target.closest(".eye"); if (!b) return;
  const i = b.parentElement.querySelector("input"); const show = i.type === "password"; i.type = show ? "text" : "password"; b.textContent = show ? "Sembunyikan" : "Lihat"; b.setAttribute("aria-pressed", show);
});
function addEyes() { document.querySelectorAll('input[type="password"]').forEach((i) => { if (i.parentElement.classList.contains("pw")) return; const w = document.createElement("div"); w.className = "pw"; i.replaceWith(w); w.appendChild(i); const b = document.createElement("button"); b.type = "button"; b.className = "eye"; b.textContent = "Lihat"; b.setAttribute("aria-pressed", "false"); w.appendChild(b); }); }
new MutationObserver(addEyes).observe(document.body, { childList: true, subtree: true }); 
document.addEventListener("click", async (e) => {
  const el = e.target.closest("[data-act]"); if (!el) return;
  const a = el.dataset.act, id = el.dataset.id;
  try {
    if (a === "google-login") {
      el.disabled = true;
      try {
        const fb = await loadFirebase();
        const user = await fb.signInGoogle();
        if (user) await finishGoogle(fb, user);   // null = halaman berpindah (redirect), dilanjutkan saat dimuat ulang
      } catch (x) { loadFirebase().then((fb) => toast(x.code && x.code.startsWith("auth/") ? fb.explain(x) : x.message, true)).catch(() => err(x)); }
      finally { el.disabled = false; }
    }
    else if (a === "menu") { document.body.classList.add("menu-open"); const d = $("#drawer"); if (d) d.setAttribute("aria-hidden", "false"); }
    else if (a === "apk") downloadApk();
    else if (a === "apkcancel") { if (apkDl.stop) apkDl.stop(); }
    else if (a === "apksave") saveApk();
    else if (a === "install") { document.body.classList.remove("menu-open"); const d = $("#drawer"); if (d) d.setAttribute("aria-hidden", "true"); await installApp(); }
    else if (a === "menuclose") { document.body.classList.remove("menu-open"); const d = $("#drawer"); if (d) d.setAttribute("aria-hidden", "true"); }
    else if (a === "grp") { const g = el.closest(".dg"); g.classList.toggle("open"); el.setAttribute("aria-expanded", g.classList.contains("open")); }
    else if (a === "wizskip" || a === "wiznext") { wiz.step = el.dataset.step || "nomor"; route(true); }
    else if (a === "theme") { const t = document.documentElement.dataset.theme === "light" ? "dark" : "light"; document.documentElement.dataset.theme = t; safeSet("kz-theme", t); }
    else if (a === "authtab") { go(el.dataset.v === "1" ? "/masuk?daftar=1" : "/masuk"); }
    else if (a === "readall") { await api("/notices/read", "POST"); N.markAllRead(); await refresh(); }
    else if (a === "bell") N.toggle();
    else if (a === "assistant") openAssistant();
    else if (a === "fblogin") { const ok = await N.fbOwnerLogin(S.me.user.email); if (ok) { toast("Akun owner terhubung ke Firebase"); ow().fbOwner = true; route(true); } }
    else if (a === "nperm") { const r = await N.requestPermission(); if (r === "granted") { const j = await api("/profile", "POST", { prefs: { system: true } }); setSession(j); } route(true); }
    else if (a === "ntest") { if (!(await N.testNotification())) toast("Notifikasi tidak bisa ditampilkan. Periksa pengaturan notifikasi perangkat/browser.", true); }
    else if (a === "imgdel") { const j = await api("/profile/image?kind=" + el.dataset.k, "DELETE"); setSession(j); fbMirror(j.user); toast(el.dataset.k === "avatar" ? "Foto dihapus" : "Banner dihapus"); route(true); }
    else if (a === "logout") logout();
    else if (a === "logoutall") { await api("/logout-all", "POST"); logout(true); }
    else if (a === "start") { await api(`/bots/${id}/start`, "POST"); await refresh(); }
    else if (a === "stop") { await api(`/bots/${id}/stop`, "POST"); await refresh(); }
    else if (a === "unlink") confirmBox("Putus nomor?", "Sesi WhatsApp bot dihapus. Kamu bisa menautkan lagi kapan saja.", "Putus nomor", async () => { await api(`/bots/${id}/unlink`, "POST"); await refresh(); });
    else if (a === "delbot") confirmBox("Hapus bot?", "Bot dan sesinya dihapus permanen, slot kembali kosong.", "Hapus", async () => { await api(`/bots/${id}`, "DELETE"); await refresh(); });
    else if (a === "cmode") { draft.mode = el.dataset.v; const n = document.querySelector('.conn [name=number]'); if (n) draft.num = n.value; route(true); }
    else if (a === "logs") { const j = await api(`/bots/${id}/logs`); modal(`<h2>Log bot</h2><div class="term" style="margin:0"><div class="term-h"><i></i><i></i><i></i><span>bot — log</span></div><pre>${esc(j.logs.join("\n") || "(kosong)")}</pre></div><div class="row"><button class="btn" data-close>Tutup</button></div>`); }
    else if (a === "pairform") {
      modal(`<h2>Hubungkan nomor</h2><div class="seg" id="pm"><button type="button" data-m="code" aria-pressed="true">Kode pairing</button><button type="button" data-m="qr" aria-pressed="false">Kode QR</button></div><form><div class="field" id="nf"><label>Nomor WhatsApp</label><input class="input" name="number" inputmode="numeric" placeholder="6281234567890" autocomplete="off"><div class="hint">Awali kode negara tanpa +. Gunakan nomor khusus bot.</div></div><div class="row"><button type="button" class="btn" data-close>Batal</button><button class="btn primary">Lanjut</button></div></form>`, (m, close) => {
        let mode = "code"; m.querySelectorAll("#pm button").forEach((b) => b.addEventListener("click", () => { mode = b.dataset.m; m.querySelectorAll("#pm button").forEach((x) => x.setAttribute("aria-pressed", x === b)); $("#nf", m).style.display = mode === "code" ? "" : "none"; }));
        m.querySelector("form").addEventListener("submit", async (ev) => { ev.preventDefault(); try { await api(`/bots/${id}/pair`, "POST", { mode, number: new FormData(ev.target).get("number") }); close(); toast("Menyiapkan… kode muncul sebentar lagi"); await refresh(); } catch (x) { err(x); } });
      });
    }
    // owner
    else if (a === "upw") ask("Reset password " + el.dataset.n, [{ name: "password", label: "Password baru", max: 64 }], "Simpan", async (d) => { await api(`/owner/users/${id}/password`, "POST", d); toast("Password diganti"); route(true); });
    else if (a === "hmore") { HF.limit = Math.min(200, HF.limit + 60); route(true); }
    else if (a === "lmore") { LF.limit = Math.min(200, LF.limit + 80); route(true); }
    else if (a === "hclear") confirmBox("Hapus riwayat pesan?", HF.bot ? "Riwayat bot yang dipilih dihapus." : "Riwayat SEMUA bot dihapus.", "Hapus", async () => { await api("/owner/history/clear", "POST", { bot: HF.bot }); toast("Riwayat dihapus"); route(true); });
    else if (a === "lclear") confirmBox("Hapus log aktivitas?", "Semua log aktivitas dihapus permanen.", "Hapus", async () => { await api("/owner/audit/clear", "POST", {}); toast("Log dihapus"); route(true); });
    else if (a === "uban") { await api(`/owner/users/${id}/ban`, "POST", { on: el.dataset.on === "1" }); route(true); }
    else if (a === "udel") confirmBox("Hapus " + el.dataset.n + "?", "Akun dan semua botnya dihapus permanen.", "Hapus", async () => { await api(`/owner/users/${id}`, "DELETE"); route(true); });
    else if (a === "ndel") { await api(`/owner/notices/${id}`, "DELETE"); await N.fbRemove(id); route(true); }
    else if (a === "sus") ask("Hentikan bot", [{ name: "msg", label: "Alasan (opsional)", max: 100 }], "Hentikan", async (d) => { await api(`/owner/bots/${id}/suspend`, "POST", { on: true, msg: d.msg }); route(true); });
    else if (a === "unsus") { await api(`/owner/bots/${id}/suspend`, "POST", { on: false }); route(true); }
    else if (a === "blog") { const j = await api(`/owner/bots/${id}/logs`, "POST", {}); modal(`<h2>Log bot</h2><pre class="logbox">${esc(j.logs.join("\n") || "(kosong)")}</pre><div class="row"><button class="btn" data-close>Tutup</button></div>`); }
  } catch (x) { err(x); }
});

document.addEventListener("submit", async (e) => {
  const f = e.target.closest("[data-form]"); if (!f) return;
  e.preventDefault();
  const kind = f.dataset.form, d = Object.fromEntries(new FormData(f)), btn = f.querySelector("button:not([type])");
  if (btn) btn.disabled = true;
  try {
    if (kind === "login" || kind === "register") {
      const box = $("#autherr");
      try { const j = kind === "login" ? await api("/login", "POST", { id: d.id, password: d.password }) : await api("/register", "POST", { username: d.id, password: d.password, device }); setSession(j); S.redirected = false; go(isOwner() ? "/owner/ringkasan" : "/app/beranda"); }
      catch (x) { if (box) box.textContent = x.message; if (x.code === "MAINTENANCE") route(true); }
    }
    else if (kind === "conn") { if (d.country) { draft.country = d.country; safeSet("kz-country", d.country); } await api(`/bots/${f.dataset.id}/pair`, "POST", { mode: draft.mode, number: d.number, cc: dialOfIso(d.country) }); if (wiz.id === f.dataset.id) { wiz.id = null; wiz.step = ""; toast("Bot siap! Tinggal tautkan dari WhatsApp."); } else toast(draft.mode === "qr" ? "Menyiapkan QR…" : "Meminta kode… tunggu beberapa detik"); await refresh(); }
    else if (kind === "newbot") { const j = await api("/bots", "POST", { name: d.name }); wiz.id = j.bot.id; wiz.step = "nomor"; toast("Bot dibuat. Lanjutkan tautkan nomornya."); await refresh(); }
    else if (kind === "settings") { await api(`/bots/${f.dataset.id}`, "PATCH", { name: d.name, owner: d.owner, cc: dialOfIso(d.country), public: !!d.public }); toast("Tersimpan"); await refresh(); }
    else if (kind === "password") {
      if (d.password !== d.confirm) throw new Error("Ulangi password tidak sama dengan password baru");
      const j = await api("/password", "POST", { old: d.old || "", password: d.password, confirm: d.confirm });
      setSession(j); toast("Password berhasil diganti"); f.reset(); fbMirror(j.user, { passwordChangedAt: Date.now() }); route(true);   // hanya waktu ganti yang dicatat, bukan passwordnya
    }
    else if (kind === "profile") { const j = await api("/profile", "POST", { username: d.username }); setSession(j); fbMirror(j.user); toast("Profil disimpan"); route(true); }
    else if (kind === "maint") { await api("/owner/maintenance", "POST", { on: !!d.on, msg: d.msg }); toast(d.on ? "Maintenance aktif" : "Maintenance mati"); await refresh(); }
    else if (kind === "mkuser") { const j = await api("/owner/users", "POST", d); toast("Akun dibuat: " + j.user.username); route(true); }
    else if (kind === "hfilter") { HF.bot = d.bot || ""; HF.dir = d.dir || ""; HF.q = d.q || ""; HF.limit = 60; route(true); }
    else if (kind === "lfilter") { LF.q = d.q || ""; LF.limit = 80; route(true); }
    else if (kind === "mknotice") {
      const j = await api("/owner/notices", "POST", d);
      if (j.notice && j.notice.scope === "all") {
        try { await N.fbPublish(j.notice); toast("Notifikasi terkirim ke semua (realtime)"); }
        catch (x) { toast(x.code === "needs-login" ? "Tersimpan di server (sampai 12 dtk). Agar masuk seketika, hubungkan akun owner ke Firebase di bawah." : "Tersimpan di server, tapi siaran Firebase gagal: " + (x.code || x.message), true); }
      } else toast("Notifikasi pribadi terkirim");
      f.reset(); route(true);
    }
  } catch (x) { err(x); }
  if (btn) btn.disabled = false;
});

document.addEventListener("input", (e) => { if (e.target.name === "number" && e.target.closest(".conn")) draft.num = e.target.value; });
document.addEventListener("change", (e) => { if (e.target.name === "country" && e.target.closest(".conn")) { draft.country = e.target.value; safeSet("kz-country", e.target.value); } });
document.addEventListener("change", async (e) => {
  const t = e.target; if (!t || !t.matches) return;
  if (t.matches("input[data-img]")) {
    const f = t.files && t.files[0]; t.value = ""; if (!f) return;
    if (f.size > 12e6) return toast("File terlalu besar (maks. 12 MB)", true);
    const kind = t.dataset.img;
    const upload = async (data) => {
      try {
        toast("Mengunggah…");
        const j = await api("/profile/image", "POST", { kind, data }); setSession(j); fbMirror(j.user);
        toast(kind === "avatar" ? "Foto profil diganti" : "Banner diganti"); route(true);
      } catch (x) { err(x); }
    };
    try {
      if (kind === "avatar") cropImage(f, 400, 240, upload);
      else await upload(await fitImage(f, 1000, 333, 380));
    } catch (x) { err(x); }
  } else if (t.matches("input[data-pref]")) {
    const k = t.dataset.pref, v = t.checked;
    try {
      if (k === "system" && v && N.perm() === "default") await N.requestPermission();
      const j = await api("/profile", "POST", { prefs: { [k]: v } }); setSession(j); fbMirror(j.user);
      if (k === "system") await N.syncPush(true);
      if (k === "system" && v && N.perm() === "denied") toast("Aktif, tapi browser memblokir notifikasi. Izinkan lewat pengaturan situs.", true);
    } catch (x) { t.checked = !v; err(x); }
  }
});
window.addEventListener("popstate", () => { window.dispatchEvent(new Event("kz-route")); route(); });
// link internal berpindah halaman tanpa reload; anchor landing (data-scroll) hanya menggulir
document.addEventListener("click", (e) => {
  if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest && e.target.closest("a[href]"); if (!a || a.target || a.hasAttribute("download")) return;
  if (a.dataset.scroll) { e.preventDefault(); const t = document.getElementById(a.dataset.scroll); if (t) t.scrollIntoView({ behavior: "smooth" }); return; }
  const h = a.getAttribute("href");
  if (!h || h[0] !== "/" || h[1] === "/" || h.startsWith("/api/") || /\.[a-z0-9]{2,5}($|\?)/i.test(h)) return;
  e.preventDefault(); go(h);
});

// ---------- notifikasi realtime ----------
// Firebase (siaran owner) dimulai oleh N.init(); notifikasi pribadi dari server dicek tiap 12 detik saat login.
async function pullNotices() {
  if (!S.token || document.hidden) return;
  try { const j = await api("/notices"); N.ingestServer(j.notices, true); if (S.me) S.me.unread = j.unread; } catch (_) {}
}
setInterval(pullNotices, 12000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) pullNotices(); });
// "Tandai dibaca" di panel lonceng -> samakan dengan server
window.addEventListener("kz-notif-read", async () => {
  if (!S.token) return;
  try { await api("/notices/read", "POST"); if (S.me) { S.me.unread = 0; (S.me.notices || []).forEach((n) => { n.unread = false; }); if (canRepaint()) route(true); } } catch (_) {}
});
window.addEventListener("kz-fb-state", () => { if (S.tab === "notif" && location.pathname.startsWith("/owner/notif") && canRepaint()) route(true); });   // status Firebase di tab Notif owner
Chat = initChat({ S, api, go, esc, toast, isOwner, confirmBox, notify: (m) => N.chatPush(m) });
if (S.token) Chat.start();
N.setPushHost({ api, toast, token: () => S.token });
addEventListener("kz-push-sync", async () => { try { setSession(await api("/me")); await N.syncPush(true); } catch (_) {} });
if (!S.token) N.dropPush();
document.addEventListener("click", (e) => { if (e.target.closest('[data-go="chat"]')) { e.preventDefault(); go("/chat"); } });
N.init();
N.registerSW();
if (location.hash.startsWith("#/")) history.replaceState(null, "", location.hash.slice(1));   // bookmark lama /#/app/beranda
route();
