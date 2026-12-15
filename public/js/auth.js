document.addEventListener("DOMContentLoaded", () => {
  // Handle login and account creation on the authentication form.
  const form = document.querySelector("#auth-form"),
    message = document.querySelector("#auth-message");
  async function submit(mode) {
    if (!form.reportValidity()) return;
    message.textContent = "Please wait...";
    try {
      const data = await PawMatch.api("/api/auth/" + mode, {
        method: "POST",
        body: JSON.stringify({
          email: document.querySelector("#email").value,
          password: document.querySelector("#password").value,
        }),
      });
      if (data.session) {
        PawMatch.saveSession(data.session);
        location.href = "/";
      } else
        message.textContent =
          "Account created. Check your email to confirm, then log in.";
    } catch (e) {
      message.textContent = e.message;
    }
  }
  // Send form submissions to the login endpoint.
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    submit("login");
  });
  document
    .querySelector("#signup")
    .addEventListener("click", () => submit("signup"));
});
