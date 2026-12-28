/**
 * Civic Plus - Shared UI Utilities, Navigation, Notifications & Home Data
 */
(function () {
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

  function setupMobileNav() {
    const toggle = document.getElementById("navToggle");
    const links = document.getElementById("navLinks");
    if (!toggle || !links) return;
    toggle.addEventListener("click", () => {
      const open = links.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
    });
  }

  async function loadHomePageData() {
    const statTotal = document.getElementById("statTotal");
    const statPending = document.getElementById("statPending");
    const statProgress = document.getElementById("statProgress");
    const statResolved = document.getElementById("statResolved");
    const statsNotice = document.getElementById("statsNotice");
    const recentContainer = document.getElementById("recentReportsGrid");

    if (!statTotal && !recentContainer) return;

    try {
      const statsRes = await CivicApi.get("/reports/statistics");
      const stats = statsRes.data || {};
      if (statTotal) statTotal.textContent = stats.totalReports ?? 0;
      if (statPending) statPending.textContent = stats.pendingReports ?? 0;
      if (statProgress) statProgress.textContent = stats.inProgressReports ?? 0;
      if (statResolved) statResolved.textContent = stats.resolvedReports ?? 0;
      if (statsNotice) statsNotice.innerHTML = "";
    } catch (err) {
      if (statTotal) statTotal.textContent = "—";
      if (statPending) statPending.textContent = "—";
      if (statProgress) statProgress.textContent = "—";
      if (statResolved) statResolved.textContent = "—";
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
        recentContainer.innerHTML = items.map(item => `
          <article class="card card-hover recent-report-card">
            <div class="recent-report-top">
              ${typeBadgeHtml(item.reportType)}
              ${statusBadgeHtml(item.status)}
            </div>
            <h3>${escapeHtml(item.categoryLabel || item.category)}</h3>
            <p class="report-id-mono">${escapeHtml(item.reportId)}</p>
            <div class="recent-report-meta">
              <span>${escapeHtml(formatShortDate(item.createdAt))}</span>
              <a href="track-report.html?id=${encodeURIComponent(item.reportId)}" style="color: var(--primary); font-weight: 600;">Track Status &rarr;</a>
            </div>
          </article>
        `).join("");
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
      mapEl.innerHTML = `<div style="display:flex;align-items:center;justify-content:center;height:100%;padding:1rem;text-align:center;color:#64748b;font-size:0.9rem;">Interactive map requires internet access to load OpenStreetMap tiles. You can still enter the full address manually below.</div>`;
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
    initLeafletPicker
  };
})();
