/**
 * Civic Plus - Location / Infrastructure Issues Reporting Form Logic
 */
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("locationReportForm");
  const categorySelect = document.getElementById("issueCategory");
  const categoryCards = document.querySelectorAll(".category-card[data-category]");
  const alertBox = document.getElementById("formAlert");
  const submitBtn = document.getElementById("submitBtn");
  const successCard = document.getElementById("submissionSuccess");
  const formWrapper = document.getElementById("formWrapper");

  if (!form) return;

  CivicValidation.setupImagePreview("image", "imagePreviewWrap", "imagePreviewImg", "imagePreviewMeta", "uploadDropzone");
  CivicUI.initLeafletPicker({
    mapElementId: "locationMap",
    latInputId: "latitude",
    lngInputId: "longitude",
    locateBtnId: "locateMeBtn"
  });

  function syncCategoryCards(value) {
    categoryCards.forEach(card => {
      card.classList.toggle("selected", card.dataset.category === value);
      card.setAttribute("aria-pressed", String(card.dataset.category === value));
    });
  }

  categoryCards.forEach(card => {
    card.addEventListener("click", () => {
      const value = card.dataset.category;
      categorySelect.value = value;
      syncCategoryCards(value);
      CivicValidation.setFieldError("issueCategory", "");
      form.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  categorySelect.addEventListener("change", () => syncCategoryCards(categorySelect.value));

  const fieldIds = ["citizenName", "mobileNumber", "email", "issueCategory", "issueTitle", "description", "image", "address", "locality"];

  form.addEventListener("reset", () => {
    setTimeout(() => {
      syncCategoryCards("");
      document.getElementById("imagePreviewWrap").classList.add("hidden");
      document.getElementById("imagePreviewImg").removeAttribute("src");
      CivicValidation.clearErrors(fieldIds);
      CivicUI.renderAlert(alertBox, "");
    }, 0);
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    CivicValidation.clearErrors(fieldIds);
    CivicUI.renderAlert(alertBox, "");

    const citizenName = document.getElementById("citizenName").value;
    const mobileNumber = document.getElementById("mobileNumber").value;
    const email = document.getElementById("email").value;
    const issueCategory = categorySelect.value;
    const issueTitle = document.getElementById("issueTitle").value;
    const description = document.getElementById("description").value;
    const address = document.getElementById("address").value;
    const locality = document.getElementById("locality").value;
    const lat = document.getElementById("latitude").value.trim();
    const lng = document.getElementById("longitude").value.trim();
    const imageInput = document.getElementById("image");
    const imageFile = imageInput.files && imageInput.files[0];

    let hasError = false;
    const checks = [
      ["citizenName", CivicValidation.validateText(citizenName, "Full name", 2, 100, true)],
      ["mobileNumber", CivicValidation.validatePhone(mobileNumber)],
      ["email", CivicValidation.validateEmail(email, false)],
      ["issueCategory", issueCategory ? "" : "Please select an issue category."],
      ["issueTitle", CivicValidation.validateText(issueTitle, "Issue title", 4, 150, true)],
      ["description", CivicValidation.validateText(description, "Detailed description", 10, 2000, true)],
      ["image", CivicValidation.validateImageFile(imageFile)],
      ["address", CivicValidation.validateText(address, "Full address", 5, 500, true)],
      ["locality", CivicValidation.validateText(locality, "Area / locality", 2, 150, false)]
    ];

    checks.forEach(([id, msg]) => {
      if (msg) {
        CivicValidation.setFieldError(id, msg);
        hasError = true;
      }
    });

    if (hasError) {
      CivicUI.renderAlert(alertBox, "Please fix the highlighted fields before submitting your report.", "error");
      return;
    }

    const formData = new FormData();
    formData.append("citizenName", citizenName.trim());
    formData.append("mobileNumber", mobileNumber.trim());
    if (email.trim()) formData.append("email", email.trim());
    formData.append("issueCategory", issueCategory);
    formData.append("issueTitle", issueTitle.trim());
    formData.append("description", description.trim());
    formData.append("address", address.trim());
    if (locality.trim()) formData.append("locality", locality.trim());
    if (lat) formData.append("latitude", lat);
    if (lng) formData.append("longitude", lng);
    formData.append("image", imageFile);

    submitBtn.disabled = true;
    const originalHtml = submitBtn.innerHTML;
    submitBtn.innerHTML = `<span class="spinner"></span> Submitting Report...`;

    try {
      const res = await CivicApi.postForm("/reports/location", formData);
      const data = res.data;

      document.getElementById("successReportId").textContent = data.reportId;
      document.getElementById("successDate").textContent = CivicUI.formatDate(data.createdAt);
      document.getElementById("trackNowBtn").href = `track-report.html?id=${encodeURIComponent(data.reportId)}`;

      formWrapper.classList.add("hidden");
      successCard.classList.remove("hidden");
      successCard.scrollIntoView({ behavior: "smooth", block: "center" });
      CivicUI.showToast("Location issue report submitted successfully!", "success");
    } catch (err) {
      CivicValidation.applyServerErrors(err.errors);
      CivicUI.renderAlert(alertBox, err.message, "error");
      CivicUI.showToast(err.message, "error");
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalHtml;
    }
  });

  const copyBtn = document.getElementById("copyIdBtn");
  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      const idText = document.getElementById("successReportId").textContent.trim();
      try {
        await navigator.clipboard.writeText(idText);
        CivicUI.showToast("Report ID copied to clipboard.", "success");
      } catch {
        CivicUI.showToast("Select and copy the Report ID manually.", "info");
      }
    });
  }

  const submitAnotherBtn = document.getElementById("submitAnotherBtn");
  if (submitAnotherBtn) {
    submitAnotherBtn.addEventListener("click", () => {
      form.reset();
      syncCategoryCards("");
      document.getElementById("imagePreviewWrap").classList.add("hidden");
      CivicValidation.clearErrors(fieldIds);
      CivicUI.renderAlert(alertBox, "");
      successCard.classList.add("hidden");
      formWrapper.classList.remove("hidden");
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }
});
