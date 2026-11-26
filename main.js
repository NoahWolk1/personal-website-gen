(() => {
  "use strict";

  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const saveData = !!(navigator.connection && navigator.connection.saveData);
  const hasIO = "IntersectionObserver" in window;

  $$("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));

  /* ── Theme ─────────────────────────────────────────────────── */
  function setTheme(t) {
    root.dataset.theme = t;
    try { localStorage.setItem("theme", t); } catch { /* private mode */ }
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.content = t === "light" ? "#fafafa" : "#0b0b0c";
  }
  const toggleTheme = () => setTheme((root.dataset.theme || "light") === "light" ? "dark" : "light");
  $$("[data-theme-toggle]").forEach((b) => b.addEventListener("click", toggleTheme));

  /* ── Nav: border once scrolled, highlight current section ─── */
  const nav = $(".nav");
  const onScroll = () => nav.classList.toggle("is-scrolled", window.scrollY > 8);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  const navLinks = $$(".nav__links a");
  const targets = [$(".hero"), ...navLinks.map((a) => $(a.getAttribute("href")))].filter(Boolean);
  if (hasIO) {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const id = "#" + e.target.id; // hero has no id → nothing highlighted
          navLinks.forEach((a) =>
            a.getAttribute("href") === id ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")
          );
        }
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    targets.forEach((t) => io.observe(t));
  }

  /* ── Reveal on scroll ──────────────────────────────────────── */
  const revealEls = $$("[data-reveal]");
  revealEls.forEach((el) => {
    const sibs = [...el.parentElement.children].filter((c) => c.hasAttribute("data-reveal"));
    el.style.setProperty("--i", Math.min(sibs.indexOf(el), 4));
  });
  if (hasIO && !reduced) {
    const rio = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.add("is-in");
          rio.unobserve(e.target);
        }
      },
      { threshold: 0.1, rootMargin: "0px 0px -40px 0px" }
    );
    revealEls.forEach((el) => rio.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-in"));
  }

  /* ── Mockup videos: only play while on screen ─────────────── */
  const videos = $$("video.demo");
  const autoplay = !reduced && !saveData;
  const play = (v) => { const p = v.play(); if (p) p.catch(() => {}); };
  if (hasIO) {
    const vio = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting && autoplay) play(e.target);
          else e.target.pause();
        }
      },
      { threshold: 0.35 }
    );
    videos.forEach((v) => vio.observe(v));
  }
  if (!autoplay) {
    // reduced motion / data saver: play on hover or focus instead
    videos.forEach((v) => {
      const card = v.closest(".card") || v.parentElement;
      card.addEventListener("pointerenter", () => play(v));
      card.addEventListener("pointerleave", () => v.pause());
      card.addEventListener("focusin", () => play(v));
    });
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) videos.forEach((v) => v.pause());
  });

  /* ── Menu / quick jump (Menu button, ⌘K or /) ─────────────── */
  const dlg = $("#cmdk");
  const input = $(".cmdk__input", dlg);
  const list = $(".cmdk__list", dlg);
  const go = (sel) => () => $(sel)?.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
  const open = (url) => () => window.open(url, "_blank", "noopener");
  const ITEMS = [
    { g: "Sections", label: "Research", run: go("#research"), k: "sanz lab dtrc animal indicators chimp" },
    { g: "Sections", label: "Projects", run: go("#projects"), k: "work built" },
    { g: "Sections", label: "Experience", run: go("#experience"), k: "internships narb finz" },
    { g: "Sections", label: "Extracurriculars", run: go("#activities"), k: "ai club robotics activities" },
    { g: "Sections", label: "About", run: go("#about"), k: "bio photo" },
    { g: "Projects", label: "Coordinate", hint: "↗", run: open("https://coordinate-agents.vercel.app"), k: "cal hacks space tess planet" },
    { g: "Projects", label: "Nimble Robot Arm", hint: "↗", run: open("https://github.com/washu-robotics-nimble/trossen-arm"), k: "robotics lerobot" },
    { g: "Projects", label: "Battle Labs", hint: "↗", run: open("https://battlelabs.app/"), k: "game fighter smash" },
    { g: "Projects", label: "AnyGraph", hint: "↗", run: open("https://anygraphfrontend2.vercel.app/"), k: "graph" },
    { g: "Projects", label: "UrgencyFlow", hint: "↗", run: open("https://urgency-frontend.vercel.app/"), k: "hackwashu triage" },
    { g: "Links", label: "GitHub", hint: "↗", run: open("https://github.com/NoahWolk1"), k: "code" },
    { g: "Links", label: "LinkedIn", hint: "↗", run: open("https://www.linkedin.com/in/noah-wolk-a49716323/"), k: "resume" },
    { g: "Links", label: "WashU AI Club", hint: "↗", run: open("https://www.instagram.com/washuaiclub/"), k: "instagram club" },
    { g: "Settings", label: "Toggle theme", run: toggleTheme, k: "dark light mode" },
  ];

  let filtered = ITEMS;
  let active = 0;

  function render() {
    const q = input.value.trim().toLowerCase();
    filtered = q ? ITEMS.filter((it) => `${it.label} ${it.g} ${it.k}`.toLowerCase().includes(q)) : ITEMS;
    active = Math.min(active, Math.max(filtered.length - 1, 0));
    list.textContent = "";
    if (!filtered.length) {
      list.innerHTML = '<li class="cmdk__empty">No results</li>';
      input.removeAttribute("aria-activedescendant");
      return;
    }
    let group = "";
    filtered.forEach((it, i) => {
      if (it.g !== group) {
        group = it.g;
        const h = document.createElement("li");
        h.className = "cmdk__group";
        h.setAttribute("role", "presentation");
        h.textContent = group;
        list.appendChild(h);
      }
      const li = document.createElement("li");
      li.className = "cmdk__item";
      li.id = "cmdk-" + i;
      li.setAttribute("role", "option");
      const label = document.createElement("span");
      const hint = document.createElement("span");
      label.textContent = it.label;
      hint.textContent = it.hint || "";
      li.append(label, hint);
      li.addEventListener("pointermove", () => { if (active !== i) { active = i; mark(); } });
      li.addEventListener("click", () => run(i));
      list.appendChild(li);
    });
    mark();
  }

  function mark() {
    $$(".cmdk__item", list).forEach((li) => {
      const sel = li.id === "cmdk-" + active;
      li.setAttribute("aria-selected", String(sel));
      // scroll only the list, never the page
      if (sel && dlg.open) {
        const top = li.offsetTop;
        const bottom = top + li.offsetHeight;
        if (top < list.scrollTop) list.scrollTop = top - 6;
        else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight + 6;
      }
    });
    input.setAttribute("aria-activedescendant", "cmdk-" + active);
  }

  function run(i) {
    const it = filtered[i];
    if (!it) return;
    dlg.close();
    setTimeout(it.run, 30);
  }

  function openMenu() {
    if (dlg.open) return;
    input.value = "";
    active = 0;
    render();
    dlg.showModal();
    input.focus();
  }

  input.addEventListener("input", () => { active = 0; render(); });
  input.addEventListener("keydown", (e) => {
    if (!filtered.length) return;
    if (e.key === "ArrowDown") { e.preventDefault(); active = (active + 1) % filtered.length; mark(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); active = (active - 1 + filtered.length) % filtered.length; mark(); }
    else if (e.key === "Enter") { e.preventDefault(); run(active); }
  });
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  $$("[data-cmdk-open]").forEach((b) => b.addEventListener("click", openMenu));

  document.addEventListener("keydown", (e) => {
    const el = document.activeElement;
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      dlg.open ? dlg.close() : openMenu();
    } else if (!typing && !dlg.open && e.key === "/") {
      e.preventDefault();
      openMenu();
    }
  });
})();
