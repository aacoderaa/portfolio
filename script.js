(() => {
  const root = document.documentElement;
  const header = document.querySelector(".site-header");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Dark mode (idea 12) ---------- */
  const toggle = document.querySelector(".theme-toggle");
  const syncToggle = () =>
    toggle.setAttribute("aria-pressed", String(root.dataset.theme === "dark"));

  toggle.addEventListener("click", () => {
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    try { localStorage.setItem("theme", root.dataset.theme); } catch (e) {}
    syncToggle();
  });
  syncToggle();

  /* ---------- Expanding bars (idea 1) ---------- */
  const bars = [...document.querySelectorAll(".bar")];

  const setOpen = (bar, open) => {
    bar.classList.toggle("open", open);
    bar.querySelector(".bar-head").setAttribute("aria-expanded", String(open));
    bar.querySelector(".panel").inert = !open;
  };

  bars.forEach((bar) => {
    bar.querySelector(".bar-head").addEventListener("click", () => {
      const willOpen = !bar.classList.contains("open");
      bars.forEach((b) => b !== bar && setOpen(b, false));
      setOpen(bar, willOpen);

      if (willOpen) {
        // once the panel has grown, make sure it's comfortably in view
        setTimeout(() => {
          const r = bar.getBoundingClientRect();
          const top = header.getBoundingClientRect().bottom + 16;
          let delta = 0;
          if (r.top < top) delta = r.top - top;
          else if (r.bottom > innerHeight) delta = Math.min(r.bottom - innerHeight + 24, r.top - top);
          if (delta) scrollBy({ top: delta, behavior: reduceMotion ? "auto" : "smooth" });
        }, 620);
      }
    });
  });

  /* ---------- Cursor light on bars (idea 4) ---------- */
  bars.forEach((bar) => {
    bar.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      const r = bar.getBoundingClientRect();
      bar.style.setProperty("--gx", `${e.clientX - r.left}px`);
      bar.style.setProperty("--gy", `${e.clientY - r.top}px`);
      bar.classList.add("is-lit");
    });
    bar.addEventListener("pointerleave", () => bar.classList.remove("is-lit"));
  });

  /* ---------- Scroll progress line + header state (idea 6) ---------- */
  const bg = document.querySelector(".bg");
  let ticking = false;

  const updateScroll = () => {
    ticking = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    // nothing to scroll → show a full line, like the original design
    const p = max <= 4 ? 1 : Math.min(1, Math.max(0, scrollY / max));
    header.style.setProperty("--p", p.toFixed(4));
    header.classList.toggle("is-scrolled", scrollY > 8);
    bg.style.setProperty("--sp", max <= 4 ? 0 : p.toFixed(4));
  };
  const requestScrollUpdate = () => {
    if (!ticking) { ticking = true; requestAnimationFrame(updateScroll); }
  };

  addEventListener("scroll", requestScrollUpdate, { passive: true });
  addEventListener("resize", requestScrollUpdate);
  new ResizeObserver(requestScrollUpdate).observe(document.body);
  updateScroll();

  /* ---------- Copy email (idea 8) ---------- */
  const copyBtn = document.querySelector(".copy-email");
  const status = document.querySelector(".email-row [role='status']");
  let copiedTimer;

  copyBtn.addEventListener("click", async () => {
    const email = copyBtn.dataset.email;
    let ok = false;
    try {
      await navigator.clipboard.writeText(email);
      ok = true;
    } catch (e) {
      // fallback for file:// or older browsers
      const ta = document.createElement("textarea");
      ta.value = email;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { ok = document.execCommand("copy"); } catch (err) {}
      ta.remove();
    }
    if (!ok) { location.href = "mailto:" + email; return; }

    copyBtn.classList.add("is-copied");
    status.textContent = "Email copied to clipboard";
    clearTimeout(copiedTimer);
    copiedTimer = setTimeout(() => {
      copyBtn.classList.remove("is-copied");
      status.textContent = "";
    }, 1800);
  });

  /* ---------- Background drifts with the pointer (idea 10) ---------- */
  if (!reduceMotion) {
    let tx = 0, ty = 0, cx = 0, cy = 0;
    addEventListener("pointermove", (e) => {
      tx = e.clientX / innerWidth - 0.5;
      ty = e.clientY / innerHeight - 0.5;
    }, { passive: true });

    const loop = () => {
      cx += (tx - cx) * 0.04;
      cy += (ty - cy) * 0.04;
      bg.style.setProperty("--mx", cx.toFixed(4));
      bg.style.setProperty("--my", cy.toFixed(4));
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
})();
