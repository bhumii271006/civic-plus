/**
 * Civic Plus - Public Report Tracking Page Logic
 */
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("trackForm");
  const input = document.getElementById("reportIdInput");
  const trackBtn = document.getElementById("trackBtn");
  const alertBox = document.getElementById("trackAlert");
  const resultContainer = document.getElementById("trackResult");

  if (!form) return;

  function renderStepper(status) {
    const upper = (status || "").toUpperCase();
    if (upper === "REJECTED") {
      return `
        <div class="alert alert-error" role="status">
          <span><strong>Report Status: Rejected.</strong> This submission could not be processed. Please review the status history remarks below.</span>
        </div>`;
    }

    const steps = [
      { key: "SUBMITTED", label: "Submitted" },
      { key: "PENDING", label: "Under Review" },
      { key: "IN_PROGRESS", label: "In Progress" },
      { key: "RESOLVED", label: "Resolved" }
    ];

    let activeIndex = 1;
    if (upper === "IN_PROGRESS") activeIndex = 2;
    if (upper === "RESOLVED") activeIndex = 3;

    return `
      <div class="progress-stepper" aria-label="Report progress">
        ${steps.map((step, idx) => {
          const isDone = idx < activeIndex || (upper === "RESOLVED" && idx === 3);
          const isCurrent = idx === activeIndex && upper !== "RESOLVED";
          const cls = [
            "stepper-step",
            isDone ? "done" : "",
            isCurrent ? "current" : "",
            idx === 3 ? "resolved-step" : ""
          ].join(" ");
          return `
            <div class="${cls}">
              <div class="stepper-dot">${isDone ? "&#10003;" : idx + 1}</div>
              <span class="stepper-label">${CivicUI.escapeHtml(step.label)}</span>
            </div>`;
        }).join("")}
      </div>`;
  }

  function renderReport(data) {
    const esc = CivicUI.escapeHtml;
    const historyHtml = Array.isArray(data.statusHistory) && data.statusHistory.length > 0
      ? `<ul class="history-timeline">
          ${data.statusHistory.map(item => `
            <li class="history-item">
              <div class="history-item-head">
                ${CivicUI.statusBadgeHtml(item.newStatus)}
                <time>${esc(CivicUI.formatDate(item.createdAt))}</time>
              </div>
              <p>${esc(item.remarks || "Status updated.")}</p>
            </li>
          `).join("")}
        </ul>`
      : `<p>No status updates recorded yet.</p>`;

    const statusAlertType = data.status === "RESOLVED"
      ? "success"
      : data.status === "REJECTED"
        ? "error"
        : "info";

    resultContainer.innerHTML = `
      <div class="card track-result-card">
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0.75rem;">
          <div>
            <p class="report-id-mono">${esc(data.reportId)}</p>
            <h2 style="font-size:1.35rem;margin-top:0.2rem;">${esc(data.title || data.categoryLabel)}</h2>
          </div>
          <div style="display:flex;gap:0.5rem;align-items:center;flex-wrap:wrap;">
            ${CivicUI.typeBadgeHtml(data.reportType)}
            ${CivicUI.statusBadgeHtml(data.status)}
          </div>
        </div>

        ${renderStepper(data.status)}

        <div class="alert alert-${statusAlertType}" style="margin-top:0.5rem;">
          <span>${esc(data.statusMessage)}</span>
        </div>

        <div class="detail-grid">
          <div class="detail-item">
            <small>Report Type</small>
            <p>${esc(data.reportTypeLabel)}</p>
          </div>
          <div class="detail-item">
            <small>Category</small>
            <p>${esc(data.categoryLabel)}</p>
          </div>
          <div class="detail-item">
            <small>Submission Date</small>
            <p>${esc(CivicUI.formatDate(data.createdAt))}</p>
          </div>
          <div class="detail-item">
            <small>Last Updated</small>
            <p>${esc(CivicUI.formatDate(data.updatedAt))}</p>
          </div>
          <div class="detail-item full">
            <small>Location</small>
            <p>${esc(data.location)}</p>
          </div>
          <div class="detail-item full">
            <small>Description</small>
            <p>${esc(data.description)}</p>
          </div>
        </div>

        <div class="mt-3" style="padding-top:1.25rem;border-top:1px solid var(--border);">
          <h3 style="font-size:1.05rem;">Status Timeline</h3>
          ${historyHtml}
        </div>
        <p class="field-hint mt-3">For citizen privacy, personal contact details (name, phone number, email) are never displayed publicly.</p>
      </div>`;
    resultContainer.classList.remove("hidden");
  }

  async function performLookup(rawId) {
    const id = (rawId || "").trim().toUpperCase();
    CivicUI.renderAlert(alertBox, "");
    resultContainer.classList.add("hidden");
    resultContainer.innerHTML = "";

    if (!id) {
      CivicUI.renderAlert(alertBox, "Please enter your Report ID (e.g., CP-ANM-XXXXXXXX or CP-LOC-XXXXXXXX).", "error");
      return;
    }

    trackBtn.disabled = true;
    const origHtml = trackBtn.innerHTML;
    trackBtn.innerHTML = `<span class="spinner"></span> Searching...`;

    try {
      const res = await CivicApi.get(`/reports/track/${encodeURIComponent(id)}`);
      renderReport(res.data);
      const url = new URL(window.location.href);
      url.searchParams.set("id", id);
      window.history.replaceState({}, "", url.toString());
    } catch (err) {
      CivicUI.renderAlert(alertBox, err.message, "error");
    } finally {
      trackBtn.disabled = false;
      trackBtn.innerHTML = origHtml;
    }
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    performLookup(input.value);
  });

  const params = new URLSearchParams(window.location.search);
  const presetId = params.get("id");
  if (presetId) {
    input.value = presetId.toUpperCase();
    performLookup(presetId);
  }
});
