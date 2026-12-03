// Small helpers shared by every page: escaping, dates, toasts, dialogs, forms.
import { locale, tr } from "./i18n.js";

export const TIME_ZONE = "Asia/Bangkok"; // UTC+7, same clock as Phnom Penh.

/** Escape text for safe use inside HTML. */
export function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[c]);
}

/** Today's date as YYYY-MM-DD in the school's time zone. */
export function today(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(date);
}

export function toDate(value) {
  if (!value) return null;
  if (value.toDate) return value.toDate();
  if (value instanceof Date) return value;
  return new Date(value);
}

export function fmtTime(value) {
  const d = toDate(value);
  if (!d) return "";
  return new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, hour: "2-digit", minute: "2-digit", hour12: false }).format(d);
}

export function fmtDate(value) {
  if (!value) return "";
  const d = typeof value === "string" ? new Date(value + "T00:00:00") : toDate(value);
  return new Intl.DateTimeFormat(locale(), { day: "2-digit", month: "short", year: "numeric" }).format(d);
}

export function fmtDateTime(value) {
  const d = toDate(value);
  if (!d) return "";
  return new Intl.DateTimeFormat(locale(), {
    timeZone: TIME_ZONE, day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  }).format(d);
}

/** Minutes since midnight (school time) for a timestamp, or for "HH:MM". */
export function minutesOf(value) {
  if (typeof value === "string") {
    const [h, m] = value.split(":").map(Number);
    return h * 60 + (m || 0);
  }
  const [h, m] = fmtTime(value).split(":").map(Number);
  return h * 60 + m;
}

/** Add days to a YYYY-MM-DD string. */
export function addDays(dateStr, n) {
  const d = new Date(dateStr + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Day of week (0 = Sunday) for a YYYY-MM-DD string. */
export function weekday(dateStr) {
  return new Date(dateStr + "T00:00:00Z").getUTCDay();
}

/** Count working days between two dates (inclusive). */
export function workingDays(from, to, workDays = [1, 2, 3, 4, 5]) {
  if (!from || !to || to < from) return 0;
  let n = 0;
  for (let d = from; d <= to; d = addDays(d, 1)) if (workDays.includes(weekday(d))) n++;
  return n;
}

export function toast(message, kind = "ok") {
  const el = document.createElement("div");
  el.className = `toast ${kind}`;
  el.textContent = message;
  // Inside an open dialog the toast must live in the dialog, or it hides behind it.
  ([...document.querySelectorAll("dialog[open]")].pop() || document.body).append(el);
  setTimeout(() => el.classList.add("show"), 10);
  setTimeout(() => { el.classList.remove("show"); setTimeout(() => el.remove(), 300); }, 3500);
}

/** Show an error from Firebase in plain words. */
export function showError(err) {
  console.error(err);
  const code = err?.code || "";
  const plain = {
    "permission-denied": "You don't have permission to do that.",
    "auth/invalid-credential": "Wrong email or password.",
    "auth/wrong-password": "Wrong email or password.",
    "auth/user-not-found": "No account with that email.",
    "auth/email-already-in-use": "An account with this email already exists. Try signing in.",
    "auth/weak-password": "Password must be at least 6 characters.",
    "auth/popup-closed-by-user": "Sign-in window was closed.",
    "auth/operation-not-allowed": "This sign-in method is not turned on in Firebase yet.",
    "unavailable": "Can't reach the server. Check your internet connection.",
  }[code];
  toast(tr(plain) || err?.message || String(err), "error");
}

/**
 * Open a dialog with the given inner HTML. Resolves with the submitted form's data
 * (as an object) or null if cancelled. `onOpen(dialog)` can wire up extra behaviour.
 */
export function openDialog({ title, body, submitLabel = "Save", wide = false, onOpen, onSubmit }) {
  return new Promise((resolve) => {
    const dlg = document.createElement("dialog");
    if (wide) dlg.classList.add("wide");
    dlg.innerHTML = `
      <form method="dialog" class="dialog-form">
        <header><h2>${esc(title)}</h2><button type="button" class="icon-btn" data-close aria-label="Close">×</button></header>
        <div class="dialog-body">${body}</div>
        <footer>
          <button type="button" class="btn ghost" data-close>Cancel</button>
          ${submitLabel ? `<button type="submit" class="btn primary">${esc(submitLabel)}</button>` : ""}
        </footer>
      </form>`;
    document.body.append(dlg);
    const form = dlg.querySelector("form");
    const done = (value) => { dlg.close(); dlg.remove(); resolve(value); };
    dlg.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => done(null)));
    dlg.addEventListener("cancel", (e) => { e.preventDefault(); done(null); });
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const data = formData(form);
      if (onSubmit) {
        const btn = form.querySelector("button[type=submit]");
        btn.disabled = true;
        try {
          const ok = await onSubmit(data, dlg);
          if (ok === false) { btn.disabled = false; return; }
        } catch (err) {
          showError(err);
          btn.disabled = false;
          return;
        }
      }
      done(data);
    });
    dlg.showModal();
    onOpen?.(dlg);
  });
}

export async function confirmDialog(message, label = "Yes") {
  const r = await openDialog({ title: "Please confirm", body: `<p>${esc(message)}</p>`, submitLabel: label });
  return r !== null;
}

/** Read a form into a plain object. Checkboxes become booleans. */
export function formData(form) {
  const out = {};
  for (const el of form.elements) {
    if (!el.name || el.disabled) continue;
    if (el.type === "checkbox") out[el.name] = el.checked;
    else if (el.type === "radio") { if (el.checked) out[el.name] = el.value; }
    else out[el.name] = el.value.trim();
  }
  return out;
}

/** Split "Math, English; Khmer" into a clean list. */
export function splitList(text) {
  return String(text || "").split(/[,;\n]/).map((s) => s.trim()).filter(Boolean);
}

export function badge(text, kind = "") {
  return `<span class="badge ${esc(kind)}">${esc(text)}</span>`;
}

export function fullName(s) {
  return [s?.firstName, s?.lastName].filter(Boolean).join(" ") || s?.email || "";
}

/** Load SheetJS only when someone imports or exports a spreadsheet. */
let xlsxPromise;
export function loadXlsx() {
  xlsxPromise ??= import("https://cdn.sheetjs.com/xlsx-0.20.3/package/xlsx.mjs");
  return xlsxPromise;
}

export async function downloadXlsx(rows, sheetName, fileName) {
  const XLSX = await loadXlsx();
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  XLSX.writeFile(wb, fileName);
}

/** Several sheets in one file: [{ name, rows }]. */
export async function downloadXlsxSheets(sheets, fileName) {
  const XLSX = await loadXlsx();
  const wb = XLSX.utils.book_new();
  for (const { name, rows } of sheets) XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), name.slice(0, 31));
  XLSX.writeFile(wb, fileName);
}

export async function readXlsx(file) {
  const XLSX = await loadXlsx();
  const wb = XLSX.read(await file.arrayBuffer(), { cellDates: true });
  return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: "", raw: false, dateNF: "yyyy-mm-dd" });
}
