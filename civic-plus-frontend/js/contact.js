/**
 * Civic Plus - Contact Form Submission Logic
 */
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("contactForm");
  const alertBox = document.getElementById("contactAlert");
  const submitBtn = document.getElementById("contactSubmitBtn");

  if (!form) return;

  const fieldIds = ["name", "email", "subject", "message"];

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    CivicValidation.clearErrors(fieldIds);
    CivicUI.renderAlert(alertBox, "");

    const name = document.getElementById("name").value;
    const email = document.getElementById("email").value;
    const subject = document.getElementById("subject").value;
    const message = document.getElementById("message").value;

    let hasError = false;
    [
      ["name", CivicValidation.validateText(name, "Name", 2, 100, true)],
      ["email", CivicValidation.validateEmail(email, true)],
      ["subject", CivicValidation.validateText(subject, "Subject", 3, 200, true)],
      ["message", CivicValidation.validateText(message, "Message", 10, 3000, true)]
    ].forEach(([id, msg]) => {
      if (msg) {
        CivicValidation.setFieldError(id, msg);
        hasError = true;
      }
    });

    if (hasError) {
      CivicUI.renderAlert(alertBox, "Please correct the highlighted fields.", "error");
      return;
    }

    submitBtn.disabled = true;
    const origHtml = submitBtn.innerHTML;
    submitBtn.innerHTML = `<span class="spinner"></span> Sending...`;

    try {
      const res = await CivicApi.postJson("/contact", {
        name: name.trim(),
        email: email.trim(),
        subject: subject.trim(),
        message: message.trim()
      });
      form.reset();
      CivicUI.renderAlert(
        alertBox,
        res.message || "Your message has been saved in our database and will be reviewed by our team.",
        "success"
      );
      CivicUI.showToast("Message saved successfully!", "success");
    } catch (err) {
      CivicValidation.applyServerErrors(err.errors);
      CivicUI.renderAlert(alertBox, err.message, "error");
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = origHtml;
    }
  });
});
