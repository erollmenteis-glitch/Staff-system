import { db } from "../firebase.js";
import {
  collection, doc, getDocs, addDoc, setDoc, updateDoc, deleteDoc, query, where, serverTimestamp, writeBatch,
} from "../sdk.js";
import { ctx, refresh } from "../app.js";
import {
  esc, openDialog, confirmDialog, showError, toast, fullName, badge,
  downloadXlsxSheets, readXlsx, today,
} from "../ui.js";
import { listStaff, pick, notify } from "../data.js";
import { tr, lang } from "../i18n.js";

// Rating scale used for both self-assessment and the manager's score.
export const SCALE = [
  [1, "Poor"],
  [2, "Needs improvement"],
  [3, "Meets expectations"],
  [4, "Exceeds expectations"],
  [5, "Outstanding"],
];
const STATUS = { self: ["Self-assessment", "warn"], review: ["Manager review", "info"], final: ["Final", "ok"] };

// Spreadsheet columns for KPI templates. Headers are written in the current language,
// and both languages are accepted on import.
const TCOLS = [
  ["nameEn", "Template (English)"],
  ["nameKm", "Template (Khmer)"],
  ["appliesTo", "Applies to"],
  ["areaEn", "Area (English)"],
  ["areaKm", "Area (Khmer)"],
  ["indicatorEn", "Indicator (English)"],
  ["indicatorKm", "Indicator (Khmer)"],
  ["weight", "Weight (%)"],
  ["target", "Target"],
];

let tab = "";

/** Weighted result out of 100 from a list of { score } and the items' weights. */
export function totalOf(items, marks) {
  let sum = 0, weights = 0;
  items.forEach((it, i) => {
    const s = Number(marks?.[i]?.score || 0);
    const w = Number(it.weight || 0);
    if (s) { sum += (w * s) / 5; weights += w; }
  });
  return weights ? Math.round((sum / weights) * 1000) / 10 : null;
}

function band(pct) {
  if (pct == null) return "";
  if (pct >= 90) return badge(`${pct}%`, "ok");
  if (pct >= 70) return badge(`${pct}%`, "info");
  if (pct >= 50) return badge(`${pct}%`, "warn");
  return badge(`${pct}%`, "bad");
}

const loadTemplates = async () =>
  (await getDocs(collection(db, "kpiTemplates"))).docs.map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (a.nameEn || "").localeCompare(b.nameEn || ""));

async function loadReviews(email) {
  const q = email ? query(collection(db, "kpiReviews"), where("email", "==", email)) : collection(db, "kpiReviews");
  return (await getDocs(q)).docs.map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.period || "").localeCompare(a.period || "") || (a.name || "").localeCompare(b.name || ""));
}

export async function render(page) {
  tab ||= ctx.isHR ? "reviews" : "mine";
  if (!ctx.isHR) tab = "mine";
  page.innerHTML = `
    <h1>KPI</h1>
    ${ctx.isHR ? `<div class="tabs">
      <button data-tab="reviews" class="${tab === "reviews" ? "on" : ""}">Reviews</button>
      <button data-tab="templates" class="${tab === "templates" ? "on" : ""}">Templates</button>
      <button data-tab="mine" class="${tab === "mine" ? "on" : ""}">My KPI</button>
    </div>` : ""}
    <div id="body"><p class="muted">Loading…</p></div>`;
  page.querySelector(".tabs")?.addEventListener("click", (e) => {
    if (e.target.dataset.tab) { tab = e.target.dataset.tab; render(page); }
  });
  const body = page.querySelector("#body");
  if (tab === "templates") return renderTemplates(body);
  if (tab === "reviews") return renderReviews(body);
  return renderMine(body);
}

/* ---------- Templates ---------- */

