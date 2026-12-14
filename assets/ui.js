/* =====================================================================
   NextStep — umumiy UI skripti
   ---------------------------------------------------------------------
   1) Pastki navigatsiya (barcha sahifalarda BIR joydan yasaladi —
      HTML ichida takroriy copy-paste yo'q)
   2) Sahifalar orasidagi o'tish animatsiyasi
   3) Auth (kirish) paytida yuklanish indikatori
   4) Kurs sahifalarida mashq turini interaktiv tanlash
   ===================================================================== */
(function () {
  "use strict";

  const doc = document;
  const root = doc.documentElement;
  const inKurslar = /\/kurslar\//.test(location.pathname);
  const base = inKurslar ? "../" : "./";
  const file = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------- 1. Pastki navigatsiya ------------------------- */
  const ICONS = {
    home: '<path d="M3 10.7 12 3.5l9 7.2"/><path d="M5.6 9.4V20.5h12.8V9.4"/>',
    kurslar:
      '<path d="M12 7.2c-2-1.4-4.6-1.8-7.3-1.4V19c2.7-.4 5.3 0 7.3 1.4"/><path d="M12 7.2c2-1.4 4.6-1.8 7.3-1.4V19c-2.7-.4-5.3 0-7.3 1.4"/><path d="M12 7.2v13.2"/>',
    chat: '<path d="M20.5 11.8a7.7 7.7 0 0 1-7.7 7.7H7.6L3.5 22v-6.9a7.7 7.7 0 0 1 7.7-7.7h1.6a7.7 7.7 0 0 1 7.7 7.7Z"/>',
    profile: '<circle cx="12" cy="8.2" r="3.6"/><path d="M4.8 20.4c.8-3.6 3.7-5.5 7.2-5.5s6.4 1.9 7.2 5.5"/>'
  };

  const NAV_ITEMS = [
    { key: "home", href: "index.html", label: "Bosh sahifa" },
    { key: "kurslar", href: "index.html#kurslar", label: "Kurslar" },
    { key: "chat", href: "chat.html", label: "Chat" },
    { key: "profile", href: "profil.html", label: "Profil" }
  ];

  function activeKey() {
    if (file === "chat.html") return "chat";
    if (file === "profil.html" || file === "sertifikat.html") return "profile";
    if (file === "index.html" || file === "") return "home";
    return inKurslar ? "kurslar" : "";
  }

  function mountNav() {
    if (doc.querySelector(".ns-bottom-nav")) return;
    const nav = doc.createElement("nav");
    nav.className = "ns-bottom-nav";
    nav.setAttribute("aria-label", "Asosiy navigatsiya");
    const active = activeKey();

    nav.innerHTML = NAV_ITEMS.map((item) => {
      const isActive = item.key === active;
      return (
        `<a href="${base}${item.href}" data-nav-key="${item.key}" class="ns-bottom-nav__item${isActive ? " is-active" : ""}"` +
        (isActive ? ' aria-current="page"' : "") +
        `><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"` +
        ` stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[item.key]}</svg>` +
        `<span>${item.label}</span></a>`
      );
    }).join("");

    doc.body.appendChild(nav);
    doc.body.classList.add("ns-has-nav");
  }

  /* --------------------- 2. Sahifa o'tish animatsiyasi --------------------- */
  const supportsViewTransition =
    "startViewTransition" in doc && typeof CSS !== "undefined" && CSS.supports &&
    CSS.supports("view-transition-name: none");

  function setupTransitions() {
    root.classList.add("ns-page-in");

    if (reduceMotion || supportsViewTransition) {
      // View Transitions bor brauzerda CSS o'zi yumshoq o'tishni beradi
      return;
    }

    doc.addEventListener("click", (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest("a[href]");
      if (!link) return;
      if (link.target && link.target !== "_self") return;
      if (link.hasAttribute("download") || link.dataset.noTransition !== undefined) return;

      let url;
      try { url = new URL(link.href, location.href); } catch (_) { return; }
      if (url.origin !== location.origin) return;
      // O'sha sahifadagi #anchor — animatsiyasiz
      if (url.pathname === location.pathname && url.search === location.search && url.hash) return;

      event.preventDefault();
      root.classList.add("ns-page-out");
      window.setTimeout(() => { location.href = url.href; }, 170);
    });

    // Foydalanuvchi "orqaga" bosganda (bfcache) sahifa ko'rinmasin
    window.addEventListener("pageshow", () => root.classList.remove("ns-page-out"));
  }

  /* ----------------------- 3. Auth yuklanish indikatori ------------------- */
  function setupAuthLoader() {
    if (!doc.getElementById("nsTopLoader")) {
      const bar = doc.createElement("div");
      bar.id = "nsTopLoader";
      bar.setAttribute("aria-hidden", "true");
      doc.body.appendChild(bar);
    }
    const bar = doc.getElementById("nsTopLoader");

    doc.addEventListener("ns:auth-loading", (event) => {
      const on = !!(event.detail && event.detail.loading);
      bar.classList.toggle("is-on", on);
      doc.body.classList.toggle("ns-auth-busy", on);
    });
  }

  /* -------------------- 4. Mashq turini interaktiv tanlash ---------------- */
  function setupPicker() {
    const grid = doc.querySelector("[data-picker]");
    if (!grid) return;
    const cards = Array.from(grid.querySelectorAll("a[href]"));
    if (cards.length < 2) return;

    const cta = doc.createElement("div");
    cta.className = "ns-picker-cta";
    cta.innerHTML =
      '<button type="button" class="ns-picker-cta__btn">Boshlash</button>';
    doc.body.appendChild(cta);
    const btn = cta.querySelector("button");
    let selected = null;

    const labelOf = (card) => {
      const h3 = card.querySelector("h3");
      return h3 ? h3.textContent.trim() : (card.getAttribute("aria-label") || "Boshlash");
    };

    function select(card) {
      cards.forEach((c) => {
        c.classList.toggle("is-selected", c === card);
        c.setAttribute("aria-pressed", c === card ? "true" : "false");
      });
      selected = card;
      btn.textContent = "Boshlash · " + labelOf(card);
      cta.classList.add("is-on");
    }

    cards.forEach((card) => {
      card.setAttribute("aria-pressed", "false");
      card.addEventListener("click", (event) => {
        // Birinchi bosish — tanlash; tanlangan kartani yana bosish — o'tish
        if (card.classList.contains("is-selected")) return;
        event.preventDefault();
        select(card);
      });
    });

    btn.addEventListener("click", () => {
      if (selected) location.href = selected.href;
    });
  }


  /* ------------- 5. Mobil klaviatura: input fokusida nav yashiriladi ------------- */
  function setupKeyboardGuard() {
    const body = doc.body;
    const isField = (el) =>
      !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable);

    const sync = () => body.classList.toggle("ns-kb-open", isField(doc.activeElement));

    doc.addEventListener("focusin", sync);
    doc.addEventListener("focusout", () => window.setTimeout(sync, 140));

    // Ba'zi brauzerlarda klaviatura ochilganda fokus eventi kechikadi —
    // vizual viewport kichrayishini ham kuzatamiz.
    if (window.visualViewport) {
      const vv = window.visualViewport;
      let baseHeight = vv.height;
      vv.addEventListener("resize", () => {
        const shrunk = baseHeight - vv.height > 120;
        if (shrunk) body.classList.add("ns-kb-open");
        else if (!isField(doc.activeElement)) body.classList.remove("ns-kb-open");
        if (!shrunk) baseHeight = vv.height;
      });
    }
  }

  /* ------- 6. Scroll-spy: index'da "Kurslar" bo'limiga yetganda nav item yonadi ------- */
  function setupScrollSpy() {
    const nav = doc.querySelector(".ns-bottom-nav");
    const section = doc.getElementById("kurslar");
    if (!nav || !section) return;

    const items = {};
    nav.querySelectorAll("[data-nav-key]").forEach((el) => { items[el.dataset.navKey] = el; });
    if (!items.home || !items.kurslar) return;

    let frame = 0;

    function setActive(key) {
      Object.keys(items).forEach((k) => {
        const el = items[k];
        const on = k === key;
        el.classList.toggle("is-active", on);
        if (on) el.setAttribute("aria-current", "page");
        else el.removeAttribute("aria-current");
      });
    }

    function apply() {
      const rect = section.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      // Bo'lim ekranga kirganda "Kurslar", yuqoridagi hero'da "Bosh sahifa" faol
      const visible = rect.top <= vh * 0.55 && rect.bottom >= vh * 0.25;
      const key = visible ? "kurslar" : "home";
      const current = nav.querySelector(".ns-bottom-nav__item.is-active");
      if (current && current.dataset.navKey === key) return;
      setActive(key);
    }

    function onScroll() {
      if (frame) return;
      frame = window.requestAnimationFrame(() => { frame = 0; apply(); });
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    window.addEventListener("load", apply);
    apply();
  }

  /* ------------------------------- Ishga tushirish ------------------------ */
  function boot() {
    mountNav();
    setupTransitions();
    setupAuthLoader();
    setupPicker();
    setupKeyboardGuard();
    setupScrollSpy();

    // AI (demo) tugmasi — barcha sahifalarda
    const ai = doc.createElement("script");
    ai.src = base + "assets/ai.js";
    ai.defer = true;
    doc.head.appendChild(ai);
  }

  if (doc.readyState === "loading") {
    doc.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
