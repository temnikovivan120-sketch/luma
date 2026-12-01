/* LUMA — interactions */
(() => {
  "use strict";
  const D = window.LUMA;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const state = {
    lang: localStorage.getItem("luma-lang") || "ru",
    game: "all",
    query: "",
    modalProduct: null,
    plan: "d1"
  };

  const t = (k) => (D.i18n[state.lang] && D.i18n[state.lang][k]) || D.i18n.ru[k] || k;
  const L = (v) => (typeof v === "string" ? v : v[state.lang] || v.ru);
  const fmt = (n) => Math.round(n).toLocaleString(state.lang === "ru" ? "ru-RU" : "en-US").replace(/,/g, state.lang === "ru" ? " " : ",");
  const rub = (n) => `${fmt(n)} ₽`;
  const gameById = (id) => D.games.find((g) => g.id === id);
  const stars = (n = 5) => `<span class="stars" aria-label="${n}/5">${'<svg><use href="#i-star"/></svg>'.repeat(n)}</span>`;
  const statusBadge = (s) =>
    s === "safe"
      ? `<span class="badge badge--safe"><i class="dot dot--green dot--pulse"></i>${t("status.safe")}</span>`
      : `<span class="badge badge--updating"><i class="dot dot--yellow dot--pulse"></i>${t("status.updating")}</span>`;
  const extraBadge = (b) => (b === "hot" ? `<span class="badge badge--hot">🔥 HOT</span>` : b === "new" ? `<span class="badge badge--new">NEW</span>` : "");
  const ago = (m) => (m < 60 ? `${m} ${t("status.min")}` : `${Math.floor(m / 60)} ${t("status.h")}`);

  /* ---------------- i18n ---------------- */
  function applyLang() {
    document.documentElement.lang = state.lang;
    $$("[data-i18n]").forEach((el) => (el.textContent = t(el.dataset.i18n)));
    $$("[data-i18n-html]").forEach((el) => (el.innerHTML = t(el.dataset.i18nHtml)));
    $$("[data-i18n-ph]").forEach((el) => (el.placeholder = t(el.dataset.i18nPh)));
    $$(".lang__btn").forEach((b) => b.classList.toggle("is-active", b.dataset.lang === state.lang));
    $(".lang").dataset.active = state.lang;
    document.title = state.lang === "ru" ? "LUMA — приватное игровое ПО нового поколения" : "LUMA — next-generation private gaming software";
    renderFilters();
    renderGrid();
    renderStatus();
    renderReviews();
    renderFaq();
    if (state.modalProduct) renderModal(state.modalProduct);
    syncAuthLabel();
  }
  $$(".lang__btn").forEach((b) =>
    b.addEventListener("click", () => {
      state.lang = b.dataset.lang;
      localStorage.setItem("luma-lang", state.lang);
      applyLang();
    })
  );

  /* ---------------- header ---------------- */
  const header = $("#header");
  const onScroll = () => {
    header.classList.toggle("is-scrolled", window.scrollY > 10);
    document.body.classList.toggle("is-past-hero", window.scrollY > window.innerHeight * 0.75);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const burger = $("#burger");
  const nav = $("#nav");
  burger.addEventListener("click", () => {
    const open = !nav.classList.contains("is-open");
    nav.classList.toggle("is-open", open);
    burger.classList.toggle("is-open", open);
    burger.setAttribute("aria-expanded", open);
  });
  $$(".nav__link").forEach((a) =>
    a.addEventListener("click", () => {
      nav.classList.remove("is-open");
      burger.classList.remove("is-open");
    })
  );

  // active link on scroll
  const sections = ["top", "catalog", "status", "faq", "reviews", "support"].map((id) => document.getElementById(id)).filter(Boolean);
  const spy = () => {
    const y = window.scrollY + window.innerHeight * 0.35;
    let current = "top";
    sections.forEach((s) => {
      if (s.id !== "top" && s.offsetTop <= y) current = s.id;
    });
    $$(".nav__link").forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === "#" + current));
  };
  window.addEventListener("scroll", spy, { passive: true });

  /* ---------------- filters + grid ---------------- */
  function renderFilters() {
    const box = $("#filters");
    box.innerHTML = D.games
      .map((g) => {
        const count = g.id === "all" ? D.products.length : D.products.filter((p) => p.game === g.id).length;
        return `<button class="filter ${state.game === g.id ? "is-active" : ""}" role="tab" aria-selected="${state.game === g.id}" data-game="${g.id}">
          <svg><use href="#${g.icon}"/></svg><span>${L(g.name)}</span><span class="filter__count">${count}</span></button>`;
      })
      .join("");
  }
  $("#filters").addEventListener("click", (e) => {
    const b = e.target.closest(".filter");
    if (!b) return;
    state.game = b.dataset.game;
    renderFilters();
    renderGrid();
    b.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  });
  $("#search").addEventListener("input", (e) => {
    state.query = e.target.value.trim().toLowerCase();
    renderGrid();
  });
  $$("[data-filter-link]").forEach((a) =>
    a.addEventListener("click", () => {
      state.game = a.dataset.filterLink;
      renderFilters();
      renderGrid();
    })
  );

  function cardHTML(p, i) {
    const g = gameById(p.game);
    return `<article class="card spot" style="--i:${i}" data-id="${p.id}">
      <div class="card__cover cover-${p.game}" data-open="${p.id}" role="button" tabindex="0" aria-label="${t("card.quick")}: ${p.name}">
        <div class="card__badges">${statusBadge(p.status)}${extraBadge(p.badge)}</div>
        <div class="card__title-art">${p.art}</div>
        <span class="card__quick" title="${t("card.quick")}"><svg><use href="#i-eye"/></svg></span>
      </div>
      <div class="card__body">
        <div class="card__game"><svg><use href="#${g.icon}"/></svg>${L(g.name)}</div>
        <h3 class="card__name">${p.name}</h3>
        <div class="card__rating">${stars(5)}<b>${p.rating.toFixed(1)}</b><span>· ${fmt(p.reviews)} ${t("card.reviews")}</span></div>
        <div class="tags">${p.tags.map((x) => `<span class="tag">${x}</span>`).join("")}</div>
        <div class="card__foot">
          <div class="price"><small>${t("card.from")}</small><b>${rub(p.price)}</b></div>
          <button class="btn btn--primary card__btn" data-open="${p.id}">${t("card.more")} / ${t("card.buy")}</button>
        </div>
      </div>
    </article>`;
  }
  function renderGrid() {
    const list = D.products.filter(
      (p) =>
        (state.game === "all" || p.game === state.game) &&
        (!state.query || (p.name + " " + L(gameById(p.game).name) + " " + p.tags.join(" ")).toLowerCase().includes(state.query))
    );
    $("#grid").innerHTML = list.map(cardHTML).join("");
    $("#empty").hidden = list.length > 0;
    bindSpot($$("#grid .spot"));
  }
  $("#grid").addEventListener("click", (e) => {
    const o = e.target.closest("[data-open]");
    if (o) openProduct(o.dataset.open);
  });
  $("#grid").addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && e.target.matches(".card__cover")) {
      e.preventDefault();
      openProduct(e.target.dataset.open);
    }
  });

  /* spotlight border following cursor */
  function bindSpot(els) {
    els.forEach((el) => {
      if (el._spot) return;
      el._spot = true;
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty("--mx", `${e.clientX - r.left}px`);
        el.style.setProperty("--my", `${e.clientY - r.top}px`);
      });
    });
  }
  bindSpot($$(".spot"));

  /* ---------------- status ---------------- */
  const seeded = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  function uptimeBars(p, n = 30) {
    const rnd = seeded(p.id.length * 997 + p.price);
    let html = "";
    let ok = 0;
    for (let i = 0; i < n; i++) {
      const r = rnd();
      let cls = "";
      if (i === n - 1 && p.status === "updating") cls = "w";
      else if (r > 0.94) cls = "w";
      if (!cls) ok++;
      html += `<i class="${cls}"></i>`;
    }
    const pct = (99.2 + (ok / n) * 0.78).toFixed(2);
    return { html, pct };
  }
  function renderStatus() {
    const head = `<div class="srow srow--head"><span>${t("status.h.product")}</span><span>${t("status.h.status")}</span><span>${t("status.h.version")}</span><span>${t("status.h.updated")}</span><span>${t("status.h.uptime")}</span></div>`;
    const rows = D.products
      .map((p) => {
        const g = gameById(p.game);
        const u = uptimeBars(p);
        return `<div class="srow">
          <div class="srow__prod"><span class="srow__thumb cover-${p.game}"></span><div><b>${p.name}</b><small>${L(g.name)}</small></div></div>
          <div>${statusBadge(p.status)}</div>
          <div class="srow__muted">v${p.version}</div>
          <div class="srow__muted">${ago(p.updated)}</div>
          <div class="uptime-wrap"><div class="uptime">${u.html}</div><b>${u.pct}%</b></div>
        </div>`;
      })
      .join("");
    $("#statusTable").innerHTML = head + rows;
  }
  const clock = $("#statusClock");
  const tick = () => (clock.textContent = new Date().toLocaleTimeString("ru-RU", { hour12: false }));
  tick();
  setInterval(tick, 1000);

  // mini uptime in bento
  (() => {
    const box = $("#uptimeMini");
    const rnd = seeded(42);
    let html = "";
    for (let i = 0; i < 36; i++) {
      const h = 45 + rnd() * 55;
      html += `<i class="${i === 22 ? "w" : ""}" style="height:${i === 22 ? 35 : h}%;animation-delay:${i * 25}ms"></i>`;
    }
    box.innerHTML = html;
  })();

  /* ---------------- reviews ---------------- */
  function renderReviews() {
    $("#reviewsGrid").innerHTML = D.reviews
      .map(
        (r, i) => `<article class="review spot reveal is-in" style="transition-delay:${i * 60}ms">
        <div class="review__head">
          <span class="avatar" style="background:${r.color}">${r.nick.replace(/[^a-zA-Z]/g, "").charAt(0).toUpperCase()}</span>
          <div class="review__who"><b>${r.nick}</b><small>${r.date}</small></div>
          ${stars(5)}
        </div>
        <span class="review__prod"><svg><use href="#${gameById(r.game).icon}"/></svg>${t("reviews.bought")} <b>${r.product}</b></span>
        <p class="review__text">${L(r.text)}</p>
        <span class="review__verified"><svg><use href="#i-check"/></svg>${t("reviews.verified")} · 5/5</span>
      </article>`
      )
      .join("");
    bindSpot($$("#reviewsGrid .spot"));
  }

  /* ---------------- FAQ ---------------- */
  function renderFaq() {
    const openIdx = $$(".faq__item").findIndex((el) => el.classList.contains("is-open"));
    $("#faqList").innerHTML = D.faq
      .map(
        (f, i) => `<div class="faq__item ${i === (openIdx === -1 ? 0 : openIdx) ? "is-open" : ""}">
        <button class="faq__q" aria-expanded="${i === (openIdx === -1 ? 0 : openIdx)}"><span>${L(f.q)}</span><span class="faq__icon"></span></button>
        <div class="faq__a"><div><p>${L(f.a)}</p></div></div>
      </div>`
      )
      .join("");
  }
  $("#faqList").addEventListener("click", (e) => {
    const q = e.target.closest(".faq__q");
    if (!q) return;
    const item = q.parentElement;
    const willOpen = !item.classList.contains("is-open");
    $$(".faq__item").forEach((el) => {
      el.classList.remove("is-open");
      el.querySelector(".faq__q").setAttribute("aria-expanded", "false");
    });
    if (willOpen) {
      item.classList.add("is-open");
      q.setAttribute("aria-expanded", "true");
    }
  });

  /* ---------------- modals ---------------- */
  let lastFocus = null;
  function openModal(m) {
    lastFocus = document.activeElement;
    m.classList.add("is-open");
    m.setAttribute("aria-hidden", "false");
    document.body.classList.add("is-locked");
    setTimeout(() => m.querySelector(".modal__close").focus({ preventScroll: true }), 50);
  }
  function closeModal(m) {
    m.classList.remove("is-open");
    m.setAttribute("aria-hidden", "true");
    if (!$(".modal.is-open")) document.body.classList.remove("is-locked");
    if (m.id === "productModal") state.modalProduct = null;
    lastFocus && lastFocus.focus && lastFocus.focus({ preventScroll: true });
  }
  $$(".modal").forEach((m) => m.addEventListener("click", (e) => e.target.closest("[data-close]") && closeModal(m)));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") $$(".modal.is-open").forEach(closeModal);
  });

  function renderModal(id) {
    const p = D.products.find((x) => x.id === id);
    const g = gameById(p.game);
    const plan = D.plans.find((x) => x.id === state.plan);
    const total = Math.round((p.price * plan.mult) / 10) * 10 - 1;
    $("#pmContent").innerHTML = `
      <div class="pm__media cover-${p.game}">
        <div class="pm__media-inner">
          <div class="card__badges" style="position:static;margin-bottom:14px">${statusBadge(p.status)}${extraBadge(p.badge)}</div>
          <div class="pm__art">${p.art}</div>
          <div class="pm__gallery"><span class="cover-${p.game}"></span><span class="cover-${p.game}" style="background-position:30% 40%"></span><span class="cover-${p.game}" style="background-position:90% 70%"></span></div>
        </div>
      </div>
      <div class="pm__info">
        <div class="pm__top"><span class="card__game"><svg><use href="#${g.icon}"/></svg>${L(g.name)}</span><span class="pm__updated">· ${t("pm.updated")} ${ago(p.updated)}</span></div>
        <h3 class="pm__title" id="pmTitle">${p.name}</h3>
        <div class="card__rating">${stars(5)}<b>${p.rating.toFixed(1)}</b><span>· ${fmt(p.reviews)} ${t("card.reviews")}</span></div>
        <p class="pm__desc">${L(p.desc)}</p>
        <div><div class="pm__label">${t("pm.features")}</div>
          <ul class="pm__features">${L(p.features).map((f) => `<li><svg><use href="#i-check"/></svg>${f}</li>`).join("")}</ul></div>
        <div><div class="pm__label">${t("pm.plan")}</div>
          <div class="plans">${D.plans
            .map((pl) => `<button class="plan ${pl.id === state.plan ? "is-active" : ""}" data-plan="${pl.id}"><span>${L(pl.label)}</span><b>${rub(Math.round((p.price * pl.mult) / 10) * 10 - 1)}</b></button>`)
            .join("")}</div></div>
        <div><div class="pm__label">${t("pm.sys")}</div>
          <div class="pm__sys"><span class="tag">Windows 10 / 11</span><span class="tag">Intel · AMD</span><span class="tag">v${p.version}</span>${p.tags.map((x) => `<span class="tag">${x}</span>`).join("")}</div></div>
        <div class="pm__buy">
          <div class="price"><small>${t("pm.total")}</small><b>${rub(total)}</b></div>
          <button class="btn btn--primary btn--lg btn--glow" data-buy="${p.id}"><svg><use href="#i-cart"/></svg>${t("pm.buy")}</button>
        </div>
      </div>`;
  }
  function openProduct(id) {
    state.modalProduct = id;
    state.plan = "d1";
    renderModal(id);
    openModal($("#productModal"));
  }
  $("#pmContent").addEventListener("click", (e) => {
    const pl = e.target.closest("[data-plan]");
    if (pl) {
      state.plan = pl.dataset.plan;
      renderModal(state.modalProduct);
      return;
    }
    const buy = e.target.closest("[data-buy]");
    if (buy) {
      const p = D.products.find((x) => x.id === buy.dataset.buy);
      toast(`${p.name} ${t("toast.cart")}`);
    }
  });

  // auth
  const authModal = $("#authModal");
  const authBox = $(".auth");
  const tabs = $("#authTabs");
  function setAuth(mode) {
    authBox.dataset.mode = mode;
    tabs.dataset.active = mode;
    $$(".tabs__btn", tabs).forEach((b) => b.classList.toggle("is-active", b.dataset.tab === mode));
    syncAuthLabel();
  }
  function syncAuthLabel() {
    const s = $("#authSubmit");
    const mode = authBox.dataset.mode || "login";
    s.dataset.i18n = mode === "register" ? "btn.register" : "btn.login";
    s.textContent = t(s.dataset.i18n);
  }
  $$("[data-auth]").forEach((b) =>
    b.addEventListener("click", () => {
      nav.classList.remove("is-open");
      burger.classList.remove("is-open");
      setAuth(b.dataset.auth);
      openModal(authModal);
    })
  );
  tabs.addEventListener("click", (e) => {
    const b = e.target.closest(".tabs__btn");
    if (b) setAuth(b.dataset.tab);
  });
  $("#authForm").addEventListener("submit", (e) => {
    e.preventDefault();
    closeModal(authModal);
    toast(t("toast.auth"));
  });

  // toast
  let toastTimer;
  function toast(msg) {
    const el = $("#toast");
    el.innerHTML = `<svg><use href="#i-check"/></svg><span>${msg}</span>`;
    el.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("is-show"), 3200);
  }

  /* ---------------- reveal + counters ---------------- */
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add("is-in");
          io.unobserve(en.target);
        }
      }),
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
  );
  $$(".reveal").forEach((el, i) => {
    if (!el.closest(".hero")) el.style.transitionDelay = `${(i % 4) * 70}ms`;
    io.observe(el);
  });
  // hero reveals sequentially
  $$(".hero .reveal").forEach((el, i) => (el.style.transitionDelay = `${600 + i * 120}ms`));

  const countIO = new IntersectionObserver((entries) =>
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      countIO.unobserve(en.target);
      const el = en.target;
      const end = parseFloat(el.dataset.count);
      const dec = parseInt(el.dataset.decimals || "0", 10);
      const dur = 1600;
      const t0 = performance.now();
      const step = (now) => {
        const k = Math.min(1, (now - t0) / dur);
        const v = end * (1 - Math.pow(1 - k, 3));
        el.textContent = dec ? v.toFixed(dec) : fmt(v);
        if (k < 1) requestAnimationFrame(step);
      };
      if (!reduced) requestAnimationFrame(step);
    })
  );
  $$("[data-count]").forEach((el) => countIO.observe(el));

  /* ---------------- butterfly parallax ---------------- */
  const fly = $("#fly");
  const flyBody = $(".fly__body");
  if (fly && !reduced && window.matchMedia("(pointer:fine)").matches) {
    window.addEventListener("pointermove", (e) => {
      const x = e.clientX / window.innerWidth - 0.5;
      const y = e.clientY / window.innerHeight - 0.5;
      flyBody.style.setProperty("--ry", `${x * 7}deg`);
      flyBody.style.setProperty("--rx", `${-y * 5}deg`);
    });
  }
  // gently fold wings on scroll
  if (fly && !reduced) {
    window.addEventListener(
      "scroll",
      () => {
        const k = Math.min(1, window.scrollY / 700);
        fly.style.opacity = String(1 - k * 0.6);
        fly.style.translate = `0 ${k * 60}px`;
      },
      { passive: true }
    );
  }

  /* ---------------- particles ---------------- */
  const cv = $("#particles");
  if (cv && !reduced) {
    const ctx = cv.getContext("2d");
    let W, H, dpr, parts;
    const sprite = document.createElement("canvas");
    sprite.width = sprite.height = 32;
    const sg = sprite.getContext("2d");
    const grd = sg.createRadialGradient(16, 16, 0, 16, 16, 16);
    grd.addColorStop(0, "rgba(255,255,255,1)");
    grd.addColorStop(0.25, "rgba(200,230,255,.8)");
    grd.addColorStop(1, "rgba(160,140,255,0)");
    sg.fillStyle = grd;
    sg.fillRect(0, 0, 32, 32);
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = cv.clientWidth;
      H = cv.clientHeight;
      cv.width = W * dpr;
      cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(110, (W * H) / 14000));
      parts = Array.from({ length: n }, () => spawn(true));
    }
    function spawn(init) {
      const cx = W / 2;
      return {
        x: init ? Math.random() * W : cx + (Math.random() - 0.5) * W * 0.6,
        y: init ? Math.random() * H : H * (0.45 + Math.random() * 0.4),
        r: 2 + Math.random() * 6,
        vy: -(0.08 + Math.random() * 0.35),
        vx: (Math.random() - 0.5) * 0.15,
        a: 0,
        life: 0,
        max: 400 + Math.random() * 600,
        tw: Math.random() * Math.PI * 2
      };
    }
    let visible = true;
    new IntersectionObserver((e) => (visible = e[0].isIntersecting)).observe(cv);
    function frame() {
      if (visible) {
        ctx.clearRect(0, 0, W, H);
        ctx.globalCompositeOperation = "lighter";
        parts.forEach((p, i) => {
          p.life++;
          p.x += p.vx;
          p.y += p.vy;
          p.tw += 0.03;
          const fade = Math.min(1, p.life / 80) * Math.min(1, (p.max - p.life) / 80);
          const a = Math.max(0, fade) * (0.35 + 0.35 * Math.sin(p.tw));
          ctx.globalAlpha = a;
          ctx.drawImage(sprite, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
          if (p.life > p.max || p.y < -10) parts[i] = spawn(false);
        });
        ctx.globalAlpha = 1;
      }
      requestAnimationFrame(frame);
    }
    resize();
    window.addEventListener("resize", resize);
    requestAnimationFrame(frame);
  }

  /* ---------------- init ---------------- */
  applyLang();
})();