async function renderTemplates(body) {
  const templates = await loadTemplates();
  body.innerHTML = `
    <div class="filters"><span class="spacer"></span>
      <button class="btn ghost" id="import">Import Excel</button>
      <button class="btn ghost" id="export">Export Excel</button>
      <button class="btn primary" id="add">+ New template</button>
    </div>
    <div class="table-wrap"><table class="table">
      <thead><tr><th>Template</th><th>Applies to</th><th>Indicators</th><th>Total weight</th><th></th></tr></thead>
      <tbody>${templates.map((t) => {
        const w = (t.items || []).reduce((n, i) => n + Number(i.weight || 0), 0);
        return `<tr><td><b>${esc(pick(t.nameEn, t.nameKm))}</b>${t.nameKm && lang !== "km" ? `<div class="small muted">${esc(t.nameKm)}</div>` : ""}</td>
          <td>${esc(appliesLabel(t.appliesTo))}</td><td>${(t.items || []).length}</td>
          <td>${w === 100 ? w : badge(`${w}`, "warn")}</td>
          <td class="actions"><button class="btn ghost small" data-edit="${esc(t.id)}">Edit</button></td></tr>`;
      }).join("") || `<tr><td colspan="5" class="muted">No templates yet. Add one or import from Excel.</td></tr>`}</tbody>
    </table></div>
    <p class="small muted">Weights in a template should add up to 100. Scores use a 1–5 scale.</p>`;
  body.querySelector("#add").onclick = () => editTemplate(null);
  body.querySelector("#export").onclick = () => exportTemplates(templates).catch(showError);
  body.querySelector("#import").onclick = () => importTemplates(templates);
  for (const b of body.querySelectorAll("[data-edit]")) b.onclick = () => editTemplate(templates.find((t) => t.id === b.dataset.edit));
}

const appliesLabel = (v) => ({ teacher: "Teachers", staff: "Non-teaching staff" }[v] || "Everyone");

function itemRow(it = {}) {
  const v = (k) => esc(it[k] ?? "");
  return `<tr class="kpi-item">
    <td><input data-k="areaEn" value="${v("areaEn")}" placeholder="Area (English)"><input data-k="areaKm" value="${v("areaKm")}" placeholder="Area (Khmer)"></td>
    <td><input data-k="indicatorEn" value="${v("indicatorEn")}" placeholder="Indicator (English)" required><input data-k="indicatorKm" value="${v("indicatorKm")}" placeholder="Indicator (Khmer)"></td>
    <td><input data-k="weight" type="number" min="0" max="100" step="any" value="${v("weight")}" class="num"></td>
    <td><input data-k="target" value="${v("target")}"></td>
    <td><button type="button" class="icon-btn" data-rm aria-label="Remove">×</button></td>
  </tr>`;
}

function editTemplate(t) {
  openDialog({
    title: t ? "Edit KPI template" : "New KPI template",
    wide: true,
    body: `
      <div class="form-grid">
        <label>Template (English)<input name="nameEn" required value="${esc(t?.nameEn || "")}"></label>
        <label>Template (Khmer)<input name="nameKm" value="${esc(t?.nameKm || "")}"></label>
        <label>Applies to<select name="appliesTo">
          ${["all", "teacher", "staff"].map((v) => `<option value="${v}" ${t?.appliesTo === v ? "selected" : ""}>${esc(appliesLabel(v))}</option>`).join("")}
        </select></label>
      </div>
      <div class="table-wrap"><table class="table compact kpi-edit">
        <thead><tr><th>Area</th><th>Indicator</th><th>Weight (%)</th><th>Target</th><th></th></tr></thead>
        <tbody id="items">${(t?.items?.length ? t.items : [{}]).map(itemRow).join("")}</tbody>
      </table></div>
      <p class="row"><button type="button" class="btn ghost small" id="addItem">+ Add indicator</button>
        <span class="small muted" id="wsum"></span></p>
      ${t ? `<p><button type="button" class="btn danger small" id="del">Delete this template</button></p>` : ""}`,
    onOpen(dlg) {
      const tbody = dlg.querySelector("#items");
      const sum = () => {
        const w = [...tbody.querySelectorAll("[data-k=weight]")].reduce((n, i) => n + Number(i.value || 0), 0);
        dlg.querySelector("#wsum").textContent = `${tr("Total weight")}: ${w}`;
      };
      dlg.querySelector("#addItem").onclick = () => { tbody.insertAdjacentHTML("beforeend", itemRow()); sum(); };
      tbody.addEventListener("click", (e) => { if (e.target.closest("[data-rm]")) { e.target.closest("tr").remove(); sum(); } });
      tbody.addEventListener("input", sum);
      sum();
      dlg.querySelector("#del")?.addEventListener("click", async () => {
        if (!(await confirmDialog("Delete this template? Reviews already started keep their own copy.", "Delete"))) return;
        try { await deleteDoc(doc(db, "kpiTemplates", t.id)); dlg.close(); dlg.remove(); toast("Deleted."); refresh(); } catch (err) { showError(err); }
      });
    },
    async onSubmit(data, dlg) {
      const items = [...dlg.querySelectorAll(".kpi-item")].map((tr) => {
        const o = {};
        for (const inp of tr.querySelectorAll("[data-k]")) o[inp.dataset.k] = inp.value.trim();
        o.weight = Number(o.weight || 0);
        return o;
      }).filter((o) => o.indicatorEn || o.indicatorKm);
      if (!items.length) { toast("Add at least one indicator.", "error"); return false; }
      const rec = { nameEn: data.nameEn, nameKm: data.nameKm, appliesTo: data.appliesTo, items, updatedAt: serverTimestamp() };
      if (t) await setDoc(doc(db, "kpiTemplates", t.id), rec);
      else await addDoc(collection(db, "kpiTemplates"), { ...rec, createdAt: serverTimestamp() });
      toast("Saved.");
      refresh();
    },
  });
}

