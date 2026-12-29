import "./firebase/firebase-core.js";
import { signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/12.18.0/firebase-auth.js";

const $ = id => document.getElementById(id);
const auth = window.QSA?.Firebase?.auth;
const login = $("adminLogin");
const status = $("adminStatus");
const workspace = $("adminWorkspace");
const records = $("adminRecords");
let availableCollections = [];
let role = "";

const themeButton = document.querySelector(".admin-theme");
function syncTheme() {
  const dark = document.documentElement.dataset.theme === "dark";
  themeButton?.setAttribute("aria-pressed", String(dark));
  themeButton?.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
  if (themeButton) themeButton.textContent = dark ? "☼" : "☾";
}
themeButton?.addEventListener("click", () => {
  const theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem("qsa-theme", theme); localStorage.setItem("theme", theme); } catch (error) { setStatus("Theme changed for this page, but browser storage could not save your preference.", "error"); }
  syncTheme();
});
syncTheme();

function setStatus(message, state = "") { status.textContent = message; status.dataset.state = state; }
async function api(path, options = {}) {
  const user = auth?.currentUser;
  if (!user) throw new Error("Sign in again to continue.");
  const token = await user.getIdToken();
  const response = await fetch("/api/admin" + path, {
    ...options,
    headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token, ...(options.headers || {}) }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || "The protected admin request failed.");
    error.status = response.status;
    throw error;
  }
  return data;
}
function showRecords(items) {
  records.textContent = "";
  if (!items.length) {
    const empty = document.createElement("p");
    empty.className = "qsa-empty";
    empty.textContent = "No records are published in this content area.";
    records.appendChild(empty);
    return;
  }
  items.forEach(item => {
    const card = document.createElement("article");
    card.className = "admin-record";
    const id = document.createElement("strong");
    id.textContent = item.id;
    const data = document.createElement("pre");
    data.textContent = JSON.stringify(item, null, 2);
    const edit = document.createElement("button");
    edit.type = "button";
    edit.className = "qsa-button";
    edit.textContent = "Load into editor";
    edit.addEventListener("click", () => {
      $("contentId").value = item.id;
      const editable = { ...item };
      delete editable.id; delete editable.createdBy; delete editable.createdAt; delete editable.updatedAt; delete editable.teacherUid; delete editable.teacherName;
      $("contentJson").value = JSON.stringify(editable, null, 2);
      $("deleteContent").hidden = role !== "admin";
      $("contentJson").focus();
    });
    card.append(id, data, edit);
    records.appendChild(card);
  });
}
async function loadConfig() {
  const data = await api("/config");
  role = data.role;
  availableCollections = data.collections || [];
  $("adminRole").textContent = "Verified role: " + role;
  const select = $("adminCollection");
  select.textContent = "";
  availableCollections.forEach(name => {
    const option = document.createElement("option");
    option.value = name; option.textContent = name;
    select.appendChild(option);
  });
  $("loadStudents").hidden = !data.studentDirectoryAvailable;
  workspace.hidden = false;
  $("adminLogout").hidden = false;
  login.querySelector('button[type="submit"]').hidden = true;
  setStatus("Signed in. Server verified your " + role + " role.", "success");
}
async function loadCollection() {
  try {
    const data = await api("/content/" + encodeURIComponent($("adminCollection").value));
    $("recordsTitle").textContent = "Records · " + $("adminCollection").value;
    showRecords(data.items || []);
    setStatus(data.limited ? "Showing the first 100 records." : "Records loaded.", "success");
  } catch (error) { setStatus(error.message, "error"); }
}
login.addEventListener("submit", async event => {
  event.preventDefault();
  if (!auth) { setStatus("Firebase sign-in is not available on this page origin.", "error"); return; }
  setStatus("Signing in and checking server authorization…");
  try {
    await signInWithEmailAndPassword(auth, $("adminEmail").value.trim(), $("adminPassword").value);
    await loadConfig();
  } catch (error) {
    workspace.hidden = true;
    const message = error.status === 503 ? error.message : error.code === "auth/invalid-credential" ? "The email or password is incorrect." : error.message || "The sign-in could not be completed.";
    setStatus(message, "error");
  } finally { $("adminPassword").value = ""; }
});
$("adminLogout").addEventListener("click", async () => {
  if (auth) await signOut(auth);
  role = ""; workspace.hidden = true; $("adminLogout").hidden = true; login.querySelector('button[type="submit"]').hidden = false;
  setStatus("You are signed out.");
});
$("loadCollection").addEventListener("click", loadCollection);
$("adminCollection").addEventListener("change", () => { $("contentId").value = ""; $("deleteContent").hidden = true; });
$("loadStudents").addEventListener("click", async () => {
  try {
    const data = await api("/students");
    records.textContent = "";
    $("recordsTitle").textContent = "Student directory · admin only";
    if (!data.students.length) { showRecords([]); return; }
    data.students.forEach(student => {
      const card = document.createElement("article");
      card.className = "admin-record";
      const info = document.createElement("pre");
      info.textContent = JSON.stringify(student, null, 2);
      const toggle = document.createElement("button");
      toggle.type = "button"; toggle.className = "qsa-button";
      toggle.textContent = student.active === false ? "Enable account" : "Disable account";
      toggle.addEventListener("click", async () => {
        if (!window.confirm((student.active === false ? "Enable" : "Disable") + " this student's Firebase account?")) return;
        try { await api("/students/" + encodeURIComponent(student.uid || student.id), { method: "PATCH", body: JSON.stringify({ active: student.active === false }) }); setStatus("Student access updated.", "success"); $("loadStudents").click(); }
        catch (error) { setStatus(error.message, "error"); }
      });
      card.append(info, toggle); records.appendChild(card);
    });
    setStatus(data.limited ? "Showing the first 100 students." : "Student directory loaded.", "success");
  } catch (error) { setStatus(error.message, "error"); }
});
$("saveContent").addEventListener("click", async () => {
  let body;
  try { body = JSON.parse($("contentJson").value); } catch { setStatus("Enter a valid JSON object.", "error"); return; }
  const id = $("contentId").value.trim();
  const collection = encodeURIComponent($("adminCollection").value);
  try {
    const data = id
      ? await api("/content/" + collection + "/" + encodeURIComponent(id), { method: "PATCH", body: JSON.stringify(body) })
      : await api("/content/" + collection, { method: "POST", body: JSON.stringify(body) });
    $("contentId").value = data.id || id; setStatus("Record saved by the protected API.", "success"); await loadCollection();
  } catch (error) { setStatus(error.message, "error"); }
});
$("deleteContent").addEventListener("click", async () => {
  const id = $("contentId").value.trim();
  if (!id || !window.confirm("Permanently delete this content record?")) return;
  try {
    await api("/content/" + encodeURIComponent($("adminCollection").value) + "/" + encodeURIComponent(id), { method: "DELETE" });
    $("contentId").value = ""; $("contentJson").value = ""; $("deleteContent").hidden = true;
    setStatus("Record deleted.", "success"); await loadCollection();
  } catch (error) { setStatus(error.message, "error"); }
});
fetch("/api/health").then(response => response.ok ? response.json() : Promise.reject()).then(data => {
  setStatus(data.adminConfigured ? "Protected service is configured. Sign in with an authorized academy account." : "Protected admin service is not configured. See server/README.md for the required Firebase Admin setup.");
}).catch(() => setStatus("The QSA API is not reachable on this site origin."));
