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

  function setupMobileNav() {
    const toggle = document.getElementById("navToggle");
    const links = document.getElementById("navLinks");
    const navbar = document.querySelector(".navbar");

    if (navbar) {
      const onScroll = () => navbar.classList.toggle("is-scrolled", window.scrollY > 12);
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
    }

    if (!toggle || !links) return;
    toggle.addEventListener("click", () => {
      const open = links.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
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

    try {
      const statsRes = await CivicApi.get("/reports/statistics");
      const stats = statsRes.data || {};
      statEls.forEach(el => el.classList.remove("skeleton", "skeleton-stat"));
      animateCountUp(statTotal, stats.totalReports ?? 0);
      animateCountUp(statPending, stats.pendingReports ?? 0);
      animateCountUp(statProgress, stats.inProgressReports ?? 0);
      animateCountUp(statResolved, stats.resolvedReports ?? 0);
      if (statsNotice) statsNotice.innerHTML = "";
    } catch (err) {
      statEls.forEach(el => {
        el.classList.remove("skeleton", "skeleton-stat");
        el.textContent = "—";
      });
      renderAlert(statsNotice, err.message, "warning");
    }

    if (recentContainer) {
      try {
        const recentRes = await CivicApi.get("/reports/recent?limit=6");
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
              <a href="track-report.html?id=${encodeURIComponent(item.reportId)}">Track Status &rarr;</a>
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

    const map = L.map(mapElementId).setView([defaultLat, defaultLng], 12);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19
    }).addTo(map);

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
            map.setView([latitude, longitude], 16);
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

  document.addEventListener("DOMContentLoaded", () => {
    setupMobileNav();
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