async function exportTemplates(templates) {
  const rows = templates.flatMap((t) => (t.items || []).map((it) => Object.fromEntries(TCOLS.map(([k, label]) => [
    tr(label), ["nameEn", "nameKm", "appliesTo"].includes(k) ? (k === "appliesTo" ? t.appliesTo || "all" : t[k] || "") : it[k] ?? "",
  ]))));
  if (!rows.length) rows.push(Object.fromEntries(TCOLS.map(([, label]) => [tr(label), ""])));
  await downloadXlsxSheets([{ name: tr("KPI templates"), rows }], `kpi-templates-${today()}.xlsx`);
}

function importTemplates(existing) {
  openDialog({
    title: "Import KPI templates from Excel",
    submitLabel: "Import",
    body: `<p>One row per indicator. Rows with the same English template name become one template. Headers can be in English or Khmer.</p>
      <p>A template whose English name already exists is replaced.</p>
      <input type="file" name="file" accept=".xlsx,.xls,.csv" required>`,
    async onSubmit(_, dlg) {
      const sheet = await readXlsx(dlg.querySelector("[name=file]").files[0]);
      const byLabel = {};
      for (const [k, label] of TCOLS) { byLabel[label.toLowerCase()] = k; byLabel[tr(label).toLowerCase()] = k; }
      const groups = new Map();
      for (const row of sheet) {
        const r = {};
        for (const [col, val] of Object.entries(row)) {
          const k = byLabel[col.trim().toLowerCase()];
          if (k) r[k] = String(val ?? "").trim();
        }
        if (!r.nameEn || !(r.indicatorEn || r.indicatorKm)) continue;
        if (!groups.has(r.nameEn)) {
          const applies = /teach|គ្រូ/i.test(r.appliesTo || "") ? "teacher" : /staff|បុគ្គលិក/i.test(r.appliesTo || "") ? "staff" : "all";
          groups.set(r.nameEn, { nameEn: r.nameEn, nameKm: r.nameKm || "", appliesTo: applies, items: [] });
        }
        groups.get(r.nameEn).items.push({
          areaEn: r.areaEn || "", areaKm: r.areaKm || "", indicatorEn: r.indicatorEn || "", indicatorKm: r.indicatorKm || "",
          weight: Number(r.weight || 0), target: r.target || "",
        });
      }
      if (!groups.size) { toast("No rows with a template name and indicator found.", "error"); return false; }
      const batch = writeBatch(db);
      let added = 0, updated = 0;
      for (const g of groups.values()) {
        const match = existing.find((t) => (t.nameEn || "").toLowerCase() === g.nameEn.toLowerCase());
        g.updatedAt = serverTimestamp();
        if (match) { batch.set(doc(db, "kpiTemplates", match.id), g); updated++; }
        else { batch.set(doc(collection(db, "kpiTemplates")), { ...g, createdAt: serverTimestamp() }); added++; }
      }
      await batch.commit();
      toast(`Imported: ${added} added, ${updated} updated.`);
      refresh();
    },
  });
}

/* ---------- Reviews (HR) ---------- */

let periodFilter = "";

