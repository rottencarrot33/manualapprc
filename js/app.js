(function () {
  "use strict";

  const view = document.getElementById("view");
  const titleEl = document.getElementById("title");
  const backBtn = document.getElementById("back");
  const tabs = [...document.querySelectorAll("[data-tab]")];

  const store = {
    get(key, fallback) {
      try {
        const v = localStorage.getItem(key);
        return v == null ? fallback : JSON.parse(v);
      } catch (e) {
        return fallback;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch (e) {}
    }
  };

  const ICONS = {
    restaurant: '<path d="M7 3v8a2 2 0 0 0 2 2v8M5 3v6M9 3v6M17 21V3c-2 1-3 4-3 7h3"/>',
    hotel: '<path d="M3 20V5M3 15h18v5M21 15v-3a3 3 0 0 0-3-3h-7v6"/><circle cx="7" cy="11" r="2"/>',
    retail: '<path d="M4 9h16l-1 11H5L4 9zM8 9V7a4 4 0 0 1 8 0v2"/>',
    wholesale: '<path d="M3 8l9-5 9 5v11H3V8z"/><path d="M7 19v-6h10v6M7 16h10"/>',
    accounting: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 7h6M9 11h2M13 11h2M9 15h2M13 15h2"/>'
  };
  const BIZ = [
    { id: "restaurant", name: "Εστίαση" },
    { id: "hotel", name: "Ξενοδοχείο" },
    { id: "retail", name: "Λιανική" },
    { id: "wholesale", name: "Χονδρική και αποθήκη" },
    { id: "accounting", name: "Λογιστήριο" }
  ];
  const svg = (paths) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
  const TICK = svg('<path d="M5 12l5 5 9-10"/>');
  const SEARCH = svg('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>');

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  function normChar(c) {
    let n = c.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    if (n === "ς") n = "σ";
    return n.length === 1 ? n : c.toLowerCase().charAt(0) || c;
  }

  function norm(s) {
    let out = "";
    for (const c of s) out += normChar(c);
    return out;
  }

  function toTerms(query) {
    return norm(query)
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => (/^[α-ω]+$/.test(w) && w.length >= 5 ? w.replace(/[αεηιουωσ]{1,2}$/, "") : w));
  }

  function highlight(el, words) {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((node) => {
      const text = node.nodeValue;
      const n = norm(text);
      const ranges = [];
      words.forEach((w) => {
        let from = 0;
        let pos;
        while ((pos = n.indexOf(w, from)) !== -1) {
          ranges.push([pos, pos + w.length]);
          from = pos + w.length;
        }
      });
      if (!ranges.length) return;
      ranges.sort((a, b) => a[0] - b[0]);
      const merged = [ranges[0]];
      for (const r of ranges.slice(1)) {
        const last = merged[merged.length - 1];
        if (r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
        else merged.push(r);
      }
      const frag = document.createDocumentFragment();
      let cur = 0;
      merged.forEach(([a, b]) => {
        if (a > cur) frag.append(text.slice(cur, a));
        const mark = document.createElement("mark");
        mark.textContent = text.slice(a, b);
        frag.append(mark);
        cur = b;
      });
      if (cur < text.length) frag.append(text.slice(cur));
      node.replaceWith(frag);
    });
  }

  const sections = [...document.querySelectorAll("#content [data-manual]")].map((sec) => ({
    title: sec.querySelector("h2").textContent.trim(),
    cats: [...sec.querySelectorAll("[data-cat]")].map((c) => {
      const intro = c.querySelector(".acc-body > p");
      const cat = {
        id: c.id,
        title: c.querySelector(".acc-btn .min-w-0").textContent.trim(),
        biz: (c.dataset.biz || "").split(/\s+/).filter(Boolean),
        intro: intro ? intro.innerHTML : "",
        tasks: []
      };
      cat.tasks = [...c.querySelectorAll("[data-task]")].map((a, i) => ({
        id: `${c.id}-${i + 1}`,
        cat,
        title: a.querySelector("h3").textContent.trim(),
        html: a.innerHTML,
        text: norm(a.textContent.replace(/\s+/g, " "))
      }));
      return cat;
    })
  }));
  const catById = new Map();
  const taskById = new Map();
  sections.forEach((s) => s.cats.forEach((c) => {
    catById.set(c.id, c);
    c.tasks.forEach((t) => taskById.set(t.id, t));
  }));

  let biz = store.get("biz", null);
  if (!Array.isArray(biz) || !biz.length) biz = null;
  let theme = store.get("theme", "dark");
  let query = "";
  let fromSearch = false;
  let steps = 0;
  const scrollPos = new Map();

  function applyTheme() {
    document.documentElement.classList.toggle("dark", theme === "dark");
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = theme === "dark" ? "#0a0c09" : "#ffffff";
  }

  const allowed = (cat) => !!biz && cat.biz.some((b) => biz.includes(b));
  const visibleSections = () =>
    sections.map((s) => ({ title: s.title, cats: s.cats.filter(allowed) })).filter((s) => s.cats.length);

  function frame(title, { back = false, tab = null, tabsShown = true } = {}) {
    titleEl.textContent = title;
    document.title = title === "Manual" ? "Manual" : `${title} · Manual`;
    backBtn.hidden = !back;
    document.body.classList.toggle("no-tabs", !tabsShown);
    tabs.forEach((t) => {
      const on = t.dataset.tab === tab;
      t.classList.toggle("on", on);
      if (on) t.setAttribute("aria-current", "page");
      else t.removeAttribute("aria-current");
    });
  }

  function bizButtons(selected) {
    return BIZ.map((b) => `
      <button type="button" class="biz" data-biz="${b.id}" aria-pressed="${selected.includes(b.id)}">
        <span class="bi">${svg(ICONS[b.id])}</span>
        <span><b>${esc(b.name)}</b></span>
        <span class="tick">${TICK}</span>
      </button>`).join("");
  }

  function renderSetup() {
    frame("Manual", { tabsShown: false });
    let picked = biz ? [...biz] : [];
    view.innerHTML = `
      <div class="setup">
        <h2>Τι επιχείρηση έχετε;</h2>
        <div class="biz-list">${bizButtons(picked)}</div>
        <button type="button" class="primary" id="go" ${picked.length ? "" : "disabled"}>Συνέχεια</button>
      </div>`;
    const go = view.querySelector("#go");
    view.querySelectorAll(".biz").forEach((btn) => btn.addEventListener("click", () => {
      const id = btn.dataset.biz;
      picked = picked.includes(id) ? picked.filter((x) => x !== id) : picked.concat(id);
      btn.setAttribute("aria-pressed", String(picked.includes(id)));
      go.disabled = !picked.length;
    }));
    go.addEventListener("click", () => {
      biz = BIZ.map((b) => b.id).filter((id) => picked.includes(id));
      store.set("biz", biz);
      location.replace("#home");
    });
  }

  function renderHome() {
    frame("Manual", { tab: "home" });
    const secs = visibleSections();
    view.innerHTML = `
      <h1 class="big">Manual</h1>
      ${secs.map((s) => `
        <h2 class="sec-h">${esc(s.title)}</h2>
        <div class="list">
          ${s.cats.map((c) => `
            <a class="row" href="#c-${c.id}">
              <span class="row-t">${esc(c.title)}</span>
              <span class="badge">${c.tasks.length}</span>
              <span class="chev" aria-hidden="true"></span>
            </a>`).join("")}
        </div>`).join("")}`;
  }

  function renderCategory(cat) {
    frame(cat.title, { back: true, tab: "home" });
    view.innerHTML = `
      <h1 class="big">${esc(cat.title)}</h1>
      ${cat.intro ? `<p class="intro">${cat.intro}</p>` : ""}
      <div class="list">
        ${cat.tasks.map((t) => `
          <a class="row" href="#t-${t.id}">
            <span class="row-t">${esc(t.title)}</span>
            <span class="chev" aria-hidden="true"></span>
          </a>`).join("")}
      </div>`;
  }

  function renderTask(task) {
    const cat = task.cat;
    frame(cat.title, { back: true, tab: fromSearch ? "search" : "home" });
    const i = cat.tasks.indexOf(task);
    const prev = cat.tasks[i - 1];
    const next = cat.tasks[i + 1];
    view.innerHTML = `
      <article class="task-card">${task.html}</article>
      <div class="pager">
        ${prev ? `<a href="#t-${prev.id}"><span>‹ Προηγούμενη</span>${esc(prev.title)}</a>` : ""}
        ${next ? `<a class="next" href="#t-${next.id}"><span>Επόμενη ›</span>${esc(next.title)}</a>` : ""}
      </div>`;
    if (fromSearch && query.trim()) highlight(view.querySelector(".task-card"), toTerms(query.trim()));
  }

  function renderSearch() {
    frame("Αναζήτηση", { tab: "search" });
    view.innerHTML = `
      <h1 class="big">Αναζήτηση</h1>
      <div class="search-field">${SEARCH}<input id="sq" type="search" autocomplete="off" enterkeyhint="search" aria-label="Αναζήτηση"></div>
      <div id="results"></div>`;
    const input = view.querySelector("#sq");
    const results = view.querySelector("#results");
    input.value = query;

    function run() {
      query = input.value;
      const raw = query.trim();
      if (!raw) {
        results.innerHTML = "";
        return;
      }
      const words = toTerms(raw);
      const hits = [];
      visibleSections().forEach((s) => s.cats.forEach((c) => c.tasks.forEach((t) => {
        if (words.every((w) => t.text.includes(w))) hits.push(t);
      })));
      if (!hits.length) {
        results.innerHTML = `<div class="empty">Δεν βρέθηκε τίποτα.</div>`;
        return;
      }
      results.innerHTML = `
        <div class="list">
          ${hits.map((t) => `
            <a class="row" href="#t-${t.id}" data-from-search>
              <span class="row-t">${esc(t.title)}</span>
              <span class="chev" aria-hidden="true"></span>
            </a>`).join("")}
        </div>`;
      results.querySelectorAll(".row-t").forEach((el) => highlight(el, words));
    }

    let timer;
    input.addEventListener("input", () => {
      clearTimeout(timer);
      timer = setTimeout(run, 120);
    });
    run();
    if (!query) setTimeout(() => input.focus(), 50);
  }

  function renderSettings() {
    frame("Ρυθμίσεις", { tab: "settings" });
    view.innerHTML = `
      <h1 class="big">Ρυθμίσεις</h1>
      <h2 class="sec-h">Η επιχείρησή μου</h2>
      <div class="list">
        ${BIZ.map((b) => `
          <label class="set-row">
            <span class="row-t">${esc(b.name)}</span>
            <span class="switch"><input type="checkbox" data-biz="${b.id}" ${biz.includes(b.id) ? "checked" : ""}><span></span></span>
          </label>`).join("")}
      </div>
      <h2 class="sec-h">Εμφάνιση</h2>
      <div class="seg" role="group" aria-label="Θέμα">
        <button type="button" data-theme-set="light" aria-pressed="${theme === "light"}">Φωτεινό</button>
        <button type="button" data-theme-set="dark" aria-pressed="${theme !== "light"}">Σκοτεινό</button>
      </div>`;

    const boxes = [...view.querySelectorAll("input[data-biz]")];
    const sync = () => {
      const on = boxes.filter((b) => b.checked);
      boxes.forEach((b) => { b.disabled = on.length === 1 && b.checked; });
    };
    boxes.forEach((box) => box.addEventListener("change", () => {
      biz = boxes.filter((b) => b.checked).map((b) => b.dataset.biz);
      store.set("biz", biz);
      sync();
    }));
    sync();
    view.querySelectorAll("[data-theme-set]").forEach((btn) => btn.addEventListener("click", () => {
      theme = btn.dataset.themeSet;
      store.set("theme", theme);
      applyTheme();
      view.querySelectorAll("[data-theme-set]").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
    }));
  }

  let current = "";
  let lastDepth = -1;
  let skipAnim = false;
  let titleObserver = null;
  const depthOf = (h) => (h.startsWith("t-") ? 2 : h.startsWith("c-") ? 1 : 0);

  function afterRender(hash) {
    const depth = depthOf(hash);
    view.classList.remove("a-fwd", "a-back", "a-fade");
    if (!skipAnim && lastDepth >= 0) {
      void view.offsetWidth;
      view.classList.add(depth > lastDepth ? "a-fwd" : depth < lastDepth ? "a-back" : "a-fade");
    }
    skipAnim = false;
    lastDepth = depth;
    view.style.transform = "";
    view.style.opacity = "";

    if (titleObserver) titleObserver.disconnect();
    const big = view.querySelector(".big");
    titleEl.classList.toggle("show", !big);
    if (big && "IntersectionObserver" in window) {
      titleObserver = new IntersectionObserver(([entry]) => {
        titleEl.classList.toggle("show", !entry.isIntersecting);
      }, { rootMargin: "-58px 0px 0px 0px" });
      titleObserver.observe(big);
    }
  }

  function route() {
    if (current) scrollPos.set(current, window.scrollY);
    const hash = decodeURIComponent(location.hash.slice(1));
    current = hash || "home";
    if (!biz && hash !== "setup") {
      location.replace("#setup");
      return;
    }
    let restore = scrollPos.get(current) || 0;
    if (hash === "setup") renderSetup();
    else if (hash === "search") renderSearch();
    else if (hash === "settings") renderSettings();
    else if (hash.startsWith("c-") && catById.has(hash.slice(2)) && allowed(catById.get(hash.slice(2)))) renderCategory(catById.get(hash.slice(2)));
    else if (hash.startsWith("t-") && taskById.has(hash.slice(2)) && allowed(taskById.get(hash.slice(2)).cat)) {
      renderTask(taskById.get(hash.slice(2)));
      restore = 0;
    } else {
      if (hash && hash !== "home") {
        location.replace("#home");
        return;
      }
      renderHome();
    }
    window.scrollTo(0, restore);
    afterRender(hash || "home");
  }

  document.addEventListener("click", (e) => {
    const link = e.target.closest("a[href^='#']");
    if (link) {
      if (link.closest("#results")) fromSearch = true;
      else if (!link.closest(".pager")) fromSearch = false;
      if (link.hash === location.hash) {
        e.preventDefault();
        window.scrollTo(0, 0);
      }
    }
  });

  window.addEventListener("hashchange", () => {
    steps++;
    route();
  });

  function goBack() {
    if (steps > 0) history.back();
    else {
      const hash = location.hash.slice(1);
      const task = hash.startsWith("t-") && taskById.get(hash.slice(2));
      location.hash = task ? `#c-${task.cat.id}` : "#home";
    }
  }
  backBtn.addEventListener("click", goBack);

  const dialog = document.getElementById("shot-modal");
  const shotImg = document.getElementById("shot-img");
  const shotCap = document.getElementById("shot-cap");
  view.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-shot]");
    if (!btn) return;
    const img = btn.querySelector("img");
    shotImg.src = btn.dataset.shot;
    shotImg.alt = img ? img.alt : "";
    shotCap.textContent = btn.dataset.cap || "";
    dialog.showModal();
  });
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) dialog.close();
  });

  const haptics = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Haptics;
  const TAPPABLE = ".row, .tab, .biz, .primary, .pager a, .seg button, .icon-btn, .set-row, .chip-edit";
  document.addEventListener("pointerdown", (e) => {
    const el = e.target.closest(TAPPABLE);
    if (!el || el.disabled) return;
    const r = el.getBoundingClientRect();
    const size = Math.max(r.width, r.height) * 2;
    const dot = document.createElement("span");
    dot.className = "rp";
    dot.style.width = dot.style.height = `${size}px`;
    dot.style.left = `${e.clientX - r.left - size / 2}px`;
    dot.style.top = `${e.clientY - r.top - size / 2}px`;
    el.append(dot);
    setTimeout(() => dot.remove(), 520);
  });
  document.addEventListener("click", (e) => {
    if (haptics && e.target.closest(TAPPABLE + ", .switch input")) haptics.impact({ style: "LIGHT" }).catch(() => {});
  });

  let swipe = null;
  view.addEventListener("touchstart", (e) => {
    const t = e.touches[0];
    if (e.touches.length !== 1 || t.clientX > 28 || depthOf(location.hash.slice(1)) === 0) return;
    swipe = { x: t.clientX, y: t.clientY, dx: 0, on: false };
  }, { passive: true });
  view.addEventListener("touchmove", (e) => {
    if (!swipe) return;
    const t = e.touches[0];
    const dx = t.clientX - swipe.x;
    const dy = t.clientY - swipe.y;
    if (!swipe.on) {
      if (Math.abs(dy) > Math.abs(dx)) {
        swipe = null;
        return;
      }
      if (dx > 8) swipe.on = true;
    }
    if (swipe.on) {
      swipe.dx = Math.max(0, dx);
      view.classList.add("dragging");
      view.style.transform = `translateX(${swipe.dx}px)`;
      view.style.opacity = String(1 - Math.min(swipe.dx / window.innerWidth, 0.6));
    }
  }, { passive: true });
  view.addEventListener("touchend", () => {
    if (!swipe) return;
    const done = swipe.on && swipe.dx > Math.min(110, window.innerWidth * 0.3);
    view.classList.remove("dragging");
    swipe = null;
    if (done) {
      skipAnim = false;
      goBack();
    } else {
      view.classList.add("settle");
      view.style.transform = "";
      view.style.opacity = "";
      setTimeout(() => view.classList.remove("settle"), 220);
    }
  });

  const nativeApp = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
  if (nativeApp) {
    nativeApp.addListener("backButton", () => {
      if (dialog.open) {
        dialog.close();
        return;
      }
      const hash = location.hash.slice(1) || "home";
      if (hash === "home" || hash === "setup") nativeApp.exitApp();
      else goBack();
    });
  }

  applyTheme();
  route();
})();
