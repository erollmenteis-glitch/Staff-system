import { db } from "../firebase.js";
import { collection, doc, addDoc, setDoc, deleteDoc, serverTimestamp, writeBatch } from "../sdk.js";
import { ctx, refresh } from "../app.js";
import { esc, openDialog, confirmDialog, showError, toast, downloadXlsx, readXlsx, today } from "../ui.js";
import { listJobs, pick } from "../data.js";
import { tr } from "../i18n.js";

// Spreadsheet columns, in order. Lists (responsibilities, qualifications) are one item per line.
const COLS = [
  ["titleEn", "Job title (English)"],
  ["titleKm", "Job title (Khmer)"],
  ["department", "Department"],
  ["reportsTo", "Reports to (job title)"],
  ["summaryEn", "Summary (English)"],
  ["summaryKm", "Summary (Khmer)"],
  ["dutiesEn", "Responsibilities (English)"],
  ["dutiesKm", "Responsibilities (Khmer)"],
  ["qualsEn", "Qualifications (English)"],
  ["qualsKm", "Qualifications (Khmer)"],
];

const lines = (text) => String(text || "").split(/\n+/).map((s) => s.replace(/^[-•*\d.)\s]+/, "").trim()).filter(Boolean);
const list = (items) => (items.length ? `<ul>${items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>` : "");

/** One job description as HTML, in the current language (falls back to English). */
export function jobHtml(j) {
  const duties = lines(pick(j.dutiesEn, j.dutiesKm));
  const quals = lines(pick(j.qualsEn, j.qualsKm));
  return `<div class="jd">
    <h3>${esc(pick(j.titleEn, j.titleKm))}</h3>
    <p class="small muted">${j.department ? `<span>${esc(j.department)}</span>` : ""}${j.reportsTo ? ` · <span>Reports to</span> ${esc(j.reportsTo)}` : ""}</p>
    ${pick(j.summaryEn, j.summaryKm) ? `<p>${esc(pick(j.summaryEn, j.summaryKm))}</p>` : ""}
    ${duties.length ? `<h4>Responsibilities</h4>${list(duties)}` : ""}
    ${quals.length ? `<h4>Qualifications</h4>${list(quals)}` : ""}
  </div>`;
}

export async function render(page) {
  const jobs = await listJobs();
  const depts = [...new Set(jobs.map((j) => j.department || ""))];
  page.innerHTML = `
    <div class="page-head">
      <h1>Job descriptions</h1>
      ${ctx.isHR ? `<div class="row">
        <button class="btn ghost" id="import">Import Excel</button>
        <button class="btn ghost" id="export">Export Excel</button>
        <button class="btn primary" id="add">+ Add job description</button>
      </div>` : ""}
    </div>
    ${jobs.length ? depts.map((d) => `
      <h2>${esc(d || "Other")}</h2>
      ${jobs.filter((j) => (j.department || "") === d).map((j) => `
        <details class="card jd-card">
          <summary><b>${esc(pick(j.titleEn, j.titleKm))}</b>${pick(j.titleEn, j.titleKm) !== j.titleKm && j.titleKm ? ` <span class="muted">${esc(j.titleKm)}</span>` : ""}</summary>
          ${jobHtml(j)}
          <p class="row">
            <button class="btn ghost small" data-print="${esc(j.id)}">Print</button>
            ${ctx.isHR ? `<button class="btn ghost small" data-edit="${esc(j.id)}">Edit</button>` : ""}
          </p>
        </details>`).join("")}`).join("")
      : `<p class="muted">No job descriptions yet.</p>`}`;

  page.querySelector("#add")?.addEventListener("click", () => editJob(null, jobs));
  page.querySelector("#export")?.addEventListener("click", () => exportJobs(jobs).catch(showError));
  page.querySelector("#import")?.addEventListener("click", () => importJobs(jobs));
  for (const b of page.querySelectorAll("[data-edit]")) b.onclick = () => editJob(jobs.find((j) => j.id === b.dataset.edit), jobs);
  for (const b of page.querySelectorAll("[data-print]")) b.onclick = () => printJob(jobs.find((j) => j.id === b.dataset.print));
}