async function renderReviews(body) {
  const [reviews, templates] = await Promise.all([loadReviews(), loadTemplates()]);
  const periods = [...new Set(reviews.map((r) => r.period))].sort().reverse();
  if (periodFilter && !periods.includes(periodFilter)) periodFilter = "";
  const rows = reviews.filter((r) => !periodFilter || r.period === periodFilter);
  body.innerHTML = `
    <div class="filters">
      <select id="period"><option value="">All periods</option>${periods.map((p) => `<option ${p === periodFilter ? "selected" : ""}>${esc(p)}</option>`).join("")}</select>
      <span class="spacer"></span>
      <button class="btn ghost" id="export">Export Excel</button>
      <button class="btn primary" id="start" ${templates.length ? "" : "disabled"}>+ Start reviews</button>
    </div>
    ${templates.length ? "" : `<p class="muted">Create a KPI template first (Templates tab).</p>`}
    <div class="table-wrap"><table class="table">
      <thead><tr><th>Name</th><th>Period</th><th>Template</th><th>Status</th><th>Self</th><th>Result</th><th></th></tr></thead>
      <tbody>${rows.map((r) => `<tr>
        <td><b translate="no">${esc(r.name)}</b></td><td>${esc(r.period)}</td><td>${esc(pick(r.templateNameEn, r.templateNameKm))}</td>
        <td>${badge(...STATUS[r.status])}</td><td>${band(r.selfTotal)}</td><td>${band(r.total)}</td>
        <td class="actions"><button class="btn ghost small" data-open="${esc(r.id)}">Open</button></td>
      </tr>`).join("") || `<tr><td colspan="7" class="muted">No reviews yet.</td></tr>`}</tbody>
    </table></div>`;
  body.querySelector("#period").onchange = (e) => { periodFilter = e.target.value; renderReviews(body); };
  body.querySelector("#start").onclick = () => startReviews(templates, periods);
  body.querySelector("#export").onclick = () => exportReviews(rows).catch(showError);
  for (const b of body.querySelectorAll("[data-open]")) b.onclick = () => openReview(rows.find((r) => r.id === b.dataset.open));
}

async function startReviews(templates, periods) {
  const staff = await listStaff({ activeOnly: true });
  openDialog({
    title: "Start KPI reviews",
    submitLabel: "Start",
    wide: true,
    body: `
      <div class="form-grid">
        <label>Template<select name="templateId">${templates.map((t) => `<option value="${esc(t.id)}">${esc(pick(t.nameEn, t.nameKm))}</option>`).join("")}</select></label>
        <label>Period<input name="period" required list="dl-periods" placeholder="e.g. 2026-2027 Term 1"></label>
        <label class="check wide"><input type="checkbox" name="selfFirst" checked> Staff do a self-assessment first</label>
      </div>
      <datalist id="dl-periods">${periods.map((p) => `<option value="${esc(p)}">`).join("")}</datalist>
      <h3>Who</h3>
      <p class="row"><button type="button" class="btn ghost small" id="all">Select all</button><button type="button" class="btn ghost small" id="none">Select none</button></p>
      <div class="pick-list">${staff.map((s) => `<label class="check"><input type="checkbox" data-staff="${esc(s.id)}" data-type="${esc(s.type)}">
        <span translate="no">${esc(fullName(s))}</span> <span class="small muted">${esc(s.position || "")}</span></label>`).join("")}</div>`,
    onOpen(dlg) {
      const sel = dlg.querySelector("[name=templateId]");
      const boxes = [...dlg.querySelectorAll("[data-staff]")];
      const match = () => {
        const t = templates.find((x) => x.id === sel.value);
        for (const b of boxes) b.checked = !t?.appliesTo || t.appliesTo === "all" || t.appliesTo === b.dataset.type;
      };
      sel.onchange = match;
      match();
      dlg.querySelector("#all").onclick = () => boxes.forEach((b) => (b.checked = true));
      dlg.querySelector("#none").onclick = () => boxes.forEach((b) => (b.checked = false));
    },
    async onSubmit(data, dlg) {
      const t = templates.find((x) => x.id === data.templateId);
      const ids = [...dlg.querySelectorAll("[data-staff]:checked")].map((b) => b.dataset.staff);
      if (!ids.length) { toast("Choose at least one person.", "error"); return false; }
      const existing = await loadReviews();
      const batch = writeBatch(db);
      const created = [];
      for (const id of ids) {
        const s = staff.find((x) => x.id === id);
        if (existing.some((r) => r.staffId === id && r.templateId === t.id && r.period === data.period)) continue;
        const ref = doc(collection(db, "kpiReviews"));
        batch.set(ref, {
          staffId: s.id, email: s.email || "", name: fullName(s), templateId: t.id,
          templateNameEn: t.nameEn || "", templateNameKm: t.nameKm || "", period: data.period,
          items: t.items || [], self: [], scores: [], status: data.selfFirst ? "self" : "review",
          selfTotal: null, total: null, createdAt: serverTimestamp(), createdBy: ctx.email,
        });
        created.push(ref.id);
      }
      await batch.commit();
      if (data.selfFirst) created.forEach((id) => notify("kpi_self", id));
      toast(`${created.length} reviews started.`);
      refresh();
    },
  });
}

