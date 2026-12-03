import "./i18n.js"; // must load first so Khmer text is swapped in as pages draw
import { langButton } from "./i18n.js";
import { auth, db, analyticsReady, usingEmulator } from "./firebase.js";
import { onAuthStateChanged, signOut, doc, getDoc, collection, query, where, getDocs } from "./sdk.js";
import { esc, showError } from "./ui.js";
import { renderAuth, renderVerify, renderSetup } from "./pages/auth.js";

// Defaults used until an admin saves their own values in Settings.
// GUESS: leave quotas follow Cambodian labour law for annual leave (18 days);
// the rest are placeholders the school should adjust.
export const DEFAULT_SETTINGS = {
  schoolName: "My School",
  workStart: "07:30",
  workEnd: "17:00",
  lateGraceMinutes: 10,
  workDays: [1, 2, 3, 4, 5],
  departments: ["Kindergarten", "Primary", "Secondary", "Administration", "Finance", "Support"],
  leaveTypes: [
    { name: "Annual leave", days: 18 },
    { name: "Sick leave", days: 7 },
    { name: "Personal leave", days: 3 },
    { name: "Maternity leave", days: 90 },
    { name: "Unpaid leave", days: 0 },
  ],
};

/** Everything a page needs to know about who is using the app. */
export const ctx = {
  user: null,
  email: "",
  role: "staff",
  isHR: false,
  isAdmin: false,
  me: null, // this person's staff record, if HR has added one with their email
  settings: { ...DEFAULT_SETTINGS },
};

const ROUTES = {
  dashboard: { label: "Dashboard", icon: "◧", load: () => import("./pages/dashboard.js") },
  attendance: { label: "Attendance", icon: "◷", load: () => import("./pages/attendance.js") },
  leave: { label: "Leave", icon: "✈", load: () => import("./pages/leave.js") },
  staff: { label: "Staff", icon: "☰", hr: true, load: () => import("./pages/staff.js") },
  teachers: { label: "Teachers", icon: "✎", hr: true, load: () => import("./pages/teachers.js") },
  kpi: { label: "KPI", icon: "★", load: () => import("./pages/kpi.js") },
  jobs: { label: "Job descriptions", icon: "▤", load: () => import("./pages/jobs.js") },
  orgchart: { label: "Org chart", icon: "⌘", load: () => import("./pages/orgchart.js") },
  announcements: { label: "Announcements", icon: "✉", load: () => import("./pages/announcements.js") },
  profile: { label: "My profile", icon: "☺", load: () => import("./pages/profile.js") },
  settings: { label: "Settings", icon: "⚙", admin: true, load: () => import("./pages/settings.js") },
};

const root = document.getElementById("app");

analyticsReady.catch(() => {});

onAuthStateChanged(auth, async (user) => {
  ctx.user = user;
  if (!user) return renderAuth(root);
  // Email/password accounts must confirm their email first; Google accounts are already verified.
  if (!user.emailVerified && !usingEmulator) return renderVerify(root, user);
  try {
    await loadContext(user);
  } catch (err) {
    showError(err);
    root.innerHTML = `<div class="center-card"><h1>Could not load your account</h1><p>${esc(err.message)}</p>
      <button class="btn" id="out">Sign out</button></div>`;
    root.querySelector("#out").onclick = () => signOut(auth);
    return;
  }
  if (ctx.needsSetup) {
    return renderSetup(root, async () => { await loadContext(user); renderShell(); route(); });
  }
  renderShell();
  route();
});

export async function loadContext(user) {
  ctx.email = (user.email || "").toLowerCase();
  const [setupSnap, roleSnap, settingsSnap, meSnap] = await Promise.all([
    getDoc(doc(db, "config", "setup")),
    getDoc(doc(db, "roles", ctx.email)),
    getDoc(doc(db, "settings", "school")),
    getDocs(query(collection(db, "staff"), where("email", "==", ctx.email))),
  ]);
  ctx.needsSetup = !setupSnap.exists();
  ctx.role = roleSnap.exists() ? roleSnap.data().role : "staff";
  ctx.isAdmin = ctx.role === "admin";
  ctx.isHR = ctx.isAdmin || ctx.role === "hr";
  ctx.settings = { ...DEFAULT_SETTINGS, ...(settingsSnap.exists() ? settingsSnap.data() : {}) };
  ctx.me = meSnap.empty ? null : { id: meSnap.docs[0].id, ...meSnap.docs[0].data() };
}

function allowed(r) {
  if (r.admin) return ctx.isAdmin;
  if (r.hr) return ctx.isHR;
  return true;
}

function renderShell() {
  const nav = Object.entries(ROUTES)
    .filter(([, r]) => allowed(r))
    .map(([key, r]) => `<a href="#/${key}" data-route="${key}"><span class="nav-icon">${r.icon}</span>${esc(r.label)}</a>`)
    .join("");
  const roleLabel = { admin: "Admin", hr: "HR", staff: "Staff" }[ctx.role] || ctx.role;
  root.innerHTML = `
    <div class="shell">
      <aside class="sidebar">
        <div class="brand">${esc(ctx.settings.schoolName)}<small>Staff system</small></div>
        <nav>${nav}</nav>
        <div class="who">
          <div class="who-name">${esc(ctx.me ? `${ctx.me.firstName} ${ctx.me.lastName}` : ctx.user.displayName || ctx.email)}</div>
          <div class="muted small"><span translate="no">${esc(ctx.email)}</span> · <span>${esc(roleLabel)}</span></div>
          <div class="row"><button class="btn ghost small" id="signout">Sign out</button>${langButton()}</div>
        </div>
      </aside>
      <header class="topbar">
        <button class="icon-btn" id="menu" aria-label="Menu">☰</button>
        <span class="spacer">${esc(ctx.settings.schoolName)}</span>${langButton()}
      </header>
      <main id="page"></main>
    </div>`;
  root.querySelector("#signout").onclick = () => signOut(auth);
  root.querySelector("#menu").onclick = () => root.querySelector(".shell").classList.toggle("nav-open");
  root.querySelector("nav").addEventListener("click", () => root.querySelector(".shell").classList.remove("nav-open"));
}

let routeToken = 0;
async function route() {
  if (!ctx.user || ctx.needsSetup || !document.getElementById("page")) return;
  const [name, ...params] = location.hash.replace(/^#\/?/, "").split("/");
  const key = ROUTES[name] && allowed(ROUTES[name]) ? name : "dashboard";
  document.querySelectorAll("nav a").forEach((a) => a.classList.toggle("active", a.dataset.route === key));
  const page = document.getElementById("page");
  page.innerHTML = `<p class="muted">Loading…</p>`;
  const token = ++routeToken;
  try {
    const mod = await ROUTES[key].load();
    if (token !== routeToken) return;
    document.title = `${ROUTES[key].label} · ${ctx.settings.schoolName}`;
    await mod.render(page, params.map(decodeURIComponent));
  } catch (err) {
    if (token !== routeToken) return;
    showError(err);
    page.innerHTML = `<div class="card"><h2>Something went wrong</h2><p>${esc(err.message)}</p></div>`;
  }
}

/** Re-render the current page (after a save, for example). */
export function refresh() { route(); }

/** Reload role, settings and the user's own record, then redraw everything. */
export async function reloadAll() {
  await loadContext(ctx.user);
  renderShell();
  route();
}

window.addEventListener("hashchange", route);
