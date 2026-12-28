/**
 * Civic Plus - Reusable Client-Side Form Validation Helpers
 * Note: Server-side Jakarta Validation is always enforced on the backend.
 */
(function () {
  const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
  const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
  const ALLOWED_EXT = /\.(jpg|jpeg|png|webp)$/i;
  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const PHONE_REGEX = /^[0-9+\-\s]{7,15}$/;

  function setFieldError(inputId, message) {
    const input = document.getElementById(inputId);
    const errEl = document.getElementById(`${inputId}Error`);
    if (input) {
      input.classList.toggle("is-invalid", Boolean(message));
    }
    if (errEl) {
      errEl.textContent = message || "";
    }
  }

  function clearErrors(fieldIds) {
    fieldIds.forEach(id => setFieldError(id, ""));
  }

  function applyServerErrors(errors) {
    if (!errors || typeof errors !== "object") return;
    Object.entries(errors).forEach(([field, msg]) => {
      setFieldError(field, msg);
    });
  }

  function validateEmail(value, required = false) {
    const v = (value || "").trim();
    if (!v) return required ? "Email address is required." : "";
    if (!EMAIL_REGEX.test(v)) return "Enter a valid email address.";
    return "";
  }

  function validatePhone(value) {
    const v = (value || "").trim();
    if (!v) return "Mobile number is required.";
    if (!PHONE_REGEX.test(v)) return "Enter a valid mobile number (7 to 15 digits).";
    return "";
  }

  function validateText(value, label, minLen, maxLen, required = true) {
    const v = (value || "").trim();
    if (!v) return required ? `${label} is required.` : "";
    if (v.length < minLen) return `${label} must be at least ${minLen} characters.`;
    if (v.length > maxLen) return `${label} must not exceed ${maxLen} characters.`;
    return "";
  }

  function validateImageFile(file) {
    if (!file) return "Please upload a photograph of the issue.";
    if (file.size > MAX_IMAGE_BYTES) return "Image file must be 5 MB or smaller.";
    if (!ALLOWED_EXT.test(file.name) || (file.type && !ALLOWED_TYPES.includes(file.type.toLowerCase()))) {
      return "Only JPG, JPEG, PNG, and WEBP image files are allowed.";
    }
    return "";
  }

  function setupImagePreview(inputId, previewWrapId, previewImgId, previewMetaId, dropzoneId) {
    const input = document.getElementById(inputId);
    const wrap = document.getElementById(previewWrapId);
    const img = document.getElementById(previewImgId);
    const meta = document.getElementById(previewMetaId);
    const dropzone = document.getElementById(dropzoneId);
    if (!input || !wrap || !img) return;

    input.addEventListener("change", () => {
      const file = input.files && input.files[0];
      if (!file) {
        wrap.classList.add("hidden");
        img.removeAttribute("src");
        setFieldError(inputId, "");
        if (dropzone) dropzone.classList.remove("is-invalid");
        return;
      }

      const error = validateImageFile(file);
      if (error) {
        wrap.classList.add("hidden");
        img.removeAttribute("src");
        setFieldError(inputId, error);
        if (dropzone) dropzone.classList.add("is-invalid");
        input.value = "";
        return;
      }

      setFieldError(inputId, "");
      if (dropzone) dropzone.classList.remove("is-invalid");
      const reader = new FileReader();
      reader.onload = (e) => {
        img.src = e.target.result;
        if (meta) {
          const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
          meta.textContent = `${file.name} (${sizeMb} MB)`;
        }
        wrap.classList.remove("hidden");
      };
      reader.readAsDataURL(file);
    });

    if (dropzone) {
      ["dragenter", "dragover"].forEach(evt => {
        dropzone.addEventListener(evt, (e) => {
          e.preventDefault();
          dropzone.classList.add("is-dragover");
        });
      });
      ["dragleave", "drop"].forEach(evt => {
        dropzone.addEventListener(evt, (e) => {
          e.preventDefault();
          dropzone.classList.remove("is-dragover");
        });
      });
      dropzone.addEventListener("drop", (e) => {
        const files = e.dataTransfer && e.dataTransfer.files;
        if (!files || !files.length) return;
        try {
          const dt = new DataTransfer();
          dt.items.add(files[0]);
          input.files = dt.files;
        } catch {
          return;
        }
        input.dispatchEvent(new Event("change", { bubbles: true }));
      });
    }
  }

  window.CivicValidation = {
    setFieldError,
    clearErrors,
    applyServerErrors,
    validateEmail,
    validatePhone,
    validateText,
    validateImageFile,
    setupImagePreview
  };
})();