async function exportReviews(rows) {
  const L = (s) => tr(s);
  const summary = rows.map((r) => ({
    [L("Name")]: r.name, [L("Period")]: r.period, [L("Template")]: pick(r.templateNameEn, r.templateNameKm),
    [L("Status")]: L(STATUS[r.status][0]), [L("Self")]: r.selfTotal ?? "", [L("Result")]: r.total ?? "", [L("Comment")]: r.comment || "",
  }));
  const detail = rows.flatMap((r) => (r.items || []).map((it, i) => ({
    [L("Name")]: r.name, [L("Period")]: r.period,
    [L("Area (English)")]: it.areaEn || "", [L("Area (Khmer)")]: it.areaKm || "",
    [L("Indicator (English)")]: it.indicatorEn || "", [L("Indicator (Khmer)")]: it.indicatorKm || "",
    [L("Weight (%)")]: it.weight, [L("Target")]: it.target || "",
    [L("Self score")]: r.self?.[i]?.score ?? "", [L("Self note")]: r.self?.[i]?.note || "",
    [L("Score")]: r.scores?.[i]?.score ?? "", [L("Manager comment")]: r.scores?.[i]?.note || "",
  })));
  await downloadXlsxSheets([{ name: L("Summary"), rows: summary.length ? summary : [{}] }, { name: L("Details"), rows: detail.length ? detail : [{}] }],
    `kpi-results-${periodFilter || today()}.xlsx`);
}

/* ---------- One review ---------- */

function scoreSelect(name, value, enabled) {
  return `<select data-score="${name}" ${enabled ? "" : "disabled"}><option value="">—</option>${SCALE.map(([n, label]) =>
    `<option value="${n}" ${Number(value) === n ? "selected" : ""}>${n} · ${esc(tr(label))}</option>`).join("")}</select>`;
}

