document.querySelectorAll("[data-tab]").forEach(button => {
    button.addEventListener("click", () => activateAuthTab(button.dataset.tab));
});

function activateAuthTab(tabId) {
    document.querySelectorAll(".tab-btn").forEach(btn => btn.classList.toggle("active", btn.dataset.tab === tabId));
    document.querySelectorAll(".auth-form").forEach(form => form.classList.remove("active"));
    document.getElementById(tabId).classList.add("active");
}

document.querySelectorAll("form[data-login-role]").forEach(loginForm => {
    loginForm.addEventListener("submit", async event => {
        event.preventDefault();
        const form = event.currentTarget;
        const expectedRole = form.dataset.loginRole;
        const auth = await performAction("Logging in", () => apiRequest("/login", {
            method: "POST",
            body: { username: form.username.value.trim(), password: form.password.value }
        }));
        if (!auth) return;
        if (auth.role !== expectedRole) {
            setStatus(`Use the ${auth.role === "ADMIN" ? "Admin Login" : "Student Login"} tab for this account.`, true);
            return;
        }
        setAuth(auth);
        if (auth.role === "ADMIN") {
            window.location.href = "admin.html";
            return;
        }
        await syncEnrolmentState().catch(() => setHasEnrolments(false));
        window.location.href = "home.html";
    });
});

document.getElementById("forgotPasswordForm").addEventListener("submit", async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const response = await performAction("Sending confirmation email", () => apiRequest("/password-reset/request", {
        method: "POST",
        body: { email: form.email.value.trim() }
    }));
    if (response?.message) setStatus(response.message, false, true);
});

document.getElementById("registerForm").addEventListener("submit", async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const payload = {
        firstName: form.firstName.value.trim(),
        lastName: form.lastName.value.trim(),
        email: form.email.value.trim(),
        user: { username: form.username.value.trim(), password: form.password.value, role: "STUDENT" }
    };
    const student = await performAction("Registering student", () => apiRequest("/register", { method: "POST", body: payload }));
    if (student) {
        setAuth({ role: "STUDENT", username: student.user?.username, userId: student.user?.userId, student });
        setHasEnrolments(false);
        window.location.href = "home.html";
    }
});
