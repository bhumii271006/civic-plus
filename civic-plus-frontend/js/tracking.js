/**
 * Civic Plus — Public Report Tracking Page Logic & Motion Choreography
 */
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("trackForm");
  const input = document.getElementById("reportIdInput");
  const trackBtn = document.getElementById("trackBtn");
  const trackCard = document.getElementById("trackCard");
  const alertBox = document.getElementById("trackAlert");
  const resultContainer = document.getElementById("trackResult");

  if (!form) return;

  const prefersReduced = () =>
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasGsap = () => typeof window.gsap !== "undefined" && !prefersReduced();

  // Choreographed entrance on page load
  if (hasGsap()) {
    const introItems = document.querySelectorAll("[data-track-intro]");
    const stepItems = document.querySelectorAll("[data-track-steps] .track-step-item");
    gsap.fromTo(
      introItems,
      { y: 22, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.62, stagger: 0.08, ease: "power3.out", clearProps: "transform" }
    );
    if (stepItems.length) {
      gsap.fromTo(
        stepItems,
        { y: 20, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.58, stagger: 0.09, delay: 0.28, ease: "power3.out", clearProps: "transform" }
      );
    }
  }

  // Clickable format hint chips prefill the ID prefix cleanly
  document.querySelectorAll(".track-sample-chip[data-prefix]").forEach(chip => {
    chip.addEventListener("click", () => {
      const prefix = chip.getAttribute("data-prefix") || "";
      input.value = prefix;
      input.focus({ preventScroll: true });
    });
  });

  function showDismissibleAlert(message, type = "error") {
    if (!alertBox) return;
    if (!message) {
      alertBox.innerHTML = "";
      return;
    }
    const esc = CivicUI.escapeHtml;
    alertBox.innerHTML = `
      <div class="alert alert-${esc(type)} track-dismiss-alert" role="alert">
        <span>${esc(message)}</span>
        <button type="button" class="track-alert-close" aria-label="Dismiss message">&times;</button>
      </div>`;
    const closeBtn = alertBox.querySelector(".track-alert-close");
    if (closeBtn) {
      closeBtn.addEventListener("click", () => {
        alertBox.innerHTML = "";
      });
    }
  }

  function shakeLookupCard() {
    if (!trackCard || prefersReduced()) return;
    if (hasGsap()) {
      gsap.fromTo(
        trackCard,
        { x: 0 },
        {
          keyframes: [
            { x: -6, duration: 0.06 },
            { x: 6, duration: 0.07 },
            { x: -5, duration: 0.07 },
            { x: 4, duration: 0.06 },
            { x: 0, duration: 0.06 }
          ],
          ease: "power2.out",
          clearProps: "transform"
        }
      );
    } else {
      trackCard.classList.remove("is-shaking");
      void trackCard.offsetWidth;
      trackCard.classList.add("is-shaking");
    }
  }

  function renderLoadingSkeleton() {
    resultContainer.innerHTML = `
      <div class="card track-result-card track-skeleton-card" aria-hidden="true">
        <div style="display:flex;justify-content:space-between;gap:1rem;flex-wrap:wrap;">
          <div style="flex:1;min-width:200px;">
            <div class="skeleton skeleton-line short"></div>
            <div class="skeleton skeleton-line mid" style="height:26px;"></div>
          </div>
          <div style="display:flex;gap:0.5rem;">
            <span class="skeleton skeleton-pill"></span>
            <span class="skeleton skeleton-pill"></span>
          </div>
        </div>
        <div class="progress-stepper">
          ${[1, 2, 3, 4].map(() => `
            <div class="stepper-step">
              <div class="skeleton" style="width:36px;height:36px;border-radius:50%;"></div>
              <span class="skeleton skeleton-line short" style="width:62px;height:12px;margin:0;"></span>
            </div>`).join("")}
        </div>
        <div class="detail-grid">
          ${[1, 2, 3, 4].map(() => `
            <div class="detail-item">
              <div class="skeleton skeleton-line short"></div>
              <div class="skeleton skeleton-line mid" style="margin:0;"></div>
            </div>`).join("")}
        </div>
      </div>`;
    resultContainer.classList.remove("hidden");
  }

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

  function animateResultEntrance() {
    if (!hasGsap()) return;
    const card = resultContainer.querySelector(".track-result-card");
    const steps = resultContainer.querySelectorAll(".stepper-step");
    const historyItems = resultContainer.querySelectorAll(".history-item");

    if (card) {
      gsap.fromTo(
        card,
        { opacity: 0, scale: 0.97, y: 18 },
        { opacity: 1, scale: 1, y: 0, duration: 0.52, ease: "power3.out", clearProps: "transform" }
      );
    }
    if (steps.length) {
      gsap.fromTo(
        steps,
        { opacity: 0, y: 12, scale: 0.92 },
        { opacity: 1, y: 0, scale: 1, duration: 0.44, stagger: 0.09, delay: 0.14, ease: "power3.out", clearProps: "transform" }
      );
    }
    if (historyItems.length) {
      gsap.fromTo(
        historyItems,
        { opacity: 0, x: -10 },
        { opacity: 1, x: 0, duration: 0.38, stagger: 0.07, delay: 0.24, ease: "power2.out", clearProps: "transform" }
      );
    }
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
    animateResultEntrance();
  }

  async function performLookup(rawId) {
    const id = (rawId || "").trim().toUpperCase();
    showDismissibleAlert("");
    resultContainer.classList.add("hidden");
    resultContainer.innerHTML = "";

    if (!id) {
      showDismissibleAlert("Please enter your Report ID (e.g., CP-ANM-XXXXXXXX or CP-LOC-XXXXXXXX).", "error");
      shakeLookupCard();
      input.focus({ preventScroll: true });
      return;
    }

    trackBtn.disabled = true;
    const origHtml = trackBtn.innerHTML;
    trackBtn.innerHTML = `<span class="spinner"></span> <span>Searching...</span>`;
    renderLoadingSkeleton();

    try {
      const res = await CivicApi.get(`/reports/track/${encodeURIComponent(id)}`);
      renderReport(res.data);
      const url = new URL(window.location.href);
      url.searchParams.set("id", id);
      window.history.replaceState({}, "", url.toString());
    } catch (err) {
      resultContainer.classList.add("hidden");
      resultContainer.innerHTML = "";
      showDismissibleAlert(err.message, "error");
      shakeLookupCard();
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
