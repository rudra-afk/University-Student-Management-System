const params = new URLSearchParams(window.location.search);
const form = document.getElementById("resetPasswordForm");
form.token.value = params.get("token") ?? "";

if (!form.token.value) {
    setStatus("Reset token is missing. Request a new password reset email.", true);
}

form.addEventListener("submit", async event => {
    event.preventDefault();
    if (form.password.value !== form.confirmPassword.value) {
        setStatus("Passwords do not match.", true);
        return;
    }

    const response = await performAction("Resetting password", () => apiRequest("/password-reset/confirm", {
        method: "POST",
        body: { token: form.token.value, password: form.password.value }
    }));
    if (response?.message) {
        setStatus(response.message, false, true);
        form.reset();
    }
});