function editJob(j, jobs) {
  const v = (k) => esc(j?.[k] || "");
  const area = (k, label, rows = 4) => `<label class="wide">${label}<textarea name="${k}" rows="${rows}">${v(k)}</textarea></label>`;
  openDialog({
    title: j ? "Edit job description" : "Add job description",
    wide: true,
    body: `
      <div class="form-grid">
        <label>Job title (English)<input name="titleEn" required value="${v("titleEn")}"></label>
        <label>Job title (Khmer)<input name="titleKm" value="${v("titleKm")}"></label>
        <label>Department<input name="department" list="dl-dept" value="${v("department")}"></label>
        <label>Reports to (job title)<input name="reportsTo" list="dl-jobs" value="${v("reportsTo")}"></label>
        ${area("summaryEn", "Summary (English)", 2)}
        ${area("summaryKm", "Summary (Khmer)", 2)}
        ${area("dutiesEn", "Responsibilities (English), one per line")}
        ${area("dutiesKm", "Responsibilities (Khmer), one per line")}
        ${area("qualsEn", "Qualifications (English), one per line", 3)}
        ${area("qualsKm", "Qualifications (Khmer), one per line", 3)}
      </div>
      <datalist id="dl-dept">${ctx.settings.departments.map((d) => `<option value="${esc(d)}">`).join("")}</datalist>
      <datalist id="dl-jobs">${jobs.map((x) => `<option value="${esc(x.titleEn)}">`).join("")}</datalist>
      ${j ? `<p><button type="button" class="btn danger small" id="del">Delete this job description</button></p>` : ""}`,
    onOpen(dlg) {
      dlg.querySelector("#del")?.addEventListener("click", async () => {
        if (!(await confirmDialog("Delete this job description?", "Delete"))) return;
        try { await deleteDoc(doc(db, "jobs", j.id)); dlg.close(); dlg.remove(); toast("Deleted."); refresh(); } catch (err) { showError(err); }
      });
    },
    async onSubmit(data) {
      const rec = Object.fromEntries(COLS.map(([k]) => [k, data[k] || ""]));
      rec.updatedAt = serverTimestamp();
      if (j) await setDoc(doc(db, "jobs", j.id), rec, { merge: true });
      else await addDoc(collection(db, "jobs"), { ...rec, createdAt: serverTimestamp() });
      toast("Saved.");
      refresh();
    },
  });
}

async function exportJobs(jobs) {
  const rows = jobs.map((j) => Object.fromEntries(COLS.map(([k, label]) => [label, j[k] || ""])));
  if (!rows.length) rows.push(Object.fromEntries(COLS.map(([, label]) => [label, ""])));
  await downloadXlsx(rows, "Job descriptions", `job-descriptions-${today()}.xlsx`);
}

function importJobs(existing) {
  openDialog({
    title: "Import job descriptions from Excel",
    submitLabel: "Import",
    body: `<p>Use the same columns as Export Excel. Export once to get a template.</p>
      <p>Rows whose English job title matches an existing one update it. Other rows are added.</p>
      <input type="file" name="file" accept=".xlsx,.xls,.csv" required>`,
    async onSubmit(_, dlg) {
      const sheet = await readXlsx(dlg.querySelector("[name=file]").files[0]);
      const byLabel = Object.fromEntries(COLS.map(([k, label]) => [label.toLowerCase(), k]));
      const recs = sheet.map((row) => {
        const r = {};
        for (const [col, val] of Object.entries(row)) {
          const k = byLabel[col.trim().toLowerCase()];
          if (k) r[k] = String(val ?? "").trim();
        }
        return r;
      }).filter((r) => r.titleEn);
      if (!recs.length) { toast("No rows with an English job title found.", "error"); return false; }
      const batch = writeBatch(db);
      let added = 0, updated = 0;
      for (const r of recs.slice(0, 450)) {
        const match = existing.find((j) => j.titleEn.toLowerCase() === r.titleEn.toLowerCase());
        r.updatedAt = serverTimestamp();
        if (match) { batch.set(doc(db, "jobs", match.id), r, { merge: true }); updated++; }
        else { batch.set(doc(collection(db, "jobs")), { ...r, createdAt: serverTimestamp() }); added++; }
      }
      await batch.commit();
      toast(`Imported: ${added} added, ${updated} updated.`);
      refresh();
    },
  });
}

function printJob(j) {
  const w = window.open("", "_blank");
  if (!w) return toast("Allow pop-ups to print.", "error");
  w.document.write(`<!doctype html><html lang="${document.documentElement.lang}"><head><meta charset="utf-8">
    <title>${esc(pick(j.titleEn, j.titleKm))}</title>
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+Khmer:wght@400;700&display=swap">
    <style>body{font-family:"Noto Sans Khmer",system-ui,sans-serif;max-width:720px;margin:32px auto;padding:0 16px;line-height:1.7}h3{font-size:1.5rem}</style>
    </head><body><p>${esc(ctx.settings.schoolName)}</p>${jobHtml(j)
      .replace("<span>Reports to</span>", esc(tr("Reports to")))
      .replace("<h4>Responsibilities</h4>", `<h4>${esc(tr("Responsibilities"))}</h4>`)
      .replace("<h4>Qualifications</h4>", `<h4>${esc(tr("Qualifications"))}</h4>`)}
    <script>setTimeout(() => print(), 400)<\/script></body></html>`);
  w.document.close();
}