export function openReview(r) {
  const mine = r.email === ctx.email;
  const canSelf = mine && r.status === "self";
  const canScore = ctx.isHR && r.status !== "final";
  const other = (en, km) => (lang === "km" ? (km && en ? en : "") : km);
  const body = `
    <p><b translate="no">${esc(r.name)}</b> · ${esc(r.period)} · ${esc(pick(r.templateNameEn, r.templateNameKm))} · ${badge(...STATUS[r.status])}</p>
    <div class="table-wrap"><table class="table compact kpi-review">
      <thead><tr><th>Indicator</th><th>Weight (%)</th><th>Target</th><th>Self</th><th>Score</th></tr></thead>
      <tbody>${(r.items || []).map((it, i) => `<tr>
        <td>${it.areaEn || it.areaKm ? `<div class="small muted">${esc(pick(it.areaEn, it.areaKm))}</div>` : ""}
          <div>${esc(pick(it.indicatorEn, it.indicatorKm))}</div>
          ${other(it.indicatorEn, it.indicatorKm) ? `<div class="small muted">${esc(other(it.indicatorEn, it.indicatorKm))}</div>` : ""}</td>
        <td>${esc(it.weight)}</td><td>${esc(it.target || "")}</td>
        <td>${scoreSelect(`self-${i}`, r.self?.[i]?.score, canSelf)}
          <input data-note="self-${i}" value="${esc(r.self?.[i]?.note || "")}" placeholder="Note" ${canSelf ? "" : "disabled"}></td>
        <td>${ctx.isHR || r.status === "final" ? `${scoreSelect(`mgr-${i}`, r.scores?.[i]?.score, canScore)}
          <input data-note="mgr-${i}" value="${esc(r.scores?.[i]?.note || "")}" placeholder="Comment" ${canScore ? "" : "disabled"}>` : `<span class="muted">—</span>`}</td>
      </tr>`).join("")}</tbody>
    </table></div>
    <p class="row"><span>Self</span> <b id="selfTot">${band(r.selfTotal) || "—"}</b> · <span>Result</span> <b id="mgrTot">${ctx.isHR || r.status === "final" ? band(r.total) || "—" : "—"}</b></p>
    ${ctx.isHR || r.status === "final" ? `<label>Overall comment<textarea name="comment" rows="2" ${canScore ? "" : "disabled"}>${esc(r.comment || "")}</textarea></label>` : ""}
    <p class="row">
      ${canSelf ? `<button type="button" class="btn ghost" data-act="saveSelf">Save draft</button>
        <button type="button" class="btn primary" data-act="submitSelf">Submit self-assessment</button>` : ""}
      ${canScore ? `<button type="button" class="btn ghost" data-act="saveMgr">Save</button>
        <button type="button" class="btn primary" data-act="final">Finalize</button>` : ""}
      ${ctx.isHR && r.status === "final" ? `<button type="button" class="btn ghost" data-act="reopen">Reopen</button>` : ""}
      ${ctx.isHR && r.status === "self" ? `<button type="button" class="btn ghost" data-act="skipSelf">Skip self-assessment</button>` : ""}
      ${ctx.isHR ? `<button type="button" class="btn danger small" data-act="delete">Delete</button>` : ""}
    </p>`;

  openDialog({
    title: "KPI review",
    wide: true,
    submitLabel: "",
    body,
    onOpen(dlg) {
      const marks = (prefix) => (r.items || []).map((_, i) => ({
        score: Number(dlg.querySelector(`[data-score="${prefix}-${i}"]`)?.value || 0) || null,
        note: dlg.querySelector(`[data-note="${prefix}-${i}"]`)?.value.trim() || "",
      }));
      dlg.addEventListener("change", () => {
        dlg.querySelector("#selfTot").innerHTML = band(totalOf(r.items, marks("self"))) || "—";
        if (ctx.isHR) dlg.querySelector("#mgrTot").innerHTML = band(totalOf(r.items, marks("mgr"))) || "—";
      });
      const close = () => { dlg.close(); dlg.remove(); refresh(); };
      dlg.addEventListener("click", async (e) => {
        const act = e.target.dataset.act;
        if (!act) return;
        const ref = doc(db, "kpiReviews", r.id);
        try {
          if (act === "saveSelf" || act === "submitSelf") {
            const self = marks("self");
            if (act === "submitSelf" && self.some((m) => !m.score)) { toast("Give a score for every indicator.", "error"); return; }
            await updateDoc(ref, { self, selfTotal: totalOf(r.items, self), ...(act === "submitSelf" ? { status: "review", selfSubmittedAt: serverTimestamp() } : {}) });
            if (act === "submitSelf") notify("kpi_submitted", r.id);
            toast(act === "submitSelf" ? "Sent to your manager." : "Saved.");
          } else if (act === "saveMgr" || act === "final") {
            const scores = marks("mgr");
            if (act === "final" && scores.some((m) => !m.score)) { toast("Give a score for every indicator.", "error"); return; }
            const upd = { scores, total: totalOf(r.items, scores), comment: dlg.querySelector("[name=comment]")?.value.trim() || "", reviewer: ctx.email };
            if (act === "final") Object.assign(upd, { status: "final", finalAt: serverTimestamp() });
            await updateDoc(ref, upd);
            if (act === "final") notify("kpi_final", r.id);
            toast("Saved.");
          } else if (act === "reopen") {
            await updateDoc(ref, { status: "review" });
          } else if (act === "skipSelf") {
            await updateDoc(ref, { status: "review" });
          } else if (act === "delete") {
            if (!(await confirmDialog("Delete this review?", "Delete"))) return;
            await deleteDoc(ref);
            toast("Deleted.");
          }
          close();
        } catch (err) { showError(err); }
      });
    },
  });
}

/* ---------- My KPI ---------- */

async function renderMine(body) {
  if (!ctx.me) { body.innerHTML = `<p class="muted">Your account is not linked to a staff record yet. Ask HR to add your email.</p>`; return; }
  const rows = await loadReviews(ctx.email);
  body.innerHTML = `
    <div class="table-wrap"><table class="table">
      <thead><tr><th>Period</th><th>Template</th><th>Status</th><th>Self</th><th>Result</th><th></th></tr></thead>
      <tbody>${rows.map((r) => `<tr>
        <td>${esc(r.period)}</td><td>${esc(pick(r.templateNameEn, r.templateNameKm))}</td><td>${badge(...STATUS[r.status])}</td>
        <td>${band(r.selfTotal)}</td><td>${r.status === "final" ? band(r.total) : "—"}</td>
        <td class="actions"><button class="btn ${r.status === "self" ? "primary" : "ghost"} small" data-open="${esc(r.id)}">${r.status === "self" ? "Assess myself" : "Open"}</button></td>
      </tr>`).join("") || `<tr><td colspan="6" class="muted">No KPI reviews yet.</td></tr>`}</tbody>
    </table></div>`;
  for (const b of body.querySelectorAll("[data-open]")) b.onclick = () => openReview(rows.find((r) => r.id === b.dataset.open));
}

