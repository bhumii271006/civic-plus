/**
 * Civic Plus — Shared UI Utilities, Navigation, Scroll Reveal & Home Data
 */
(function () {
  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function escapeHtml(value) {
    if (value === null || value === undefined) return "";
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatDate(isoString) {
    if (!isoString) return "—";
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return String(isoString);
    return date.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  function formatShortDate(isoString) {
    if (!isoString) return "—";
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return String(isoString);
    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  }

  function statusLabel(status) {
    switch ((status || "").toUpperCase()) {
      case "PENDING": return "Pending";
      case "IN_PROGRESS": return "In Progress";
      case "RESOLVED": return "Resolved";
      case "REJECTED": return "Rejected";
      default: return status || "Unknown";
    }
  }

  function statusBadgeHtml(status) {
    const key = (status || "").toLowerCase();
    return `<span class="badge badge-${escapeHtml(key)}">${escapeHtml(statusLabel(status))}</span>`;
  }

  function typeBadgeHtml(type) {
    const isAnimal = (type || "").toUpperCase() === "ANIMAL";
    const label = isAnimal ? "Animal Issue" : "Location Issue";
    const cls = isAnimal ? "badge-animal" : "badge-location";
    return `<span class="badge ${cls}">${escapeHtml(label)}</span>`;
  }

  function showToast(message, type = "info") {
    let container = document.querySelector(".toast-container");
    if (!container) {
      container = document.createElement("div");
      container.className = "toast-container";
      container.setAttribute("role", "status");
      container.setAttribute("aria-live", "polite");
      document.body.appendChild(container);
    }
    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 4200);
  }

  function renderAlert(container, message, type = "info") {
    if (!container) return;
    if (!message) {
      container.innerHTML = "";
      return;
    }
    container.innerHTML = `<div class="alert alert-${escapeHtml(type)}" role="alert"><span>${escapeHtml(message)}</span></div>`;
  }

  function openImageModal(src, altText = "Preview image") {
    if (!src) return;
    const overlay = document.createElement("div");
    overlay.className = "modal-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", altText);
    overlay.innerHTML = `
      <div class="modal-content">
        <button type="button" class="modal-close" aria-label="Close image preview">&times;</button>
        <img src="${escapeHtml(src)}" alt="${escapeHtml(altText)}">
      </div>`;
    const close = () => {
      document.removeEventListener("keydown", onKey);
      overlay.remove();
    };
    const onKey = (e) => {
      if (e.key === "Escape") close();
    };
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay || e.target.classList.contains("modal-close")) close();
    });
    document.addEventListener("keydown", onKey);
    document.body.appendChild(overlay);
  }

  function animateCountUp(el, targetValue, duration = 650) {
    if (!el) return;
    const end = Math.max(0, Number(targetValue) || 0);
    if (prefersReducedMotion() || end === 0) {
      el.textContent = String(end);
      return;
    }
    const startTime = performance.now();
    function tick(now) {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = String(Math.round(end * eased));
      if (progress < 1) {
        requestAnimationFrame(tick);
      } else {
        el.textContent = String(end);
      }
    }
    requestAnimationFrame(tick);
  }

  const PANEL_LEFT_ICON = `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="3"/><path d="M9 3v18"/></svg>`;

  function buildDrawerHtml() {
    const current = window.location.pathname.replace(/\.html$/i, "").replace(/\/index$/i, "/").replace(/\/+$/, "") || "/";
    const links = [
      {
        href: "/",
        label: "Home",
        icon: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>`
      },
      {
        href: "/animal-issues",
        label: "Report Animal Issue",
        icon: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="4" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="20" cy="16" r="2"/><path d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.045Q6.52 17.48 4.46 16.84A3.5 3.5 0 0 1 5.5 10Z"/></svg>`
      },
      {
        href: "/location-issues",
        label: "Report Location Issue",
        icon: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>`
      },
      {
        href: "/track-report",
        label: "Track Report",
        icon: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`
      },
      {
        href: "/about",
        label: "About",
        icon: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`
      },
      {
        href: "/contact",
        label: "Contact",
        icon: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>`
      }
    ];

    const isHomePage = document.body.classList.contains("home-page");
    const closeIcon = isHomePage
      ? `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`
      : PANEL_LEFT_ICON;
    const reportHref = current === "/" ? "#report-categories" : "/#report-categories";
    const footerHtml = isHomePage
      ? `
        <div class="cp-drawer-footer">
          <a href="/admin-login" class="btn btn-outline">Admin Login</a>
          <a href="${reportHref}" class="btn btn-secondary" data-drawer-close-link>Report an Issue &rarr;</a>
        </div>`
      : "";

    return `
      <div class="cp-drawer-backdrop" id="cpDrawerBackdrop" aria-hidden="true"></div>
      <aside class="cp-drawer" id="cpDrawer" role="dialog" aria-modal="true" aria-label="Site navigation" aria-hidden="true">
        <div class="cp-drawer-header">
          <a href="/" class="brand">
            <img src="assets/images/logo-mark.svg" alt="Civic Plus logo">
            <span>Civic Plus<small>Community Portal</small></span>
          </a>
          <button type="button" class="cp-drawer-close" id="cpDrawerClose" aria-label="Collapse navigation sidebar">
            ${closeIcon}
          </button>
        </div>
        <div class="cp-drawer-section-label">Navigation</div>
        <ul class="cp-drawer-nav">
          ${links.map(l => `
            <li>
              <a href="${l.href}" class="cp-drawer-link${current === l.href ? " active" : ""}">
                <span class="cp-drawer-icon">${l.icon}</span>
                <span>${l.label}</span>
              </a>
            </li>`).join("")}
        </ul>
        ${footerHtml}
      </aside>`;
  }

  function setupMobileNav() {
    const navbar = document.querySelector(".navbar");

    // Skip public sidebar toggle inside /admin/ portal or standalone auth pages without navbar
    if (!navbar || document.querySelector(".admin-shell") || document.body.classList.contains("auth-page")) return;

    // Ensure standalone fixed top-left PanelLeft toggle exists outside the floating pill navbar
    let toggle = document.getElementById("drawerToggle");
    if (!toggle) {
      toggle = document.createElement("button");
      toggle.type = "button";
      toggle.id = "drawerToggle";
      toggle.className = "cp-sidebar-fab";
      toggle.setAttribute("aria-label", "Open navigation sidebar");
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-controls", "cpDrawer");
      toggle.innerHTML = PANEL_LEFT_ICON;
      document.body.appendChild(toggle);
    }

    if (navbar) {
      const onScroll = () => {
        const scrolled = window.scrollY > 18;
        navbar.classList.toggle("is-scrolled", scrolled);
        toggle.classList.toggle("is-scrolled", scrolled);
      };
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
    }

    if (!document.getElementById("cpDrawer")) {
      document.body.insertAdjacentHTML("beforeend", buildDrawerHtml());
    }

    const drawer = document.getElementById("cpDrawer");
    const backdrop = document.getElementById("cpDrawerBackdrop");
    const closeBtn = document.getElementById("cpDrawerClose");
    const drawerLinks = drawer.querySelectorAll(".cp-drawer-link");

    function openDrawer() {
      drawer.classList.add("open");
      backdrop.classList.add("open");
      drawer.setAttribute("aria-hidden", "false");
      toggle.setAttribute("aria-expanded", "true");
      document.body.classList.add("drawer-open");

      if (typeof window.gsap !== "undefined" && !prefersReducedMotion()) {
        window.gsap.fromTo(
          drawerLinks,
          { x: -14, opacity: 0 },
          { x: 0, opacity: 1, duration: 0.38, stagger: 0.04, delay: 0.06, ease: "power3.out", clearProps: "transform" }
        );
      }
      if (closeBtn) closeBtn.focus();
    }

    function closeDrawer() {
      drawer.classList.remove("open");
      backdrop.classList.remove("open");
      drawer.setAttribute("aria-hidden", "true");
      toggle.setAttribute("aria-expanded", "false");
      document.body.classList.remove("drawer-open");
      toggle.focus();
    }

    toggle.addEventListener("click", () => {
      if (drawer.classList.contains("open")) closeDrawer();
      else openDrawer();
    });
    if (closeBtn) closeBtn.addEventListener("click", closeDrawer);
    drawer.querySelectorAll("[data-drawer-close-link]").forEach(link => {
      link.addEventListener("click", () => closeDrawer());
    });
    backdrop.addEventListener("click", closeDrawer);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && drawer.classList.contains("open")) closeDrawer();
    });
  }

  function setupScrollReveal(scope = document) {
    const elements = scope.querySelectorAll("[data-reveal]");
    if (!elements.length) return;

    if (prefersReducedMotion() || !("IntersectionObserver" in window)) {
      elements.forEach(el => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -24px 0px" });

    elements.forEach(el => observer.observe(el));
  }

  function renderRecentSkeletons(container) {
    container.innerHTML = [1, 2, 3].map(() => `
      <div class="card recent-report-card" aria-hidden="true">
        <div class="recent-report-top">
          <span class="skeleton" style="width:96px;height:22px;border-radius:999px;"></span>
          <span class="skeleton" style="width:74px;height:22px;border-radius:999px;"></span>
        </div>
        <div class="skeleton skeleton-line mid" style="height:18px;margin-top:0.35rem;"></div>
        <div class="skeleton skeleton-line short"></div>
        <div class="recent-report-meta" style="border-top-color:var(--border);">
          <span class="skeleton" style="width:78px;height:12px;"></span>
          <span class="skeleton" style="width:86px;height:12px;"></span>
        </div>
      </div>`).join("");
  }

  async function loadHomePageData() {
    const statTotal = document.getElementById("statTotal");
    const statPending = document.getElementById("statPending");
    const statProgress = document.getElementById("statProgress");
    const statResolved = document.getElementById("statResolved");
    const statsNotice = document.getElementById("statsNotice");
    const recentContainer = document.getElementById("recentReportsGrid");

    if (!statTotal && !recentContainer) return;

    const statEls = [statTotal, statPending, statProgress, statResolved].filter(Boolean);
    statEls.forEach(el => el.classList.add("skeleton", "skeleton-stat"));

    if (recentContainer) {
      renderRecentSkeletons(recentContainer);
    }

    const onWakeRetry = (nextAttempt, maxAttempts) => {
      renderAlert(
        statsNotice,
        `Waking up the Civic Plus server (attempt ${nextAttempt}/${maxAttempts}) — free tier can take ~50s on idle start...`,
        "info"
      );
    };

    let statsUnreachableError = null;

    try {
      const statsRes = await CivicApi.get("/reports/statistics", false, {
        retries: 2,
        timeoutMs: 45000,
        onRetry: onWakeRetry
      });
      const stats = statsRes.data || {};
      statEls.forEach(el => el.classList.remove("skeleton", "skeleton-stat"));
      animateCountUp(statTotal, stats.totalReports ?? 0);
      animateCountUp(statPending, stats.pendingReports ?? 0);
      animateCountUp(statProgress, stats.inProgressReports ?? 0);
      animateCountUp(statResolved, stats.resolvedReports ?? 0);
      if (statsNotice) statsNotice.innerHTML = "";
    } catch (err) {
      if (err && err.status === 0) statsUnreachableError = err;
      statEls.forEach(el => {
        el.classList.remove("skeleton", "skeleton-stat");
        el.textContent = "—";
      });
      if (statsNotice) {
        statsNotice.innerHTML = `
          <div class="alert alert-warning" role="alert" style="justify-content:space-between;align-items:center;flex-wrap:wrap;">
            <span>${escapeHtml(err.message)}</span>
            <button type="button" class="btn btn-outline btn-sm" id="retryStatsBtn">Retry Now</button>
          </div>`;
        const retryBtn = document.getElementById("retryStatsBtn");
        if (retryBtn) retryBtn.addEventListener("click", () => loadHomePageData());
      }
    }

    if (recentContainer) {
      if (statsUnreachableError) {
        recentContainer.innerHTML = `
          <div class="empty-state">
            <h3>Recent reports unavailable</h3>
            <p>${escapeHtml(statsUnreachableError.message)}</p>
          </div>`;
        return;
      }
      try {
        const recentRes = await CivicApi.get("/reports/recent?limit=6", false, {
          retries: 1,
          timeoutMs: 45000
        });
        const items = Array.isArray(recentRes.data) ? recentRes.data : [];
        if (items.length === 0) {
          recentContainer.innerHTML = `
            <div class="empty-state">
              <h3>No reports submitted yet</h3>
              <p>Be the first to report an animal welfare or public infrastructure issue in your community.</p>
            </div>`;
          return;
        }
        recentContainer.innerHTML = items.map((item, idx) => `
          <article class="card cp-glass-card recent-report-card" data-reveal style="--reveal-delay:${idx * 65}ms;">
            <div class="recent-report-top">
              ${typeBadgeHtml(item.reportType)}
              ${statusBadgeHtml(item.status)}
            </div>
            <h3>${escapeHtml(item.categoryLabel || item.category)}</h3>
            <p class="report-id-mono">${escapeHtml(item.reportId)}</p>
            <div class="recent-report-meta">
              <span>${escapeHtml(formatShortDate(item.createdAt))}</span>
              <a href="/track-report?id=${encodeURIComponent(item.reportId)}">Track Status &rarr;</a>
            </div>
          </article>
        `).join("");
        if (window.CivicMotion && typeof window.CivicMotion.animateDynamicItems === "function") {
          window.CivicMotion.animateDynamicItems(recentContainer);
        } else {
          setupScrollReveal(recentContainer);
        }
      } catch (err) {
        recentContainer.innerHTML = `
          <div class="empty-state">
            <h3>Recent reports unavailable</h3>
            <p>${escapeHtml(err.message)}</p>
          </div>`;
      }
    }
  }

  function initLeafletPicker({ mapElementId, latInputId, lngInputId, locateBtnId, defaultLat = 28.6139, defaultLng = 77.2090 }) {
    const mapEl = document.getElementById(mapElementId);
    const latInput = document.getElementById(latInputId);
    const lngInput = document.getElementById(lngInputId);
    const locateBtn = document.getElementById(locateBtnId);

    if (!mapEl) return null;
    if (typeof L === "undefined") {
      mapEl.innerHTML = `<div style="display:flex;align-items:center;justify-content:center;height:100%;padding:1rem;text-align:center;color:#52636A;font-size:0.9rem;">Interactive map requires internet access to load OpenStreetMap tiles. You can still enter the full address manually below.</div>`;
      return null;
    }

    const map = L.map(mapElementId, {
      center: [defaultLat, defaultLng],
      zoom: 12,
      minZoom: 5,
      maxZoom: 19,
      scrollWheelZoom: false,
      wheelPxPerZoomLevel: 120,
      wheelDebounceTime: 100,
      zoomSnap: 0.5,
      zoomDelta: 0.5,
      tap: true,
      bounceAtZoomLimits: false
    });

    // Enable smooth throttled wheel zoom only after user intentionally clicks/focuses the map
    map.on("focus click", () => {
      if (!map.scrollWheelZoom.enabled()) map.scrollWheelZoom.enable();
    });
    map.on("blur mouseout", () => {
      if (map.scrollWheelZoom.enabled()) map.scrollWheelZoom.disable();
    });

    mapEl.classList.add("is-map-loading");
    const clearLoading = () => mapEl.classList.remove("is-map-loading");

    const tiles = L.tileLayer("https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png", {
      attribution: "&copy; OpenStreetMap contributors &copy; CARTO",
      subdomains: "abcd",
      maxZoom: 20,
      keepBuffer: 4,
      updateWhenZooming: false,
      updateWhenIdle: true,
      crossOrigin: true
    }).addTo(map);

    tiles.once("tileload", clearLoading);
    tiles.once("load", clearLoading);
    setTimeout(clearLoading, 4000);

    // Ensure tiles are never clipped after GSAP/CSS reveal transitions
    setTimeout(() => map.invalidateSize(), 350);
    window.addEventListener("load", () => map.invalidateSize(), { once: true });

    let marker = null;

    function placeMarker(lat, lng) {
      const fixedLat = Number(lat).toFixed(6);
      const fixedLng = Number(lng).toFixed(6);
      if (latInput) latInput.value = fixedLat;
      if (lngInput) lngInput.value = fixedLng;

      if (!marker) {
        marker = L.marker([lat, lng], { draggable: true }).addTo(map);
        marker.on("dragend", () => {
          const pos = marker.getLatLng();
          if (latInput) latInput.value = pos.lat.toFixed(6);
          if (lngInput) lngInput.value = pos.lng.toFixed(6);
        });
      } else {
        marker.setLatLng([lat, lng]);
      }
    }

    map.on("click", (e) => {
      placeMarker(e.latlng.lat, e.latlng.lng);
      showToast("Map location pinned.", "success");
    });

    if (locateBtn) {
      locateBtn.addEventListener("click", () => {
        if (!navigator.geolocation) {
          showToast("Geolocation is not supported by your browser.", "error");
          return;
        }
        locateBtn.disabled = true;
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const { latitude, longitude } = pos.coords;
            if (prefersReducedMotion()) {
              map.setView([latitude, longitude], 16);
            } else {
              map.flyTo([latitude, longitude], 16, { duration: 0.8 });
            }
            placeMarker(latitude, longitude);
            showToast("Current location pinned on map.", "success");
            locateBtn.disabled = false;
          },
          () => {
            showToast("Unable to retrieve your location. Click directly on the map or enter address manually.", "error");
            locateBtn.disabled = false;
          },
          { timeout: 10000 }
        );
      });
    }

    return { map, placeMarker };
  }

  function markActiveNavLink() {
    const current = window.location.pathname.replace(/\.html$/i, "").replace(/\/index$/i, "/").replace(/\/+$/, "") || "/";
    document.querySelectorAll(".nav-login-link").forEach(link => {
      const href = (link.getAttribute("href") || "").toLowerCase();
      const normHref = href.replace(/\.html$/i, "").replace(/\/+$/, "") || "/";
      const isMatch = normHref === current;
      link.classList.toggle("active", isMatch);
      if (isMatch) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
  }

  function setupPasswordToggles() {
    const eyeOpen = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>`;
    const eyeOff = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/></svg>`;

    document.querySelectorAll("[data-password-toggle]").forEach(btn => {
      const targetId = btn.getAttribute("data-password-toggle");
      const input = targetId ? document.getElementById(targetId) : null;
      if (!input) return;
      btn.innerHTML = eyeOpen;
      btn.addEventListener("click", () => {
        const show = input.type === "password";
        input.type = show ? "text" : "password";
        btn.setAttribute("aria-pressed", String(show));
        btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
        btn.innerHTML = show ? eyeOff : eyeOpen;
        input.focus({ preventScroll: true });
      });
    });
  }

  function setupAuthFlip() {
    const flipCard = document.getElementById("authFlipCard");
    if (!flipCard) return;

    const frontFace = flipCard.querySelector(".auth-face-front");
    const backFace = flipCard.querySelector(".auth-face-back");
    const mqDesktop = window.matchMedia("(min-width: 1024px)");
    const FOCUSABLE = "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]";

    function setFaceInteractive(face, interactive) {
      if (!face) return;
      if (interactive) {
        face.removeAttribute("aria-hidden");
        face.querySelectorAll(FOCUSABLE).forEach(el => {
          if (el.dataset.prevTabindex !== undefined) {
            if (el.dataset.prevTabindex === "") el.removeAttribute("tabindex");
            else el.setAttribute("tabindex", el.dataset.prevTabindex);
            delete el.dataset.prevTabindex;
          } else if (el.getAttribute("tabindex") === "-1") {
            el.removeAttribute("tabindex");
          }
        });
      } else {
        face.setAttribute("aria-hidden", "true");
        face.querySelectorAll(FOCUSABLE).forEach(el => {
          if (el.dataset.prevTabindex === undefined) {
            el.dataset.prevTabindex = el.getAttribute("tabindex") ?? "";
          }
          el.setAttribute("tabindex", "-1");
        });
      }
    }

    function syncAria() {
      const isFlipped = !mqDesktop.matches && flipCard.classList.contains("is-flipped");
      if (mqDesktop.matches) {
        setFaceInteractive(frontFace, true);
        setFaceInteractive(backFace, true);
      } else {
        setFaceInteractive(frontFace, !isFlipped);
        setFaceInteractive(backFace, isFlipped);
      }
    }

    document.querySelectorAll("[data-flip-to]").forEach(btn => {
      btn.addEventListener("click", () => {
        if (mqDesktop.matches) return;
        const toBack = btn.getAttribute("data-flip-to") === "back";
        flipCard.classList.toggle("is-flipped", toBack);
        syncAria();
        const focusEl = toBack
          ? backFace && backFace.querySelector(".auth-back-links a, .auth-flip-trigger")
          : frontFace && frontFace.querySelector("input");
        if (focusEl) {
          const delay = prefersReducedMotion() ? 0 : 340;
          setTimeout(() => focusEl.focus({ preventScroll: true }), delay);
        }
      });
    });

    if (typeof mqDesktop.addEventListener === "function") {
      mqDesktop.addEventListener("change", () => {
        if (mqDesktop.matches) flipCard.classList.remove("is-flipped");
        syncAria();
      });
    }
    syncAria();
  }

  document.addEventListener("DOMContentLoaded", () => {
    markActiveNavLink();
    setupMobileNav();
    setupPasswordToggles();
    setupAuthFlip();
    if (!window.CivicMotion) {
      setupScrollReveal();
    }
    const yearEl = document.getElementById("footerYear");
    if (yearEl) yearEl.textContent = new Date().getFullYear();
    loadHomePageData();
  });

  window.CivicUI = {
    escapeHtml,
    formatDate,
    formatShortDate,
    statusLabel,
    statusBadgeHtml,
    typeBadgeHtml,
    showToast,
    renderAlert,
    openImageModal,
    initLeafletPicker
  };
})();
