/**
 * Civic Pluse — Admin Authentication, Lakeglass Dashboard, Report Management & Messages
 */
(function () {
  const esc = (v) => CivicUI.escapeHtml(v);

  const ANIMAL_CATEGORIES = [
    ["INJURED_ANIMAL", "Injured Animal"],
    ["STRAY_ANIMAL", "Stray Animal"],
    ["ABANDONED_ANIMAL", "Abandoned Animal"],
    ["ANIMAL_ABUSE", "Animal Abuse / Cruelty"],
    ["OTHER_ANIMAL", "Other Animal Issues"]
  ];

  const LOCATION_CATEGORIES = [
    ["POTHOLES", "Potholes / Damaged Roads"],
    ["GARBAGE_DUMPING", "Garbage Dumping"],
    ["BROKEN_STREETLIGHTS", "Broken Streetlights"],
    ["WATER_LEAKAGE", "Water Leakage"],
    ["DRAINAGE_PROBLEMS", "Drainage Problems"],
    ["DAMAGED_PUBLIC_PROPERTY", "Damaged Public Property"],
    ["OTHER_ISSUES", "Other Issues"]
  ];

  const chartInstances = {};

  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function normalizeBrandText(str) {
    return String(str || "").replace(/\bCivic\s+Plus\b/gi, "Civic Pluse");
  }

  function loginUrl() {
    return "/admin-login";
  }

  function dashboardUrl() {
    return "/admin/dashboard";
  }

  function syncMessageCount(count) {
    const label = (count === null || count === undefined || Number.isNaN(Number(count))) ? "—" : String(count);
    document.querySelectorAll("[data-msg-count]").forEach(el => {
      el.textContent = label;
    });
    if (typeof count === "number" && !Number.isNaN(count)) {
      CivicApi.cacheSet("msg_count", count);
    }
  }

  function applyAdminIdentity(admin) {
    const userNameEl = document.getElementById("adminUserName");
    if (userNameEl && admin) {
      const display = normalizeBrandText(admin.name || admin.email || "Civic Pluse Admin");
      userNameEl.textContent = display;
    }
  }

  function hydrateChromeFromCache() {
    const cachedAdmin = CivicApi.cacheGet("admin_me", 600000);
    if (cachedAdmin) applyAdminIdentity(cachedAdmin);
    const cachedCount = CivicApi.cacheGet("msg_count", 300000);
    if (typeof cachedCount === "number") {
      document.querySelectorAll("[data-msg-count]").forEach(el => {
        el.textContent = String(cachedCount);
      });
    }
  }

  function fetchAdminMe() {
    return CivicApi.get("/admin/me", true, { retries: 1, timeoutMs: 25000 })
      .then(res => {
        if (res && res.data) {
          applyAdminIdentity(res.data);
          CivicApi.cacheSet("admin_me", res.data);
          return res.data;
        }
        return null;
      });
  }

  async function fetchSidebarMessageCount() {
    try {
      const res = await CivicApi.get("/admin/contact-messages/unread-count", true, { retries: 0, timeoutMs: 20000 });
      if (res && res.data && typeof res.data.unreadCount === "number") {
        syncMessageCount(res.data.unreadCount);
      }
    } catch {
      // Silent best-effort badge sync
    }
  }

  function isAuthFailure(settledResult) {
    return settledResult
      && settledResult.status === "rejected"
      && settledResult.reason
      && settledResult.reason.status === 401;
  }

  function animateAdminEntrance() {
    const targets = document.querySelectorAll("[data-admin-anim]");
    if (!targets.length) return;
    if (prefersReducedMotion() || typeof window.gsap === "undefined") {
      targets.forEach(el => { el.style.opacity = ""; el.style.transform = ""; });
      return;
    }
    gsap.fromTo(
      targets,
      { y: 16, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.56,
        stagger: 0.06,
        ease: "power3.out",
        clearProps: "transform,opacity"
      }
    );
  }

  function animateDynamicRows(container, selector) {
    if (!container || prefersReducedMotion() || typeof window.gsap === "undefined") return;
    const nodes = container.querySelectorAll(selector);
    if (!nodes.length) return;
    gsap.fromTo(
      nodes,
      { y: 10, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.36,
        stagger: 0.035,
        ease: "power2.out",
        clearProps: "transform,opacity"
      }
    );
  }

  function animateCountUp(el, rawTarget) {
    if (!el) return;
    const target = Number(rawTarget ?? 0);
    el.classList.remove("skeleton", "skeleton-stat");
    if (Number.isNaN(target) || prefersReducedMotion() || target === 0) {
      el.textContent = Number.isNaN(target) ? String(rawTarget ?? 0) : String(target);
      return;
    }
    const duration = 560;
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = String(Math.round(target * eased));
      if (progress < 1) {
        requestAnimationFrame(tick);
      } else {
        el.textContent = String(target);
      }
    };
    requestAnimationFrame(tick);
  }

  function formatRelativeDate(value) {
    if (!value) return "";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return CivicUI.formatDate(value);
    const diffSec = Math.floor((Date.now() - d.getTime()) / 1000);
    if (diffSec < 60) return "Just now";
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    const diffDay = Math.floor(diffHr / 24);
    if (diffDay < 7) return `${diffDay}d ago`;
    return CivicUI.formatShortDate(value);
  }

  function initialsFor(name) {
    const parts = String(name || "?").trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return "?";
    return parts.slice(0, 2).map(p => p[0].toUpperCase()).join("");
  }

  function emptyStateHtml(title, subtitle) {
    return `
      <div class="admin-empty-state">
        <span class="admin-empty-icon" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 10h18"/></svg>
        </span>
        <h3>${esc(title)}</h3>
        <p>${esc(subtitle)}</p>
      </div>
    `;
  }

  async function requireAdminAuth() {
    try {
      const res = await CivicApi.get("/admin/me", true);
      const admin = res.data;
      const userNameEl = document.getElementById("adminUserName");
      if (userNameEl && admin) {
        const display = normalizeBrandText(admin.name || admin.email || "Civic Pluse Admin");
        userNameEl.textContent = display;
      }
      return admin;
    } catch {
      window.location.replace(loginUrl());
      return null;
    }
  }

  function setupSidebarAndLogout() {
    const shell = document.querySelector(".admin-shell");
    const toggle = document.getElementById("sidebarToggle");
    const collapseBtn = document.getElementById("sidebarCollapseBtn");
    const sidebar = document.getElementById("adminSidebar");
    const backdrop = document.getElementById("sidebarBackdrop");
    if (toggle && sidebar && backdrop) {
      const close = () => {
        sidebar.classList.remove("open");
        backdrop.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      };
      toggle.addEventListener("click", () => {
        const open = sidebar.classList.toggle("open");
        backdrop.classList.toggle("open", open);
        toggle.setAttribute("aria-expanded", String(open));
      });
      backdrop.addEventListener("click", close);
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && sidebar.classList.contains("open")) close();
      });
    }
    if (collapseBtn && shell) {
      collapseBtn.addEventListener("click", () => {
        if (window.innerWidth <= 1023 && sidebar && backdrop) {
          sidebar.classList.remove("open");
          backdrop.classList.remove("open");
          if (toggle) toggle.setAttribute("aria-expanded", "false");
          return;
        }
        const collapsed = shell.classList.toggle("sidebar-collapsed");
        collapseBtn.setAttribute("aria-expanded", String(!collapsed));
      });
    }

    const logoutBtn = document.getElementById("logoutBtn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", async () => {
        logoutBtn.disabled = true;
        try {
          await CivicApi.postJson("/admin/logout", {}, true, true);
        } catch {
          // Proceed to home page even if session already expired
        } finally {
          CivicApi.clearAuthToken();
        }
        window.location.replace("/");
      });
    }
  }

  function renderTableSkeletonRows(cols, rows = 5) {
    return Array.from({ length: rows }, () => `
      <tr aria-hidden="true">
        ${Array.from({ length: cols }, (_, i) => `
          <td><span class="skeleton skeleton-line ${i === 0 ? "mid" : i === cols - 1 ? "short" : ""}" style="display:block;margin:0;height:${i === cols - 1 ? "28px" : "14px"};border-radius:${i === cols - 1 ? "999px" : "6px"};"></span></td>
        `).join("")}
      </tr>
    `).join("");
  }

  function renderCardsSkeleton(count = 3) {
    return Array.from({ length: count }, () => `
      <article class="admin-report-card" aria-hidden="true">
        <div class="admin-report-card-top">
          <span class="skeleton skeleton-line short" style="margin:0;width:110px;"></span>
          <span class="skeleton skeleton-pill"></span>
        </div>
        <div class="skeleton skeleton-line mid"></div>
        <div class="skeleton skeleton-line short"></div>
      </article>
    `).join("");
  }

  function renderMessagesSkeleton(count = 3) {
    return Array.from({ length: count }, () => `
      <article class="message-card" aria-hidden="true">
        <div class="message-card-head">
          <div style="flex:1;">
            <div class="skeleton skeleton-line mid" style="height:18px;"></div>
            <div class="skeleton skeleton-line short"></div>
          </div>
          <span class="skeleton skeleton-pill"></span>
        </div>
        <div class="skeleton skeleton-line"></div>
        <div class="skeleton skeleton-line mid"></div>
      </article>
    `).join("");
  }

  function renderDetailSkeleton() {
    return `
      <div class="report-detail-layout" aria-hidden="true">
        <div class="stack-md">
          <div class="card">
            <div class="skeleton skeleton-line short"></div>
            <div class="skeleton skeleton-line mid" style="height:26px;margin-bottom:1.2rem;"></div>
            <div class="detail-grid">
              ${[1, 2, 3, 4, 5, 6].map(() => `<div class="detail-item"><div class="skeleton skeleton-line short"></div><div class="skeleton skeleton-line mid"></div></div>`).join("")}
            </div>
          </div>
          <div class="card">
            <div class="skeleton skeleton-line short" style="margin-bottom:0.85rem;"></div>
            <div class="skeleton skeleton-block"></div>
          </div>
        </div>
        <div class="stack-md">
          <div class="card">
            <div class="skeleton skeleton-line mid" style="margin-bottom:1rem;"></div>
            <div class="skeleton skeleton-line" style="height:44px;border-radius:12px;"></div>
            <div class="skeleton skeleton-line" style="height:96px;border-radius:12px;"></div>
            <div class="skeleton skeleton-line" style="height:44px;border-radius:999px;"></div>
          </div>
          <div class="card">
            <div class="skeleton skeleton-line short"></div>
            <div class="skeleton skeleton-line mid"></div>
            <div class="skeleton skeleton-line"></div>
          </div>
        </div>
      </div>`;
  }

  function createModalController(overlayId, closeBtnId) {
    const overlay = document.getElementById(overlayId);
    const closeBtn = document.getElementById(closeBtnId);
    if (!overlay) return null;

    const close = () => {
      overlay.classList.remove("open");
      overlay.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
    };
    const open = () => {
      overlay.classList.add("open");
      overlay.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
    };

    if (closeBtn) closeBtn.addEventListener("click", close);
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) close();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && overlay.classList.contains("open")) close();
    });

    return { overlay, open, close };
  }

  /* =====================================================================
     1. Admin Login Page (Pre-warms Render backend while user types)
     ===================================================================== */
  async function initLoginPage() {
    const form = document.getElementById("adminLoginForm");
    if (!form) return;

    // Silent non-blocking wake-up ping so Render is warm by the time user clicks Sign In
    CivicApi.prewarmBackend();

    const alertBox = document.getElementById("loginAlert");
    const btn = document.getElementById("loginBtn");

    // Non-blocking background check for existing session (does not stall typing)
    if (CivicApi.getAuthToken()) {
      CivicApi.get("/admin/me", true, { retries: 0, timeoutMs: 8000 })
        .then(() => window.location.replace(dashboardUrl()))
        .catch(() => CivicApi.clearAuthToken());
    } else {
      CivicApi.get("/admin/me", true, { retries: 0, timeoutMs: 6000 })
        .then(() => window.location.replace(dashboardUrl()))
        .catch(() => {});
    }

    // Clear stale security-token error banner as soon as the user retries typing
    ["email", "password"].forEach(id => {
      const inputEl = document.getElementById(id);
      if (inputEl) {
        inputEl.addEventListener("input", () => {
          CivicUI.renderAlert(alertBox, "");
        });
      }
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      CivicValidation.clearErrors(["email", "password"]);
      CivicUI.renderAlert(alertBox, "");

      const email = document.getElementById("email").value;
      const password = document.getElementById("password").value;

      const emailErr = CivicValidation.validateEmail(email, true);
      const passErr = password ? "" : "Password is required.";
      if (emailErr) CivicValidation.setFieldError("email", emailErr);
      if (passErr) CivicValidation.setFieldError("password", passErr);
      if (emailErr || passErr) return;

      btn.disabled = true;
      const origHtml = btn.innerHTML;
      btn.innerHTML = `<span class="spinner"></span> Connecting to server...`;

      try {
        CivicApi.clearAuthToken();
        const res = await CivicApi.postJson(
          "/admin/login",
          { email: email.trim(), password },
          true,
          false,
          {
            retries: 3,
            timeoutMs: 25000,
            onRetry: (nextAttempt, maxAttempts) => {
              btn.innerHTML = `<span class="spinner"></span> Waking up server, retrying (${nextAttempt}/${maxAttempts})...`;
            }
          }
        );
        if (res && res.data && res.data.token) {
          CivicApi.setAuthToken(res.data.token);
        }
        window.location.replace(dashboardUrl());
      } catch (err) {
        CivicUI.renderAlert(alertBox, err.message, "error");
        btn.disabled = false;
        btn.innerHTML = origHtml;
      }
    });
  }

  /* =====================================================================
     2. Dashboard Overview Page (Parallel fetch + SWR session cache)
     ===================================================================== */
  async function initDashboardPage() {
    const root = document.getElementById("dashboardPage");
    if (!root) return;

    hydrateChromeFromCache();
    animateAdminEntrance();

    const alertBox = document.getElementById("dashboardAlert");
    const recentTbody = document.getElementById("recentReportsTbody");
    const recentCards = document.getElementById("recentReportsCards");
    const statIds = ["dashTotal", "dashAnimal", "dashLocation", "dashPending", "dashProgress", "dashResolved"];

    function applyDashboardStats(stats, fromCache) {
      const setStat = (id, val) => {
        const el = document.getElementById(id);
        if (!el) return;
        if (fromCache) {
          el.classList.remove("skeleton", "skeleton-stat");
          el.textContent = String(val ?? 0);
        } else {
          animateCountUp(el, val);
        }
      };
      setStat("dashTotal", stats.totalReports);
      setStat("dashAnimal", stats.animalReports);
      setStat("dashLocation", stats.locationReports);
      setStat("dashPending", stats.pendingReports);
      setStat("dashProgress", stats.inProgressReports);
      setStat("dashResolved", stats.resolvedReports);
      syncMessageCount(stats.unreadContactMessages ?? stats.contactMessages ?? 0);

      renderDashboardCharts(stats, fromCache);
      renderDashboardRecent(stats.recentReports || [], fromCache);
    }

    // 1. Instant render from sessionStorage SWR cache (0ms), otherwise immediate shimmer
    const cachedStats = CivicApi.cacheGet("dashboard_stats", 300000);
    if (cachedStats) {
      applyDashboardStats(cachedStats, true);
    } else {
      statIds.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.add("skeleton", "skeleton-stat");
      });
      if (recentTbody) recentTbody.innerHTML = renderTableSkeletonRows(7, 4);
      if (recentCards) recentCards.innerHTML = renderCardsSkeleton(3);
    }

    // 2. Parallelize auth check + dashboard stats fetch (eliminates sequential waterfall)
    const [meResult, statsResult] = await Promise.allSettled([
      fetchAdminMe(),
      CivicApi.get("/admin/dashboard/stats", true)
    ]);

    if (isAuthFailure(meResult) || isAuthFailure(statsResult)) {
      CivicApi.clearAuthToken();
      window.location.replace(loginUrl());
      return;
    }

    if (statsResult.status === "fulfilled") {
      const freshStats = statsResult.value.data || {};
      const prevJson = cachedStats ? JSON.stringify(cachedStats) : "";
      const nextJson = JSON.stringify(freshStats);
      CivicApi.cacheSet("dashboard_stats", freshStats);
      // Avoid redundant re-animation when background revalidation matches cache
      if (prevJson !== nextJson) {
        applyDashboardStats(freshStats, Boolean(cachedStats));
      }
    } else if (!cachedStats) {
      statIds.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
          el.classList.remove("skeleton", "skeleton-stat");
          el.textContent = "—";
        }
      });
      CivicUI.renderAlert(alertBox, statsResult.reason?.message || "Failed to load dashboard.", "error");
    }
  }

  function destroyChart(key) {
    if (chartInstances[key]) {
      chartInstances[key].destroy();
      delete chartInstances[key];
    }
  }

  function renderDashboardCharts(stats, instant = false) {
    const hasReports = (stats.totalReports || 0) > 0;
    const trendCanvas = document.getElementById("trendChart");
    const statusCanvas = document.getElementById("statusChart");
    const categoryCanvas = document.getElementById("categoryChart");
    const categoryWrap = document.getElementById("categoryChartWrap");
    const animDur = (instant || prefersReducedMotion()) ? 0 : 650;

    if (typeof Chart === "undefined") {
      document.querySelectorAll(".chart-wrap").forEach(el => {
        el.innerHTML = emptyStateHtml("Charts unavailable", "Unable to load Chart.js offline.");
      });
      return;
    }

    Chart.defaults.font.family = '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif';
    Chart.defaults.color = "#52636A";

    if (!hasReports) {
      [trendCanvas, statusCanvas, categoryCanvas].forEach(canvas => {
        if (canvas && canvas.parentElement) {
          canvas.parentElement.innerHTML = emptyStateHtml(
            "No report data yet",
            "Submitted community reports will populate these charts live."
          );
        }
      });
      return;
    }

    const commonTooltip = {
      backgroundColor: "#123C3A",
      titleColor: "#FFFFFF",
      bodyColor: "#EAF5F2",
      padding: 10,
      cornerRadius: 10,
      displayColors: true,
      boxPadding: 5
    };

    const gridColor = "rgba(18, 60, 58, 0.06)";
    const monoFont = { family: '"JetBrains Mono", ui-monospace, monospace', size: 11 };

    if (trendCanvas && Array.isArray(stats.monthlyTrend)) {
      destroyChart("trend");
      chartInstances.trend = new Chart(trendCanvas, {
        type: "bar",
        data: {
          labels: stats.monthlyTrend.map(p => p.label),
          datasets: [
            {
              label: "Animal Issues",
              data: stats.monthlyTrend.map(p => p.animalCount),
              backgroundColor: "#187C68",
              hoverBackgroundColor: "#1F967E",
              borderRadius: 8,
              borderSkipped: false,
              maxBarThickness: 34,
              barPercentage: 0.55,
              categoryPercentage: 0.72
            },
            {
              label: "Location Issues",
              data: stats.monthlyTrend.map(p => p.locationCount),
              backgroundColor: "#123C3A",
              hoverBackgroundColor: "#1D5653",
              borderRadius: 8,
              borderSkipped: false,
              maxBarThickness: 34,
              barPercentage: 0.55,
              categoryPercentage: 0.72
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: { duration: animDur },
          interaction: { mode: "index", intersect: false },
          plugins: {
            legend: {
              position: "bottom",
              labels: {
                color: "#52636A",
                usePointStyle: true,
                pointStyle: "circle",
                boxWidth: 8,
                padding: 16,
                font: { size: 12, weight: 600 }
              }
            },
            tooltip: commonTooltip
          },
          scales: {
            x: {
              grid: { display: false },
              border: { display: false },
              ticks: { color: "#52636A", font: { size: 11, weight: 600 } }
            },
            y: {
              beginAtZero: true,
              suggestedMax: 3,
              grid: { color: gridColor },
              border: { display: false },
              ticks: { color: "#52636A", precision: 0, font: monoFont }
            }
          }
        }
      });
    }

    if (statusCanvas && stats.statusCounts) {
      destroyChart("status");
      const statusValues = [
        stats.statusCounts.PENDING || 0,
        stats.statusCounts.IN_PROGRESS || 0,
        stats.statusCounts.RESOLVED || 0,
        stats.statusCounts.REJECTED || 0
      ];
      const totalCount = statusValues.reduce((a, b) => a + b, 0);

      const centerTotalPlugin = {
        id: "centerTotalPlugin",
        afterDraw(chart) {
          const meta = chart.getDatasetMeta(0);
          if (!meta || !meta.data || !meta.data.length) return;
          const { ctx } = chart;
          const centerX = meta.data[0].x;
          const centerY = meta.data[0].y;
          ctx.save();
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillStyle = "#123C3A";
          ctx.font = '700 28px "JetBrains Mono", ui-monospace, monospace';
          ctx.fillText(String(totalCount), centerX, centerY - 7);
          ctx.fillStyle = "#52636A";
          ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
          ctx.fillText("TOTAL", centerX, centerY + 15);
          ctx.restore();
        }
      };

      chartInstances.status = new Chart(statusCanvas, {
        type: "doughnut",
        data: {
          labels: ["Pending", "In Progress", "Resolved", "Rejected"],
          datasets: [{
            data: statusValues,
            backgroundColor: ["#8DDDD0", "#2D8C85", "#187C68", "#52636A"],
            borderWidth: 2,
            borderColor: "#FFFFFF",
            hoverOffset: 6
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: "72%",
          animation: { duration: animDur },
          plugins: {
            legend: {
              position: "bottom",
              labels: {
                color: "#52636A",
                usePointStyle: true,
                pointStyle: "circle",
                boxWidth: 8,
                padding: 12,
                font: { size: 11, weight: 600 }
              }
            },
            tooltip: commonTooltip
          }
        },
        plugins: [centerTotalPlugin]
      });
    }

    if (categoryCanvas && stats.categoryCounts) {
      destroyChart("category");
      const entries = Object.entries(stats.categoryCounts).sort((a, b) => b[1] - a[1]);
      if (categoryWrap) {
        const balancedHeight = Math.min(280, Math.max(220, entries.length * 44 + 68));
        categoryWrap.style.height = `${balancedHeight}px`;
      }

      chartInstances.category = new Chart(categoryCanvas, {
        type: "bar",
        data: {
          labels: entries.map(([label]) => label),
          datasets: [{
            label: "Reports",
            data: entries.map(([, count]) => count),
            backgroundColor: "#123C3A",
            hoverBackgroundColor: "#1D5653",
            borderRadius: 8,
            borderSkipped: false,
            maxBarThickness: 28,
            barPercentage: 0.62,
            categoryPercentage: 0.72
          }]
        },
        options: {
          indexAxis: "y",
          responsive: true,
          maintainAspectRatio: false,
          animation: { duration: animDur },
          plugins: {
            legend: { display: false },
            tooltip: commonTooltip
          },
          scales: {
            x: {
              beginAtZero: true,
              suggestedMax: Math.max(3, ...entries.map(([, c]) => c)),
              grid: { color: gridColor },
              border: { display: false },
              ticks: { color: "#52636A", precision: 0, font: monoFont }
            },
            y: {
              grid: { display: false },
              border: { display: false },
              ticks: {
                font: { size: 11, weight: 600 },
                color: "#52636A",
                callback(val) {
                  const label = this.getLabelForValue(val) || "";
                  if (window.innerWidth < 520 && label.length > 18) {
                    const parts = label.split(" / ");
                    if (parts.length > 1) return [parts[0] + " /", parts.slice(1).join(" / ")];
                    const words = label.split(" ");
                    const mid = Math.ceil(words.length / 2);
                    return [words.slice(0, mid).join(" "), words.slice(mid).join(" ")];
                  }
                  return label;
                }
              }
            }
          }
        }
      });
    }
  }

  function renderDashboardRecent(items, skipAnim = false) {
    const tbody = document.getElementById("recentReportsTbody");
    const cardsEl = document.getElementById("recentReportsCards");
    if (!tbody && !cardsEl) return;

    if (!items.length) {
      if (tbody) tbody.innerHTML = `<tr><td colspan="7">${emptyStateHtml("No reports submitted yet", "New citizen reports will appear here automatically.")}</td></tr>`;
      if (cardsEl) cardsEl.innerHTML = emptyStateHtml("No reports submitted yet", "New citizen reports will appear here automatically.");
      return;
    }

    if (tbody) {
      tbody.innerHTML = items.map(r => `
        <tr data-row-anim>
          <td class="table-nowrap"><span class="report-id-mono">${esc(r.reportId)}</span></td>
          <td>${esc(r.citizenName)}</td>
          <td>${esc(r.categoryLabel)}</td>
          <td class="table-nowrap">${CivicUI.typeBadgeHtml(r.reportType)}</td>
          <td class="table-nowrap">${esc(CivicUI.formatShortDate(r.createdAt))}</td>
          <td class="table-nowrap">${CivicUI.statusBadgeHtml(r.status)}</td>
          <td><a href="/admin/report-details?id=${encodeURIComponent(r.reportId)}" class="btn btn-outline btn-sm">View</a></td>
        </tr>
      `).join("");
      if (!skipAnim) animateDynamicRows(tbody, "[data-row-anim]");
    }

    if (cardsEl) {
      cardsEl.innerHTML = items.map(r => `
        <article class="admin-report-card" data-row-anim>
          <div class="admin-report-card-top">
            <span class="report-id-mono">${esc(r.reportId)}</span>
            ${CivicUI.statusBadgeHtml(r.status)}
          </div>
          <div class="admin-report-card-meta">
            <div><span>Citizen</span><p>${esc(r.citizenName)}</p></div>
            <div><span>Category</span><p>${esc(r.categoryLabel)}</p></div>
            <div><span>Type</span><p>${CivicUI.typeBadgeHtml(r.reportType)}</p></div>
            <div><span>Submitted</span><p>${esc(CivicUI.formatShortDate(r.createdAt))}</p></div>
          </div>
          <div class="admin-report-card-actions">
            <a href="/admin/report-details?id=${encodeURIComponent(r.reportId)}" class="btn btn-outline btn-sm">View Details</a>
          </div>
        </article>
      `).join("");
      if (!skipAnim) animateDynamicRows(cardsEl, "[data-row-anim]");
    }
  }

  /* =====================================================================
     3. Reports Management Page (Parallel fetch + SWR session cache)
     ===================================================================== */
  async function initReportsPage() {
    const root = document.getElementById("reportsPage");
    if (!root) return;

    hydrateChromeFromCache();
    animateAdminEntrance();

    const params = new URLSearchParams(window.location.search);
    const initialType = (params.get("type") || "ALL").toUpperCase();

    const typeFilter = document.getElementById("filterType");
    const categoryFilter = document.getElementById("filterCategory");
    const statusFilter = document.getElementById("filterStatus");
    const searchInput = document.getElementById("filterSearch");
    const fromDateInput = document.getElementById("filterFromDate");
    const toDateInput = document.getElementById("filterToDate");
    const filterForm = document.getElementById("filtersForm");
    const clearBtn = document.getElementById("clearFiltersBtn");
    const tbody = document.getElementById("reportsTbody");
    const cardsEl = document.getElementById("reportsCards");
    const paginationInfo = document.getElementById("paginationInfo");
    const prevBtn = document.getElementById("prevPageBtn");
    const nextBtn = document.getElementById("nextPageBtn");
    const alertBox = document.getElementById("reportsAlert");
    const heading = document.getElementById("reportsPageTitle");

    const modalCtrl = createModalController("reportModalOverlay", "reportModalClose");
    const modalIdEl = document.getElementById("reportModalId");
    const modalTitleEl = document.getElementById("reportModalTitle");
    const modalBodyEl = document.getElementById("reportModalBody");
    let modalPhotoUrl = null;

    let currentPage = 0;
    const pageSize = 10;

    function highlightNav(type) {
      document.querySelectorAll(".admin-nav a[data-report-nav]").forEach(a => {
        a.classList.toggle("active", a.dataset.reportNav === type);
      });
      if (heading) {
        heading.textContent = type === "ANIMAL"
          ? "Animal Reports"
          : type === "LOCATION"
            ? "Location Reports"
            : "All Reports";
      }
    }

    function populateCategories(type) {
      const selected = categoryFilter.value;
      const list = type === "ANIMAL"
        ? ANIMAL_CATEGORIES
        : type === "LOCATION"
          ? LOCATION_CATEGORIES
          : [...ANIMAL_CATEGORIES, ...LOCATION_CATEGORIES];

      categoryFilter.innerHTML = `<option value="">All Categories</option>` +
        list.map(([val, label]) => `<option value="${val}">${esc(label)}</option>`).join("");

      if (list.some(([val]) => val === selected)) {
        categoryFilter.value = selected;
      }
    }

    async function openQuickModal(reportId) {
      if (!modalCtrl || !modalBodyEl) return;
      modalIdEl.textContent = reportId;
      modalTitleEl.textContent = "Loading Report...";
      modalBodyEl.innerHTML = `<div class="stack-sm" aria-hidden="true"><div class="skeleton skeleton-line mid"></div><div class="skeleton skeleton-block" style="height:180px;"></div><div class="skeleton skeleton-line"></div></div>`;
      modalCtrl.open();

      try {
        const res = await CivicApi.get(`/admin/reports/${encodeURIComponent(reportId)}`, true);
        const r = res.data;
        modalTitleEl.textContent = r.title || "Update Report Status";

        const isFinalized = r.status === "RESOLVED" || r.status === "REJECTED";
        const statusOptions = [
          ["PENDING", "Pending"],
          ["IN_PROGRESS", "In Progress"],
          ["RESOLVED", "Resolved"],
          ["REJECTED", "Rejected"]
        ].filter(([val]) => val !== r.status);

        const coordsHtml = (r.latitude !== null && r.longitude !== null)
          ? `<a href="https://www.openstreetmap.org/?mlat=${encodeURIComponent(r.latitude)}&mlon=${encodeURIComponent(r.longitude)}#map=17/${encodeURIComponent(r.latitude)}/${encodeURIComponent(r.longitude)}" target="_blank" rel="noopener noreferrer" class="message-mailto">${esc(r.latitude)}, ${esc(r.longitude)} &nearr;</a>`
          : "Not pinned";

        modalBodyEl.innerHTML = `
          <div class="stack-md">
            <div style="display:flex;flex-wrap:wrap;gap:0.45rem;align-items:center;">
              ${CivicUI.typeBadgeHtml(r.reportType)}
              ${CivicUI.statusBadgeHtml(r.status)}
              <span class="message-date-pill">${esc(CivicUI.formatDate(r.createdAt))}</span>
            </div>
            <div class="report-photo-box" id="modalPhotoBox" style="min-height:160px;">
              <div class="skeleton skeleton-block" style="height:180px;"></div>
            </div>
            <div class="detail-grid" style="margin-top:0;">
              <div class="detail-item"><small>Citizen</small><p>${esc(r.citizenName)}</p></div>
              <div class="detail-item"><small>Category</small><p>${esc(r.categoryLabel)}</p></div>
              <div class="detail-item full"><small>Location</small><p>${esc(r.address)}</p></div>
              <div class="detail-item full"><small>Coordinates</small><p>${coordsHtml}</p></div>
              <div class="detail-item full"><small>Description</small><p>${esc(r.description)}</p></div>
            </div>
            ${isFinalized
              ? `<div class="alert alert-info" style="margin-bottom:0;"><span>Finalized as <strong>${esc(CivicUI.statusLabel(r.status))}</strong>. Status cannot be changed.</span></div>`
              : `<form id="modalStatusForm" novalidate style="padding-top:0.75rem;border-top:1px solid rgba(18,60,58,0.08);">
                  <div id="modalStatusAlert"></div>
                  <div class="form-group mb-2">
                    <label for="modalNewStatus">New Status</label>
                    <select id="modalNewStatus" class="form-control" required>
                      <option value="">-- Select next status --</option>
                      ${statusOptions.map(([val, label]) => `<option value="${val}">${esc(label)}</option>`).join("")}
                    </select>
                  </div>
                  <div class="form-group mb-3">
                    <label for="modalRemarks">Admin Remarks</label>
                    <textarea id="modalRemarks" class="form-control" maxlength="1000" style="min-height:84px;" placeholder="Add action taken or reason (visible on public tracking)..."></textarea>
                  </div>
                  <div style="display:flex;flex-wrap:wrap;gap:0.55rem;justify-content:flex-end;">
                    <a href="/admin/report-details?id=${encodeURIComponent(r.reportId)}" class="btn btn-outline btn-sm">Open Full Page</a>
                    <button type="submit" class="btn btn-primary btn-sm" id="modalSaveStatusBtn">Save Status Update</button>
                  </div>
                </form>`}
          </div>
        `;

        // Fetch protected image with Bearer token (mobile-safe) and session cookie fallback
        const photoBox = document.getElementById("modalPhotoBox");
        if (photoBox && r.imageUrl) {
          try {
            const origin = CivicApi.BASE_URL.replace(/\/api\/?$/, "");
            const imgRes = await fetch(`${origin}${r.imageUrl}`, {
              method: "GET",
              credentials: "include",
              headers: CivicApi.getAuthHeaders()
            });
            if (!imgRes.ok) throw new Error("Unavailable");
            const blob = await imgRes.blob();
            if (modalPhotoUrl) URL.revokeObjectURL(modalPhotoUrl);
            modalPhotoUrl = URL.createObjectURL(blob);
            photoBox.innerHTML = `<img src="${modalPhotoUrl}" alt="Report photo for ${esc(reportId)}" style="max-height:240px;">`;
          } catch {
            photoBox.innerHTML = `<p class="field-hint" style="padding:1rem;text-align:center;">Image unavailable.</p>`;
          }
        }

        const modalForm = document.getElementById("modalStatusForm");
        if (modalForm) {
          modalForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const statusAlert = document.getElementById("modalStatusAlert");
            const newStatus = document.getElementById("modalNewStatus").value;
            const remarks = document.getElementById("modalRemarks").value;
            const saveBtn = document.getElementById("modalSaveStatusBtn");
            CivicUI.renderAlert(statusAlert, "");
            if (!newStatus) {
              CivicUI.renderAlert(statusAlert, "Please select a new status.", "error");
              return;
            }
            saveBtn.disabled = true;
            const orig = saveBtn.innerHTML;
            saveBtn.innerHTML = `<span class="spinner"></span> Saving...`;
            try {
              await CivicApi.patchJson(`/admin/reports/${encodeURIComponent(reportId)}/status`, {
                status: newStatus,
                remarks: remarks.trim()
              });
              CivicUI.showToast("Report status updated successfully!", "success");
              CivicApi.cacheClearAll();
              modalCtrl.close();
              await loadReports();
            } catch (err) {
              CivicUI.renderAlert(statusAlert, err.message, "error");
              saveBtn.disabled = false;
              saveBtn.innerHTML = orig;
            }
          });
        }
      } catch (err) {
        modalBodyEl.innerHTML = `<div class="alert alert-error">${esc(err.message)}</div>`;
      }
    }

    typeFilter.value = ["ALL", "ANIMAL", "LOCATION"].includes(initialType) ? initialType : "ALL";
    highlightNav(typeFilter.value);
    populateCategories(typeFilter.value);

    typeFilter.addEventListener("change", () => {
      highlightNav(typeFilter.value);
      populateCategories(typeFilter.value);
    });

    function buildReportsQuery() {
      const qs = new URLSearchParams();
      const type = typeFilter.value || "ALL";
      qs.set("page", String(currentPage));
      qs.set("size", String(pageSize));
      if (searchInput.value.trim()) qs.set("search", searchInput.value.trim());
      if (categoryFilter.value) qs.set("category", categoryFilter.value);
      if (statusFilter.value) qs.set("status", statusFilter.value);
      if (fromDateInput.value) qs.set("fromDate", fromDateInput.value);
      if (toDateInput.value) qs.set("toDate", toDateInput.value);
      const endpoint = type === "ANIMAL"
        ? `/admin/reports/animal?${qs}`
        : type === "LOCATION"
          ? `/admin/reports/location?${qs}`
          : `/admin/reports?type=ALL&${qs}`;
      return { endpoint, cacheKey: `reports_${endpoint}` };
    }

    function renderReportsData(pageData, skipAnim = false) {
      const items = pageData.items || [];
      if (!items.length) {
        tbody.innerHTML = `<tr><td colspan="8">${emptyStateHtml("No matching reports", "Try adjusting your search, category, status, or date filters.")}</td></tr>`;
        if (cardsEl) cardsEl.innerHTML = emptyStateHtml("No matching reports", "Try adjusting your search, category, status, or date filters.");
      } else {
        tbody.innerHTML = items.map(r => `
          <tr data-row-anim>
            <td class="table-nowrap"><span class="report-id-mono">${esc(r.reportId)}</span></td>
            <td>${esc(r.citizenName)}</td>
            <td>${esc(r.categoryLabel)}</td>
            <td class="table-nowrap">${CivicUI.typeBadgeHtml(r.reportType)}</td>
            <td class="table-location-cell" title="${esc(r.location)}">${esc(r.location)}</td>
            <td class="table-nowrap">${esc(CivicUI.formatShortDate(r.createdAt))}</td>
            <td class="table-nowrap">${CivicUI.statusBadgeHtml(r.status)}</td>
            <td>
              <div class="table-actions">
                <a href="/admin/report-details?id=${encodeURIComponent(r.reportId)}" class="btn btn-outline btn-sm">View</a>
                <button type="button" class="btn btn-primary btn-sm" data-quick-report="${esc(r.reportId)}" aria-label="Update status for ${esc(r.reportId)}">Update</button>
              </div>
            </td>
          </tr>
        `).join("");
        if (!skipAnim) animateDynamicRows(tbody, "[data-row-anim]");

        if (cardsEl) {
          cardsEl.innerHTML = items.map(r => `
            <article class="admin-report-card" data-row-anim>
              <div class="admin-report-card-top">
                <span class="report-id-mono">${esc(r.reportId)}</span>
                ${CivicUI.statusBadgeHtml(r.status)}
              </div>
              <div class="admin-report-card-meta">
                <div><span>Citizen</span><p>${esc(r.citizenName)}</p></div>
                <div><span>Category</span><p>${esc(r.categoryLabel)}</p></div>
                <div><span>Type</span><p>${CivicUI.typeBadgeHtml(r.reportType)}</p></div>
                <div><span>Submitted</span><p>${esc(CivicUI.formatShortDate(r.createdAt))}</p></div>
                <div class="meta-full"><span>Location</span><p>${esc(r.location)}</p></div>
              </div>
              <div class="admin-report-card-actions">
                <a href="/admin/report-details?id=${encodeURIComponent(r.reportId)}" class="btn btn-outline btn-sm">View</a>
                <button type="button" class="btn btn-primary btn-sm" data-quick-report="${esc(r.reportId)}">Update Status</button>
              </div>
            </article>
          `).join("");
          if (!skipAnim) animateDynamicRows(cardsEl, "[data-row-anim]");
        }

        root.querySelectorAll("[data-quick-report]").forEach(btn => {
          btn.addEventListener("click", () => openQuickModal(btn.dataset.quickReport));
        });
      }

      const totalPages = Math.max(1, pageData.totalPages || 0);
      const shownStart = pageData.totalItems === 0 ? 0 : (pageData.page * pageData.size) + 1;
      const shownEnd = Math.min((pageData.page + 1) * pageData.size, pageData.totalItems);
      paginationInfo.textContent = `Showing ${shownStart}–${shownEnd} of ${pageData.totalItems} report(s) · Page ${pageData.page + 1} of ${totalPages}`;
      prevBtn.disabled = pageData.page <= 0;
      nextBtn.disabled = (pageData.page + 1) >= totalPages;
    }

    async function loadReports(isInitial = false) {
      CivicUI.renderAlert(alertBox, "");
      const { endpoint, cacheKey } = buildReportsQuery();
      const cached = CivicApi.cacheGet(cacheKey, 180000);
      if (cached) {
        renderReportsData(cached, true);
      } else {
        tbody.innerHTML = renderTableSkeletonRows(8, 5);
        if (cardsEl) cardsEl.innerHTML = renderCardsSkeleton(3);
      }

      const tasks = [CivicApi.get(endpoint, true)];
      if (isInitial) {
        tasks.push(fetchAdminMe(), fetchSidebarMessageCount());
      }
      const results = await Promise.allSettled(tasks);
      const listRes = results[0];
      const meRes = isInitial ? results[1] : null;

      if (isAuthFailure(listRes) || (meRes && isAuthFailure(meRes))) {
        CivicApi.clearAuthToken();
        window.location.replace(loginUrl());
        return;
      }

      if (listRes.status === "fulfilled") {
        const freshData = listRes.value.data;
        const prevJson = cached ? JSON.stringify(cached) : "";
        const nextJson = JSON.stringify(freshData);
        CivicApi.cacheSet(cacheKey, freshData);
        if (prevJson !== nextJson) {
          renderReportsData(freshData, Boolean(cached));
        }
      } else if (!cached) {
        CivicUI.renderAlert(alertBox, listRes.reason?.message || "Failed to load reports.", "error");
        tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:2rem;color:var(--danger);">Failed to load reports.</td></tr>`;
        if (cardsEl) cardsEl.innerHTML = `<div class="alert alert-error">Failed to load reports.</div>`;
      }
    }

    const statusPills = document.querySelectorAll(".filter-pill[data-status-pill]");

    function syncStatusPills(val) {
      statusPills.forEach(p => p.classList.toggle("active", p.dataset.statusPill === val));
    }

    statusPills.forEach(pill => {
      pill.addEventListener("click", () => {
        statusFilter.value = pill.dataset.statusPill;
        syncStatusPills(statusFilter.value);
        currentPage = 0;
        loadReports();
      });
    });

    statusFilter.addEventListener("change", () => syncStatusPills(statusFilter.value));

    filterForm.addEventListener("submit", (e) => {
      e.preventDefault();
      currentPage = 0;
      loadReports();
    });

    clearBtn.addEventListener("click", () => {
      searchInput.value = "";
      categoryFilter.value = "";
      statusFilter.value = "";
      fromDateInput.value = "";
      toDateInput.value = "";
      syncStatusPills("");
      currentPage = 0;
      loadReports();
    });

    prevBtn.addEventListener("click", () => {
      if (currentPage > 0) {
        currentPage -= 1;
        loadReports();
      }
    });

    nextBtn.addEventListener("click", () => {
      currentPage += 1;
      loadReports();
    });

    loadReports(true);
  }

  /* =====================================================================
     4. Report Details & Status Management Page (Parallel fetch)
     ===================================================================== */
  async function initReportDetailPage() {
    const root = document.getElementById("reportDetailPage");
    if (!root) return;

    hydrateChromeFromCache();

    const params = new URLSearchParams(window.location.search);
    const reportId = (params.get("id") || "").trim().toUpperCase();
    const alertBox = document.getElementById("detailAlert");
    const content = document.getElementById("detailContent");

    if (!reportId) {
      CivicUI.renderAlert(alertBox, "No report ID specified. Return to All Reports to select a report.", "error");
      return;
    }

    let currentObjectUrl = null;

    async function loadImageWithCredentials(imageUrl) {
      const photoBox = document.getElementById("reportPhotoBox");
      if (!photoBox) return;
      try {
        const origin = CivicApi.BASE_URL.replace(/\/api\/?$/, "");
        const res = await fetch(`${origin}${imageUrl}`, {
          method: "GET",
          credentials: "include",
          headers: CivicApi.getAuthHeaders()
        });
        if (!res.ok) {
          throw new Error("Image unavailable");
        }
        const blob = await res.blob();
        if (currentObjectUrl) URL.revokeObjectURL(currentObjectUrl);
        currentObjectUrl = URL.createObjectURL(blob);
        photoBox.innerHTML = `<img src="${currentObjectUrl}" alt="Submitted evidence photograph for ${esc(reportId)}" title="Click to enlarge">`;
        const imgEl = photoBox.querySelector("img");
        if (imgEl) {
          imgEl.addEventListener("click", () => CivicUI.openImageModal(currentObjectUrl, `Evidence photo — ${reportId}`));
        }
      } catch {
        photoBox.innerHTML = `<p class="field-hint" style="padding:1.5rem;text-align:center;">Uploaded image file is not available on disk (demo record or missing file).</p>`;
      }
    }

    async function loadDetail() {
      CivicUI.renderAlert(alertBox, "");
      content.innerHTML = renderDetailSkeleton();
      try {
        const res = await CivicApi.get(`/admin/reports/${encodeURIComponent(reportId)}`, true);
        const r = res.data;

        const isFinalized = r.status === "RESOLVED" || r.status === "REJECTED";
        const statusOptions = [
          ["PENDING", "Pending"],
          ["IN_PROGRESS", "In Progress"],
          ["RESOLVED", "Resolved"],
          ["REJECTED", "Rejected"]
        ].filter(([val]) => val !== r.status);

        const coordsHtml = (r.latitude !== null && r.longitude !== null)
          ? `<a href="https://www.openstreetmap.org/?mlat=${encodeURIComponent(r.latitude)}&mlon=${encodeURIComponent(r.longitude)}#map=17/${encodeURIComponent(r.latitude)}/${encodeURIComponent(r.longitude)}" target="_blank" rel="noopener noreferrer" style="color:var(--accent-dark);font-weight:600;">${esc(r.latitude)}, ${esc(r.longitude)} (Open Map &nearr;)</a>`
          : "Not pinned";

        const historyHtml = Array.isArray(r.statusHistory) && r.statusHistory.length
          ? `<ul class="history-timeline">
              ${r.statusHistory.map(h => `
                <li class="history-item">
                  <div class="history-item-head">
                    ${CivicUI.statusBadgeHtml(h.newStatus)}
                    <time>${esc(CivicUI.formatDate(h.createdAt))}</time>
                  </div>
                  <p>${esc(h.remarks || "Status updated.")}</p>
                </li>
              `).join("")}
            </ul>`
          : `<p class="field-hint">No status history recorded.</p>`;

        content.innerHTML = `
          <div class="report-detail-layout">
            <div style="display:flex;flex-direction:column;gap:1.25rem;">
              <div class="card" data-admin-anim>
                <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:start;gap:0.75rem;margin-bottom:1rem;">
                  <div>
                    <p class="report-id-mono">${esc(r.reportId)}</p>
                    <h2 style="font-size:1.4rem;margin-top:0.2rem;">${esc(r.title)}</h2>
                  </div>
                  <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
                    ${CivicUI.typeBadgeHtml(r.reportType)}
                    ${CivicUI.statusBadgeHtml(r.status)}
                  </div>
                </div>

                <div class="detail-grid">
                  <div class="detail-item"><small>Citizen Name</small><p>${esc(r.citizenName)}</p></div>
                  <div class="detail-item"><small>Mobile Number</small><p>${esc(r.mobileNumber)}</p></div>
                  <div class="detail-item"><small>Email</small><p>${esc(r.email || "Not provided")}</p></div>
                  <div class="detail-item"><small>Category</small><p>${esc(r.categoryLabel)}</p></div>
                  ${r.animalType ? `<div class="detail-item"><small>Animal Type</small><p>${esc(r.animalType)}</p></div>` : ""}
                  ${r.locality ? `<div class="detail-item"><small>Area / Locality</small><p>${esc(r.locality)}</p></div>` : ""}
                  <div class="detail-item"><small>Submitted At</small><p>${esc(CivicUI.formatDate(r.createdAt))}</p></div>
                  <div class="detail-item"><small>Last Updated</small><p>${esc(CivicUI.formatDate(r.updatedAt))}</p></div>
                  <div class="detail-item full"><small>Full Address</small><p>${esc(r.address)}</p></div>
                  <div class="detail-item full"><small>Coordinates</small><p>${coordsHtml}</p></div>
                  <div class="detail-item full"><small>Description</small><p>${esc(r.description)}</p></div>
                </div>
              </div>

              <div class="card" data-admin-anim>
                <h3 style="font-size:1.05rem;margin-bottom:0.85rem;">Submitted Photograph</h3>
                <div class="report-photo-box" id="reportPhotoBox">
                  <div class="skeleton skeleton-block" style="height:260px;"></div>
                </div>
              </div>
            </div>

            <div style="display:flex;flex-direction:column;gap:1.25rem;">
              <div class="card" data-admin-anim>
                <h3 style="font-size:1.05rem;margin-bottom:0.5rem;">Update Report Status</h3>
                ${isFinalized
                  ? `<div class="alert alert-info" style="margin-bottom:0;"><span>This report is finalized as <strong>${esc(CivicUI.statusLabel(r.status))}</strong> and can no longer be changed.</span></div>`
                  : `<form id="statusUpdateForm" novalidate>
                      <div id="statusAlert"></div>
                      <div class="form-group mb-2">
                        <label for="newStatus">New Status</label>
                        <select id="newStatus" class="form-control" required>
                          <option value="">-- Select next status --</option>
                          ${statusOptions.map(([val, label]) => `<option value="${val}">${esc(label)}</option>`).join("")}
                        </select>
                      </div>
                      <div class="form-group mb-3">
                        <label for="remarks">Admin Remarks</label>
                        <textarea id="remarks" class="form-control" maxlength="1000" placeholder="Add action taken or reason (visible on public tracking timeline)..."></textarea>
                      </div>
                      <button type="submit" class="btn btn-primary" id="updateStatusBtn" style="width:100%;">Save Status Update</button>
                    </form>`}
              </div>

              <div class="card" data-admin-anim>
                <h3 style="font-size:1.05rem;">Status Audit History</h3>
                ${historyHtml}
              </div>
            </div>
          </div>
        `;

        animateAdminEntrance();
        loadImageWithCredentials(r.imageUrl);

        const statusForm = document.getElementById("statusUpdateForm");
        if (statusForm) {
          statusForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const statusAlert = document.getElementById("statusAlert");
            const newStatus = document.getElementById("newStatus").value;
            const remarks = document.getElementById("remarks").value;
            const btn = document.getElementById("updateStatusBtn");

            CivicUI.renderAlert(statusAlert, "");
            if (!newStatus) {
              CivicUI.renderAlert(statusAlert, "Please select a new status.", "error");
              return;
            }

            btn.disabled = true;
            const orig = btn.innerHTML;
            btn.innerHTML = `<span class="spinner"></span> Updating...`;

            try {
              await CivicApi.patchJson(`/admin/reports/${encodeURIComponent(reportId)}/status`, {
                status: newStatus,
                remarks: remarks.trim()
              });
              CivicUI.showToast("Report status updated successfully!", "success");
              CivicApi.cacheClearAll();
              await loadDetail();
            } catch (err) {
              CivicUI.renderAlert(statusAlert, err.message, "error");
              btn.disabled = false;
              btn.innerHTML = orig;
            }
          });
        }
      } catch (err) {
        if (err.status === 401) {
          window.location.replace(loginUrl());
          return;
        }
        CivicUI.renderAlert(alertBox, err.message, "error");
      }
    }

    // Parallelize auth check + report detail + sidebar message badge
    await Promise.allSettled([
      fetchAdminMe().catch(err => {
        if (err && err.status === 401) {
          CivicApi.clearAuthToken();
          window.location.replace(loginUrl());
        }
      }),
      loadDetail(),
      fetchSidebarMessageCount()
    ]);
  }

  /* =====================================================================
     5. Contact Messages Inbox Page (Parallel fetch + SWR session cache)
     ===================================================================== */
  async function initMessagesPage() {
    const root = document.getElementById("messagesPage");
    if (!root) return;

    hydrateChromeFromCache();
    animateAdminEntrance();

    const listEl = document.getElementById("messagesList");
    const alertBox = document.getElementById("messagesAlert");
    const paginationInfo = document.getElementById("msgPaginationInfo");
    const prevBtn = document.getElementById("msgPrevBtn");
    const nextBtn = document.getElementById("msgNextBtn");

    const modalCtrl = createModalController("messageModalOverlay", "messageModalClose");
    const modalDateEl = document.getElementById("messageModalDate");
    const modalTitleEl = document.getElementById("messageModalTitle");
    const modalBodyEl = document.getElementById("messageModalBody");

    let currentPage = 0;
    let currentPageData = null;

    function statusChipHtml(isRead) {
      return isRead
        ? `<span class="msg-badge-read" aria-label="Read">&check; Read</span>`
        : `<span class="msg-badge-unread" aria-label="Unread">Unread</span>`;
    }

    function openMessageModal(m) {
      if (!modalCtrl || !modalBodyEl) return;
      modalDateEl.textContent = CivicUI.formatDate(m.createdAt);
      modalTitleEl.textContent = m.subject || "Contact Message";
      modalBodyEl.innerHTML = `
        <div class="stack-md">
          <div class="message-sender-row" style="justify-content:space-between;align-items:center;flex-wrap:wrap;">
            <div style="display:flex;align-items:flex-start;gap:0.75rem;min-width:0;">
              <span class="message-avatar" aria-hidden="true">${esc(initialsFor(m.name))}</span>
              <div class="message-sender-meta">
                <h3>${esc(m.name)}</h3>
                <div class="message-sender-sub">
                  <a class="message-mailto" href="mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent("Re: " + (m.subject || "Civic Pluse inquiry"))}">${esc(m.email)}</a>
                </div>
              </div>
            </div>
            <span id="modalReadBadgeSlot">${statusChipHtml(Boolean(m.isRead))}</span>
          </div>
          <div style="padding:1rem 1.15rem;border-radius:14px;background:rgba(244,247,245,0.8);border:1px solid rgba(18,60,58,0.08);">
            <p class="message-body-text">${esc(m.message)}</p>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:0.55rem;flex-wrap:wrap;align-items:center;">
            ${!m.isRead ? `<button type="button" class="btn-mark-read" id="modalMarkReadBtn">&check; Mark as Read</button>` : ""}
            <a class="btn btn-primary btn-sm" href="mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent("Re: " + (m.subject || "Civic Pluse inquiry"))}">Reply via Email</a>
          </div>
        </div>
      `;
      const modalReadBtn = document.getElementById("modalMarkReadBtn");
      if (modalReadBtn) {
        modalReadBtn.addEventListener("click", () => handleMarkAsRead(m, true));
      }
      modalCtrl.open();
    }

    async function handleMarkAsRead(message, fromModal = false) {
      if (!message || message.isRead) return;
      const cacheKey = `messages_p${currentPage}`;
      const prevUnread = CivicApi.cacheGet("msg_count", 600000);
      const nextUnread = typeof prevUnread === "number" ? Math.max(0, prevUnread - 1) : null;

      // Optimistic update
      message.isRead = true;
      if (currentPageData) {
        CivicApi.cacheSet(cacheKey, currentPageData);
        renderMessagesData(currentPageData, true);
      }
      if (nextUnread !== null) {
        syncMessageCount(nextUnread);
      }
      if (fromModal) {
        const slot = document.getElementById("modalReadBadgeSlot");
        if (slot) slot.innerHTML = statusChipHtml(true);
        const modalReadBtn = document.getElementById("modalMarkReadBtn");
        if (modalReadBtn) modalReadBtn.remove();
      }

      try {
        const res = await CivicApi.patchJson(`/admin/contact-messages/${encodeURIComponent(message.id)}/read`, {});
        if (res && res.data) {
          message.isRead = Boolean(res.data.isRead);
        }
        // Invalidate dashboard cache so Overview picks up the updated unread count
        try { window.sessionStorage.removeItem("cp_admin_cache_dashboard_stats"); } catch {}
        CivicUI.showToast("Message marked as read.", "success");
      } catch (err) {
        // Revert optimistic UI state on failure
        message.isRead = false;
        if (currentPageData) {
          CivicApi.cacheSet(cacheKey, currentPageData);
          renderMessagesData(currentPageData, true);
        }
        if (typeof prevUnread === "number") {
          syncMessageCount(prevUnread);
        }
        if (fromModal) {
          openMessageModal(message);
        }
        CivicUI.showToast(err?.message || "Could not mark message as read. Please try again.", "error");
      }
    }

    function renderMessagesData(pageData, skipAnim = false) {
      currentPageData = pageData;
      const items = pageData.items || [];

      if (!items.length) {
        listEl.innerHTML = `<div class="table-card">${emptyStateHtml("No contact messages yet", "Messages submitted via the public Contact page will appear here.")}</div>`;
      } else {
        listEl.innerHTML = items.map((m, idx) => {
          const isLong = String(m.message || "").length > 220;
          const isRead = Boolean(m.isRead);
          return `
            <article class="message-card ${isRead ? "is-read" : "is-unread"}" data-row-anim data-msg-id="${esc(m.id)}">
              <div class="message-card-head">
                <div class="message-sender-row">
                  <span class="message-avatar" aria-hidden="true">${esc(initialsFor(m.name))}</span>
                  <div class="message-sender-meta">
                    <h3>${esc(m.subject)}</h3>
                    <div class="message-sender-sub">
                      <strong>${esc(m.name)}</strong>
                      <span class="message-sep">&middot;</span>
                      <a class="message-mailto" href="mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent("Re: " + (m.subject || "Civic Pluse inquiry"))}">${esc(m.email)}</a>
                    </div>
                  </div>
                </div>
                <div class="message-head-right">
                  ${statusChipHtml(isRead)}
                  <span class="message-date-pill" title="${esc(CivicUI.formatDate(m.createdAt))}">${esc(formatRelativeDate(m.createdAt))}</span>
                </div>
              </div>
              <p class="message-body-text ${isLong ? "message-body-clamped" : ""}">${esc(m.message)}</p>
              <div class="message-card-footer">
                <span class="field-hint">${esc(CivicUI.formatDate(m.createdAt))}</span>
                <div class="message-card-actions">
                  ${!isRead ? `<button type="button" class="btn-mark-read" data-mark-read="${idx}">&check; Mark as Read</button>` : ""}
                  ${isLong ? `<button type="button" class="btn btn-outline btn-sm" data-read-msg="${idx}">Read full message</button>` : ""}
                  <a class="btn btn-ghost btn-sm" href="mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent("Re: " + (m.subject || "Civic Pluse inquiry"))}">Reply &rarr;</a>
                </div>
              </div>
            </article>
          `;
        }).join("");

        if (!skipAnim) animateDynamicRows(listEl, "[data-row-anim]");
        listEl.querySelectorAll("[data-read-msg]").forEach(btn => {
          btn.addEventListener("click", () => {
            const item = items[Number(btn.dataset.readMsg)];
            if (item) openMessageModal(item);
          });
        });
        listEl.querySelectorAll("[data-mark-read]").forEach(btn => {
          btn.addEventListener("click", () => {
            const item = items[Number(btn.dataset.markRead)];
            if (item) handleMarkAsRead(item, false);
          });
        });
      }

      const totalPages = Math.max(1, pageData.totalPages || 0);
      paginationInfo.textContent = `${pageData.totalItems} message(s) · Page ${pageData.page + 1} of ${totalPages}`;
      prevBtn.disabled = pageData.page <= 0;
      nextBtn.disabled = (pageData.page + 1) >= totalPages;
    }

    async function loadMessages(isInitial = false) {
      CivicUI.renderAlert(alertBox, "");
      const cacheKey = `messages_p${currentPage}`;
      const cached = CivicApi.cacheGet(cacheKey, 180000);
      if (cached) {
        renderMessagesData(cached, true);
      } else {
        listEl.innerHTML = renderMessagesSkeleton(3);
      }

      const tasks = [CivicApi.get(`/admin/contact-messages?page=${currentPage}&size=10`, true)];
      if (isInitial) {
        tasks.push(fetchAdminMe(), fetchSidebarMessageCount());
      }
      const results = await Promise.allSettled(tasks);
      const msgRes = results[0];
      const meRes = isInitial ? results[1] : null;

      if (isAuthFailure(msgRes) || (meRes && isAuthFailure(meRes))) {
        CivicApi.clearAuthToken();
        window.location.replace(loginUrl());
        return;
      }

      if (msgRes.status === "fulfilled") {
        const freshData = msgRes.value.data;
        const prevJson = cached ? JSON.stringify(cached) : "";
        const nextJson = JSON.stringify(freshData);
        CivicApi.cacheSet(cacheKey, freshData);
        if (prevJson !== nextJson) {
          renderMessagesData(freshData, Boolean(cached));
        }
      } else if (!cached) {
        CivicUI.renderAlert(alertBox, msgRes.reason?.message || "Failed to load messages.", "error");
      }
    }

    prevBtn.addEventListener("click", () => {
      if (currentPage > 0) {
        currentPage -= 1;
        loadMessages();
      }
    });
    nextBtn.addEventListener("click", () => {
      currentPage += 1;
      loadMessages();
    });

    loadMessages(true);
  }

  document.addEventListener("DOMContentLoaded", () => {
    setupSidebarAndLogout();
    initLoginPage();
    initDashboardPage();
    initReportsPage();
    initReportDetailPage();
    initMessagesPage();
  });
})();
