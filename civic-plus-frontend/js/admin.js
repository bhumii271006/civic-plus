/**
 * Civic Plus - Admin Authentication, Dashboard, Report Management & Messages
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

  function isInsideAdminDir() {
    return window.location.pathname.includes("/admin/");
  }

  function loginUrl() {
    return isInsideAdminDir() ? "../admin-login.html" : "admin-login.html";
  }

  function dashboardUrl() {
    return isInsideAdminDir() ? "dashboard.html" : "admin/dashboard.html";
  }

  async function requireAdminAuth() {
    try {
      const res = await CivicApi.get("/admin/me", true);
      const admin = res.data;
      const userNameEl = document.getElementById("adminUserName");
      if (userNameEl && admin) {
        userNameEl.textContent = admin.name || admin.email;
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
        if (window.innerWidth <= 920 && sidebar && backdrop) {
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
          // Proceed to login screen even if session already expired
        }
        window.location.replace(loginUrl());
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

  /* =====================================================================
     1. Admin Login Page
     ===================================================================== */
  async function initLoginPage() {
    const form = document.getElementById("adminLoginForm");
    if (!form) return;

    const alertBox = document.getElementById("loginAlert");
    const btn = document.getElementById("loginBtn");

    // If already authenticated, go directly to dashboard
    try {
      await CivicApi.get("/admin/me", true);
      window.location.replace(dashboardUrl());
      return;
    } catch {
      // Not logged in — continue showing login form
    }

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
      btn.innerHTML = `<span class="spinner"></span> Signing In...`;

      try {
        await CivicApi.ensureCsrfToken(true);
        await CivicApi.postJson(
          "/admin/login",
          { email: email.trim(), password },
          true,
          true
        );
        window.location.replace(dashboardUrl());
      } catch (err) {
        CivicUI.renderAlert(alertBox, err.message, "error");
        btn.disabled = false;
        btn.innerHTML = origHtml;
      }
    });
  }

  /* =====================================================================
     2. Dashboard Overview Page
     ===================================================================== */
  async function initDashboardPage() {
    const root = document.getElementById("dashboardPage");
    if (!root) return;

    const admin = await requireAdminAuth();
    if (!admin) return;

    const alertBox = document.getElementById("dashboardAlert");
    const recentTbody = document.getElementById("recentReportsTbody");
    const statIds = ["dashTotal", "dashAnimal", "dashLocation", "dashPending", "dashProgress", "dashResolved"];
    statIds.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.classList.add("skeleton", "skeleton-stat");
    });
    if (recentTbody) recentTbody.innerHTML = renderTableSkeletonRows(7, 4);

    try {
      const res = await CivicApi.get("/admin/dashboard/stats", true);
      const stats = res.data || {};

      const setText = (id, value) => {
        const el = document.getElementById(id);
        if (el) {
          el.classList.remove("skeleton", "skeleton-stat");
          el.textContent = value ?? 0;
        }
      };

      setText("dashTotal", stats.totalReports);
      setText("dashAnimal", stats.animalReports);
      setText("dashLocation", stats.locationReports);
      setText("dashPending", stats.pendingReports);
      setText("dashProgress", stats.inProgressReports);
      setText("dashResolved", stats.resolvedReports);
      setText("dashMessagesCount", stats.contactMessages);

      renderDashboardCharts(stats);
      renderDashboardRecent(stats.recentReports || []);
    } catch (err) {
      statIds.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
          el.classList.remove("skeleton", "skeleton-stat");
          el.textContent = "—";
        }
      });
      CivicUI.renderAlert(alertBox, err.message, "error");
    }
  }

  function renderDashboardCharts(stats) {
    const hasReports = (stats.totalReports || 0) > 0;
    const trendCanvas = document.getElementById("trendChart");
    const statusCanvas = document.getElementById("statusChart");
    const categoryCanvas = document.getElementById("categoryChart");

    if (typeof Chart === "undefined") {
      document.querySelectorAll(".chart-wrap").forEach(el => {
        el.innerHTML = `<p class="field-hint" style="padding:1rem;text-align:center;">Chart library unavailable offline.</p>`;
      });
      return;
    }

    if (!hasReports) {
      [trendCanvas, statusCanvas, categoryCanvas].forEach(canvas => {
        if (canvas && canvas.parentElement) {
          canvas.parentElement.innerHTML = `<div style="display:flex;align-items:center;justify-content:center;height:100%;color:#64748b;font-size:0.9rem;text-align:center;">No report data yet. Submit reports to view live charts.</div>`;
        }
      });
      return;
    }

    if (trendCanvas && Array.isArray(stats.monthlyTrend)) {
      new Chart(trendCanvas, {
        type: "bar",
        data: {
          labels: stats.monthlyTrend.map(p => p.label),
          datasets: [
            {
              label: "Animal Issues",
              data: stats.monthlyTrend.map(p => p.animalCount),
              backgroundColor: "#187C68",
              borderRadius: 6
            },
            {
              label: "Location Issues",
              data: stats.monthlyTrend.map(p => p.locationCount),
              backgroundColor: "#123C3A",
              borderRadius: 6
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: "bottom" } },
          scales: {
            y: { beginAtZero: true, ticks: { precision: 0 } }
          }
        }
      });
    }

    if (statusCanvas && stats.statusCounts) {
      new Chart(statusCanvas, {
        type: "doughnut",
        data: {
          labels: ["Pending", "In Progress", "Resolved", "Rejected"],
          datasets: [{
            data: [
              stats.statusCounts.PENDING || 0,
              stats.statusCounts.IN_PROGRESS || 0,
              stats.statusCounts.RESOLVED || 0,
              stats.statusCounts.REJECTED || 0
            ],
            backgroundColor: ["#9A5B13", "#0E6BA8", "#187C68", "#B42318"],
            borderWidth: 2,
            borderColor: "#ffffff"
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: "bottom" } }
        }
      });
    }

    if (categoryCanvas && stats.categoryCounts) {
      const entries = Object.entries(stats.categoryCounts);
      new Chart(categoryCanvas, {
        type: "bar",
        data: {
          labels: entries.map(([label]) => label),
          datasets: [{
            label: "Reports",
            data: entries.map(([, count]) => count),
            backgroundColor: "#123C3A",
            borderRadius: 6
          }]
        },
        options: {
          indexAxis: "y",
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            x: { beginAtZero: true, ticks: { precision: 0 } }
          }
        }
      });
    }
  }

  function renderDashboardRecent(items) {
    const tbody = document.getElementById("recentReportsTbody");
    if (!tbody) return;
    if (!items.length) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:var(--text-secondary);padding:2rem;">No reports submitted yet.</td></tr>`;
      return;
    }
    tbody.innerHTML = items.map(r => `
      <tr>
        <td><span class="report-id-mono">${esc(r.reportId)}</span></td>
        <td>${esc(r.citizenName)}</td>
        <td>${esc(r.categoryLabel)}</td>
        <td>${CivicUI.typeBadgeHtml(r.reportType)}</td>
        <td>${esc(CivicUI.formatShortDate(r.createdAt))}</td>
        <td>${CivicUI.statusBadgeHtml(r.status)}</td>
        <td><a href="report-details.html?id=${encodeURIComponent(r.reportId)}" class="btn btn-outline btn-sm">View</a></td>
      </tr>
    `).join("");
  }

  /* =====================================================================
     3. Reports Management Page (All / Animal / Location)
     ===================================================================== */
  async function initReportsPage() {
    const root = document.getElementById("reportsPage");
    if (!root) return;

    const admin = await requireAdminAuth();
    if (!admin) return;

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
    const paginationInfo = document.getElementById("paginationInfo");
    const prevBtn = document.getElementById("prevPageBtn");
    const nextBtn = document.getElementById("nextPageBtn");
    const alertBox = document.getElementById("reportsAlert");
    const heading = document.getElementById("reportsPageTitle");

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

    typeFilter.value = ["ALL", "ANIMAL", "LOCATION"].includes(initialType) ? initialType : "ALL";
    highlightNav(typeFilter.value);
    populateCategories(typeFilter.value);

    typeFilter.addEventListener("change", () => {
      highlightNav(typeFilter.value);
      populateCategories(typeFilter.value);
    });

    async function loadReports() {
      CivicUI.renderAlert(alertBox, "");
      tbody.innerHTML = renderTableSkeletonRows(8, 5);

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

      try {
        const res = await CivicApi.get(endpoint, true);
        const pageData = res.data;
        const items = pageData.items || [];

        if (!items.length) {
          tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:2.2rem;color:var(--text-secondary);">No reports match the current filters.</td></tr>`;
        } else {
          tbody.innerHTML = items.map(r => `
            <tr>
              <td><span class="report-id-mono">${esc(r.reportId)}</span></td>
              <td>${esc(r.citizenName)}</td>
              <td>${esc(r.categoryLabel)}</td>
              <td>${CivicUI.typeBadgeHtml(r.reportType)}</td>
              <td style="max-width:220px;">${esc(r.location)}</td>
              <td>${esc(CivicUI.formatShortDate(r.createdAt))}</td>
              <td>${CivicUI.statusBadgeHtml(r.status)}</td>
              <td><a href="report-details.html?id=${encodeURIComponent(r.reportId)}" class="btn btn-primary btn-sm">Manage</a></td>
            </tr>
          `).join("");
        }

        const totalPages = Math.max(1, pageData.totalPages || 0);
        const shownStart = pageData.totalItems === 0 ? 0 : (pageData.page * pageData.size) + 1;
        const shownEnd = Math.min((pageData.page + 1) * pageData.size, pageData.totalItems);
        paginationInfo.textContent = `Showing ${shownStart}–${shownEnd} of ${pageData.totalItems} report(s) (Page ${pageData.page + 1} of ${totalPages})`;
        prevBtn.disabled = pageData.page <= 0;
        nextBtn.disabled = (pageData.page + 1) >= totalPages;
      } catch (err) {
        if (err.status === 401) {
          window.location.replace(loginUrl());
          return;
        }
        CivicUI.renderAlert(alertBox, err.message, "error");
        tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:2rem;color:var(--danger);">Failed to load reports.</td></tr>`;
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

    loadReports();
  }

  /* =====================================================================
     4. Report Details & Status Management Page
     ===================================================================== */
  async function initReportDetailPage() {
    const root = document.getElementById("reportDetailPage");
    if (!root) return;

    const admin = await requireAdminAuth();
    if (!admin) return;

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
          credentials: "include"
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
          ? `<a href="https://www.openstreetmap.org/?mlat=${encodeURIComponent(r.latitude)}&mlon=${encodeURIComponent(r.longitude)}#map=17/${encodeURIComponent(r.latitude)}/${encodeURIComponent(r.longitude)}" target="_blank" rel="noopener noreferrer" style="color:var(--primary);font-weight:600;">${esc(r.latitude)}, ${esc(r.longitude)} (Open Map &nearr;)</a>`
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
              <div class="card">
                <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:start;gap:0.75rem;margin-bottom:1rem;">
                  <div>
                    <p class="report-id-mono">${esc(r.reportId)}</p>
                    <h2 style="font-size:1.35rem;margin-top:0.2rem;">${esc(r.title)}</h2>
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

              <div class="card">
                <h3 style="font-size:1.05rem;margin-bottom:0.85rem;">Submitted Photograph</h3>
                <div class="report-photo-box" id="reportPhotoBox">
                  <div class="skeleton skeleton-block" style="height:260px;"></div>
                </div>
              </div>
            </div>

            <div style="display:flex;flex-direction:column;gap:1.25rem;">
              <div class="card">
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

              <div class="card">
                <h3 style="font-size:1.05rem;">Status Audit History</h3>
                ${historyHtml}
              </div>
            </div>
          </div>
        `;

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

    loadDetail();
  }

  /* =====================================================================
     5. Contact Messages Page
     ===================================================================== */
  async function initMessagesPage() {
    const root = document.getElementById("messagesPage");
    if (!root) return;

    const admin = await requireAdminAuth();
    if (!admin) return;

    const listEl = document.getElementById("messagesList");
    const alertBox = document.getElementById("messagesAlert");
    const paginationInfo = document.getElementById("msgPaginationInfo");
    const prevBtn = document.getElementById("msgPrevBtn");
    const nextBtn = document.getElementById("msgNextBtn");

    let currentPage = 0;

    async function loadMessages() {
      CivicUI.renderAlert(alertBox, "");
      listEl.innerHTML = renderMessagesSkeleton(3);
      try {
        const res = await CivicApi.get(`/admin/contact-messages?page=${currentPage}&size=10`, true);
        const pageData = res.data;
        const items = pageData.items || [];

        if (!items.length) {
          listEl.innerHTML = `<div class="empty-state"><h3>No contact messages yet</h3><p>Messages submitted via the public Contact Us form will appear here.</p></div>`;
        } else {
          listEl.innerHTML = items.map(m => `
            <article class="message-card">
              <div class="message-card-head">
                <div>
                  <h3 style="font-size:1.05rem;">${esc(m.subject)}</h3>
                  <p class="field-hint">From <strong>${esc(m.name)}</strong> &lt;${esc(m.email)}&gt;</p>
                </div>
                <span class="field-hint">${esc(CivicUI.formatDate(m.createdAt))}</span>
              </div>
              <p style="color:var(--text-primary);white-space:pre-line;">${esc(m.message)}</p>
            </article>
          `).join("");
        }

        const totalPages = Math.max(1, pageData.totalPages || 0);
        paginationInfo.textContent = `${pageData.totalItems} message(s) — Page ${pageData.page + 1} of ${totalPages}`;
        prevBtn.disabled = pageData.page <= 0;
        nextBtn.disabled = (pageData.page + 1) >= totalPages;
      } catch (err) {
        if (err.status === 401) {
          window.location.replace(loginUrl());
          return;
        }
        CivicUI.renderAlert(alertBox, err.message, "error");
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

    loadMessages();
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
