/* ==========================================================
   QUANTUM SCIENCE ACADEMY
   FIREBASE ENTRY POINT
   Loads the existing Firebase modules in dependency order.
   ========================================================== */

import "./firebase-core.js";
import "./firebase-auth.js";
import "./firebase-courses.js";
import "./firebase-users.js";
import "./firebase-storage.js";
import "./firebase-tests.js";

const Firebase = window.QSA?.Firebase;

if (!Firebase?.initialized) {
    console.error("QSA Firebase could not initialize. Check the Firebase configuration and network connection.");
} else {
    window.dispatchEvent(new CustomEvent("qsa:firebase-ready", { detail: Firebase }));
    console.info("Quantum Science Academy Firebase modules loaded.");
}

function showFormMessage(form, message, isError = false) {
    let output = form.querySelector("[data-login-message]");
    if (!output) {
        output = document.createElement("p");
        output.dataset.loginMessage = "true";
        output.setAttribute("role", "status");
        output.setAttribute("aria-live", "polite");
        output.style.marginTop = "14px";
        form.appendChild(output);
    }
    output.textContent = message;
    output.style.color = isError ? "#dc2626" : "#15803d";
}

function bindLoginForm() {
    const form = document.getElementById("loginForm");
    if (!form || form.dataset.firebaseBound === "true") return;
    form.dataset.firebaseBound = "true";

    form.addEventListener("submit", async event => {
        event.preventDefault();
        const email = form.querySelector('[name="email"]')?.value.trim() || "";
        const password = form.querySelector('[name="password"]')?.value || "";
        const rememberMe = form.querySelector('[name="rememberMe"]')?.checked ?? true;
        const button = form.querySelector('button[type="submit"]');

        if (!email || !password) {
            showFormMessage(form, "Please enter your email and password.", true);
            return;
        }
        if (!Firebase?.login) {
            showFormMessage(form, "Login service is unavailable. Check Firebase setup and internet connection.", true);
            return;
        }

        if (button) {
            button.disabled = true;
            button.dataset.originalText = button.textContent.trim();
            button.textContent = "Signing in...";
        }
        try {
            const result = await Firebase.login(email, password, rememberMe);
            if (!result?.success) {
                showFormMessage(form, result?.message || "Unable to sign in. Please try again.", true);
                return;
            }
            showFormMessage(form, "Login successful. Opening your dashboard...");
            window.location.assign("students/dashboard.html");
        } catch (error) {
            console.error("QSA login failed:", error);
            showFormMessage(form, "Login failed. Please check your details and try again.", true);
        } finally {
            if (button) {
                button.disabled = false;
                button.textContent = button.dataset.originalText || "Sign In";
            }
        }
    });

    const forgot = document.getElementById("forgotPasswordLink");
    forgot?.addEventListener("click", async event => {
        event.preventDefault();
        const email = form.querySelector('[name="email"]')?.value.trim() || "";
        if (!email) {
            showFormMessage(form, "Enter your email first, then choose Forgot Password.", true);
            form.querySelector('[name="email"]')?.focus();
            return;
        }
        if (!Firebase?.resetPassword) {
            showFormMessage(form, "Password reset is unavailable until Firebase is configured.", true);
            return;
        }
        try {
            const result = await Firebase.resetPassword(email);
            showFormMessage(form, result?.success ? "Password reset email sent. Check your inbox." : (result?.message || "Could not send reset email."), !result?.success);
        } catch (error) {
            console.error("Password reset failed:", error);
            showFormMessage(form, "Could not send the reset email. Please try again.", true);
        }
    });
}

function bindRegistrationForm() {
    const form = document.getElementById("registerForm");
    const panel = document.getElementById("registerPanel");
    const toggle = document.getElementById("showRegisterLink");
    if (toggle && panel && !toggle.dataset.bound) {
        toggle.dataset.bound = "true";
        toggle.addEventListener("click", event => {
            event.preventDefault();
            panel.hidden = !panel.hidden;
            if (!panel.hidden) panel.scrollIntoView({ behavior: "smooth", block: "center" });
        });
    }
    if (!form || form.dataset.firebaseBound === "true") return;
    form.dataset.firebaseBound = "true";
    form.addEventListener("submit", async event => {
        event.preventDefault();
        const data = {
            name: form.querySelector('[name="name"]')?.value.trim() || "",
            email: form.querySelector('[name="email"]')?.value.trim() || "",
            course: form.querySelector('[name="course"]')?.value || "",
            password: form.querySelector('[name="password"]')?.value || ""
        };
        if (!data.name || !data.email || !data.course || data.password.length < 6) {
            showFormMessage(form, "Please complete every field. Password must be at least 6 characters.", true);
            return;
        }
        const button = form.querySelector('button[type="submit"]');
        if (!Firebase?.register) {
            showFormMessage(form, "Registration service is unavailable. Check Firebase setup.", true);
            return;
        }
        if (button) { button.disabled = true; button.textContent = "Creating account..."; }
        try {
            const result = await Firebase.register(data);
            if (!result?.success) {
                showFormMessage(form, result?.message || "Could not create your account.", true);
                return;
            }
            const studentId = result.studentId || "Will appear in your student profile";
            showFormMessage(form, `Account created! Your Student ID is ${studentId}. A verification email has been sent. You can now sign in with your email and password.`, false);
            form.reset();
        } catch (error) {
            console.error("QSA registration failed:", error);
            showFormMessage(form, "Registration failed. Check Firebase Authentication and Firestore setup, then try again.", true);
        } finally {
            if (button) { button.disabled = false; button.textContent = "Create Student Account"; }
        }
    });
}

function bindDashboard() {
    if (!document.querySelector(".dashboard")) return;
    const logout = document.getElementById("logoutLink");
    logout?.addEventListener("click", async event => {
        if (!Firebase?.logout) return;
        event.preventDefault();
        try {
            await Firebase.logout();
        } catch (error) {
            console.error("Logout failed:", error);
        } finally {
            window.location.assign("../login.html");
        }
    });

    // Wait for Firebase's first auth-state callback before deciding whether to redirect.
    const auth = Firebase?.auth;
    if (auth && typeof Firebase.onReady === "function") {
        Firebase.onReady(async user => {
            if (!user) {
                window.location.replace("../login.html");
                return;
            }
            const nameNode = document.getElementById("studentDisplayName");
            if (nameNode) nameNode.textContent = user.displayName || user.email || "Student";
            if (typeof Firebase.getCurrentProfile === "function") {
                const result = await Firebase.getCurrentProfile();
                if (result?.success && result.profile) {
                    const profileName = result.profile.name || user.displayName || user.email || "Student";
                    if (nameNode) nameNode.textContent = profileName;
                    const idNode = document.getElementById("studentDisplayId");
                    if (idNode) idNode.textContent = result.profile.studentId ? `ID: ${result.profile.studentId}` : "Student ID not assigned";
                }
            }
        });
    }
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
        bindLoginForm();
        bindRegistrationForm();
        bindDashboard();
    }, { once: true });
} else {
    bindLoginForm();
    bindRegistrationForm();
    bindDashboard();
}
