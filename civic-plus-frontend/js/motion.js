/**
 * Civic Plus — Global Motion Architecture (GSAP 3 + ScrollTrigger)
 * Provides cohesive page transitions, masked text reveals, scroll-triggered
 * staggers, ambient parallax, magnetic CTAs (desktop pointer only), and
 * graceful reduced-motion / offline fallbacks.
 */
(function () {
  const prefersReduced = () =>
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isFinePointer = () =>
    window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const hasGsap = () => typeof window.gsap !== "undefined";

  let activeCtx = null;
  let veilEl = null;

  function ensurePageVeil() {
    if (veilEl) return veilEl;
    veilEl = document.querySelector(".cp-page-veil");
    if (!veilEl) {
      veilEl = document.createElement("div");
      veilEl.className = "cp-page-veil";
      veilEl.setAttribute("aria-hidden", "true");
      document.body.appendChild(veilEl);
    }
    return veilEl;
  }

  function revealAllFallback() {
    document.querySelectorAll("[data-reveal], [data-hero], [data-stagger] > *, [data-split-words]").forEach(el => {
      el.classList.add("is-visible");
      el.style.opacity = "";
      el.style.transform = "";
      el.style.filter = "";
    });
    const veil = ensurePageVeil();
    veil.classList.remove("is-entering", "is-leaving");
    veil.style.opacity = "0";
    veil.style.pointerEvents = "none";
  }

  /**
   * 1. Smooth Page Entrance & Exit Transitions (handles bfcache cleanly)
   */
  function initPageTransitions() {
    const veil = ensurePageVeil();
    if (prefersReduced()) {
      veil.style.display = "none";
      return;
    }

    // Play smooth entrance on load
    requestAnimationFrame(() => {
      veil.classList.remove("is-leaving");
      veil.classList.add("is-done");
    });

    // Ensure back/forward navigation (bfcache) never leaves veil stuck
    window.addEventListener("pageshow", () => {
      veil.classList.remove("is-leaving");
      veil.classList.add("is-done");
      document.body.classList.remove("cp-is-leaving");
    });

    // Intercept internal HTML link navigations for smooth exit transition
    document.addEventListener("click", (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const anchor = e.target.closest("a[href]");
      if (!anchor) return;
      if (anchor.hasAttribute("download") || anchor.target === "_blank") return;

      const rawHref = anchor.getAttribute("href") || "";
      if (!rawHref || rawHref.startsWith("#") || rawHref.startsWith("mailto:") || rawHref.startsWith("tel:") || rawHref.startsWith("javascript:")) {
        return;
      }

      let destUrl;
      try {
        destUrl = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }
      if (destUrl.origin !== window.location.origin) return;
      if (destUrl.pathname === window.location.pathname && destUrl.search === window.location.search) return;

      e.preventDefault();
      document.body.classList.add("cp-is-leaving");
      veil.classList.remove("is-done");
      veil.classList.add("is-leaving");

      setTimeout(() => {
        window.location.href = destUrl.href;
      }, 210);
    });
  }

  /**
   * 2. Scroll Reading Progress Rail (GPU scaleX transform)
   */
  function initProgressRail() {
    if (document.querySelector(".admin-shell")) return;
    let rail = document.querySelector(".cp-progress-rail");
    if (!rail) {
      rail = document.createElement("div");
      rail.className = "cp-progress-rail";
      rail.setAttribute("aria-hidden", "true");
      document.body.appendChild(rail);
    }
    if (prefersReduced()) return;

    let ticking = false;
    const update = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 0 ? Math.min(Math.max(scrollTop / docHeight, 0), 1) : 0;
      rail.style.transform = `scaleX(${ratio})`;
      ticking = false;
    };
    window.addEventListener("scroll", () => {
      if (!ticking) {
        requestAnimationFrame(update);
        ticking = true;
      }
    }, { passive: true });
    update();
  }

  /**
   * 3. Accessible Word-by-Word Masked Heading Reveal
   */
  function splitWordsAccessible(el) {
    if (!el || el.dataset.splitDone === "true") return [];
    const originalText = el.textContent.trim();
    if (!originalText) return [];
    el.setAttribute("aria-label", originalText);
    el.dataset.splitDone = "true";

    const words = originalText.split(/\s+/);
    el.innerHTML = words
      .map(w => `<span class="cp-word-mask" aria-hidden="true"><span class="cp-word">${escapeSimple(w)}</span></span>`)
      .join(" ");
    return el.querySelectorAll(".cp-word");
  }

  function escapeSimple(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  /**
   * 4. Hero & Page Entrance Timeline (GSAP)
   */
  function initHeroAnimations() {
    const heroScope = document.querySelector("[data-hero-root]") || document.querySelector(".hero-fullbleed") || document.querySelector(".page-header");
    if (!heroScope) return;

    const splitHeading = heroScope.querySelector("[data-split-words]");
    const wordNodes = splitHeading && !prefersReduced() ? splitWordsAccessible(splitHeading) : [];
    const heroItems = heroScope.querySelectorAll("[data-hero]");
    const heroVisual = heroScope.querySelector("[data-hero-visual]");
    const heroFloats = heroScope.querySelectorAll("[data-hero-float]");
    const heroBg = heroScope.querySelector(".hero-bg-media");

    if (prefersReduced() || !hasGsap()) {
      revealAllFallback();
      return;
    }

    const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

    if (heroBg) {
      tl.fromTo(
        heroBg,
        { scale: 1.07 },
        { scale: 1, duration: 1.35, ease: "power2.out" },
        0
      );
    }

    if (wordNodes.length) {
      tl.fromTo(
        wordNodes,
        { yPercent: 112, opacity: 0 },
        { yPercent: 0, opacity: 1, duration: 0.72, stagger: 0.048, clearProps: "transform" },
        0.05
      );
    }

    if (heroItems.length) {
      tl.fromTo(
        heroItems,
        { y: 18, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.62, stagger: 0.085, clearProps: "transform" },
        wordNodes.length ? 0.16 : 0.04
      );
    }

    if (heroVisual) {
      tl.fromTo(
        heroVisual,
        { scale: 1.045, opacity: 0.01 },
        { scale: 1, opacity: 1, duration: 0.92, ease: "power2.out", clearProps: "transform" },
        0.08
      );
    }

    if (heroFloats.length) {
      tl.fromTo(
        heroFloats,
        { y: 14, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.58, stagger: 0.1, clearProps: "transform" },
        0.38
      );
    }
  }

  /**
   * 5. Scroll-Triggered Reveals, Stagger Containers & Subtle Parallax
   */
  function initScrollAnimations() {
    if (prefersReduced() || !hasGsap() || typeof window.ScrollTrigger === "undefined") {
      // Fallback IntersectionObserver ensures graceful reveal even offline
      initObserverFallback();
      return;
    }

    gsap.registerPlugin(ScrollTrigger);

    // Individual [data-reveal] elements
    gsap.utils.toArray("[data-reveal]").forEach(el => {
      if (el.dataset.motionBound === "true") return;
      el.dataset.motionBound = "true";
      const delay = parseFloat(el.style.getPropertyValue("--reveal-delay") || "0") / 1000 || 0;
      gsap.fromTo(
        el,
        { y: 20, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.62,
          delay: Math.min(delay, 0.36),
          ease: "power3.out",
          clearProps: "transform",
          onComplete: () => el.classList.add("is-visible"),
          scrollTrigger: {
            trigger: el,
            start: "top 89%",
            once: true
          }
        }
      );
    });

    // [data-stagger] grids / lists
    gsap.utils.toArray("[data-stagger]").forEach(container => {
      const children = Array.from(container.children).filter(c => !c.dataset.motionBound);
      if (!children.length) return;
      children.forEach(c => { c.dataset.motionBound = "true"; });
      gsap.fromTo(
        children,
        { y: 20, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.58,
          stagger: 0.075,
          ease: "power3.out",
          clearProps: "transform",
          onComplete: () => children.forEach(c => c.classList.add("is-visible")),
          scrollTrigger: {
            trigger: container,
            start: "top 88%",
            once: true
          }
        }
      );
    });

    // Subtle desktop-only parallax on [data-parallax]
    if (window.innerWidth >= 920) {
      gsap.utils.toArray("[data-parallax]").forEach(el => {
        const speed = parseFloat(el.dataset.parallax || "28");
        gsap.to(el, {
          y: speed,
          ease: "none",
          scrollTrigger: {
            trigger: el.closest("section") || el,
            start: "top bottom",
            end: "bottom top",
            scrub: 0.7
          }
        });
      });
    }
  }

  function initObserverFallback(scope = document) {
    const items = scope.querySelectorAll("[data-reveal]");
    if (!items.length) return;
    if (prefersReduced() || !("IntersectionObserver" in window)) {
      items.forEach(el => el.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: "0px 0px -20px 0px" });
    items.forEach(el => observer.observe(el));
  }

  /**
   * 6. Tactile Magnetic CTAs (Strictly Desktop Fine-Pointer Only)
   */
  function initMagneticButtons() {
    if (prefersReduced() || !isFinePointer() || !hasGsap()) return;

    document.querySelectorAll("[data-magnetic]").forEach(btn => {
      if (btn.dataset.magneticBound === "true") return;
      btn.dataset.magneticBound = "true";

      const xTo = gsap.quickTo(btn, "x", { duration: 0.35, ease: "power3.out" });
      const yTo = gsap.quickTo(btn, "y", { duration: 0.35, ease: "power3.out" });

      btn.addEventListener("pointermove", (e) => {
        const rect = btn.getBoundingClientRect();
        const relX = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
        const relY = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
        xTo(relX * 5.5);
        yTo(relY * 4);
      });

      btn.addEventListener("pointerleave", () => {
        xTo(0);
        yTo(0);
      });
    });
  }

  /**
   * 7. Public helper for dynamically rendered API content (e.g. Recent Reports)
   */
  function animateDynamicItems(container) {
    if (!container) return;
    const targets = container.querySelectorAll("[data-reveal]");
    if (!targets.length) return;
    if (prefersReduced() || !hasGsap()) {
      targets.forEach(el => el.classList.add("is-visible"));
      return;
    }
    gsap.fromTo(
      targets,
      { y: 18, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.56,
        stagger: 0.065,
        ease: "power3.out",
        clearProps: "transform",
        onComplete: () => targets.forEach(el => el.classList.add("is-visible"))
      }
    );
  }

  function init() {
    initPageTransitions();
    initProgressRail();

    if (prefersReduced() || !hasGsap()) {
      revealAllFallback();
      initObserverFallback();
      return;
    }

    activeCtx = gsap.context(() => {
      initHeroAnimations();
      initScrollAnimations();
      initMagneticButtons();
    });

    window.addEventListener("pagehide", () => {
      if (activeCtx) {
        activeCtx.revert();
        activeCtx = null;
      }
      if (typeof window.ScrollTrigger !== "undefined") {
        window.ScrollTrigger.getAll().forEach(st => st.kill());
      }
    }, { once: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  window.CivicMotion = {
    animateDynamicItems,
    refresh: () => {
      if (typeof window.ScrollTrigger !== "undefined") {
        window.ScrollTrigger.refresh();
      }
    }
  };
})();
