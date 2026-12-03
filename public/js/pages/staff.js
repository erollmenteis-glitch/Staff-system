import { db } from "../firebase.js";
import { collection, doc, addDoc, setDoc, deleteDoc, serverTimestamp, writeBatch } from "../sdk.js";
import { ctx, refresh, reloadAll } from "../app.js";
import {
  esc, openDialog, confirmDialog, showError, toast, splitList, badge, fullName, fmtDate,
  downloadXlsx, readXlsx, today,
} from "../ui.js";
import { listStaff, listJobs, publishOrgChart, pick } from "../data.js";

// Every field on a staff record, in form order. `list` fields are stored as arrays.
export const FIELDS = [
  { key: "staffCode", label: "Staff ID", section: "Basic", placeholder: "e.g. T-001" },
  { key: "firstName", label: "First name", required: true },
  { key: "lastName", label: "Last name", required: true },
  { key: "localName", label: "Name in Khmer / Thai" },
  { key: "gender", label: "Gender", options: ["", "Female", "Male", "Other"] },
  { key: "dob", label: "Date of birth", type: "date" },
  { key: "nationality", label: "Nationality" },
  { key: "email", label: "Email (used to sign in)", type: "email" },
  { key: "phone", label: "Phone", type: "tel" },
  { key: "address", label: "Address", wide: true },
  { key: "type", label: "Staff type", options: ["teacher", "staff"], section: "Job", required: true },
  { key: "position", label: "Position", placeholder: "e.g. English teacher, Accountant" },
  { key: "jobId", label: "Job description", dynamic: "jobs", noExport: true },
  { key: "managerId", label: "Reports to", dynamic: "staff", noExport: true },
  { key: "department", label: "Department", datalist: "departments" },
  { key: "employmentType", label: "Employment", options: ["Full-time", "Part-time", "Contract", "Volunteer"] },
  { key: "startDate", label: "Start date", type: "date" },
  { key: "endDate", label: "End date", type: "date" },
  { key: "status", label: "Status", options: ["active", "inactive", "resigned"] },
  { key: "subjects", label: "Subjects taught", list: true, section: "Teaching", teacher: true, placeholder: "Math, English" },
  { key: "classes", label: "Classes / grades", list: true, teacher: true, placeholder: "Grade 3A, Grade 4B" },
  { key: "homeroom", label: "Homeroom class", teacher: true },
  { key: "teachingHours", label: "Teaching hours per week", type: "number", teacher: true },
  { key: "qualification", label: "Qualification", teacher: true, placeholder: "e.g. BA English, TEFL" },
  { key: "emergencyName", label: "Emergency contact", section: "Other" },
  { key: "emergencyPhone", label: "Emergency phone", type: "tel" },
  { key: "notes", label: "Notes", textarea: true, wide: true },
];

let filters = { q: "", type: "", dept: "", status: "active" };

export async function render(page) {
  const staff = await listStaff();
  page.innerHTML = `
    <div class="page-head">
      <h1>Staff</h1>
      <div class="row">
        <button class="btn ghost" id="import">Import Excel</button>
        <button class="btn ghost" id="export">Export Excel</button>
        <button class="btn primary" id="add">+ Add staff</button>
      </div>
    </div>
    <div class="filters">
      <input type="search" id="q" placeholder="Search name, ID, email, position…" value="${esc(filters.q)}">
      <select id="type"><option value="">All types</option><option value="teacher">Teachers</option><option value="staff">Non-teaching staff</option></select>
      <select id="dept"><option value="">All departments</option>${ctx.settings.departments.map((d) => `<option>${esc(d)}</option>`).join("")}</select>
      <select id="status"><option value="">Any status</option><option value="active">Active</option><option value="inactive">Inactive</option><option value="resigned">Resigned</option></select>
    </div>
    <div class="table-wrap"><table class="table" id="list"></table></div>
    <p class="small muted" id="count"></p>`;

  const $ = (s) => page.querySelector(s);
  $("#type").value = filters.type;
  $("#dept").value = filters.dept;
  $("#status").value = filters.status;

  const draw = () => {
    const q = filters.q.toLowerCase();
    const rows = staff.filter((s) =>
      (!filters.type || s.type === filters.type) &&
      (!filters.dept || s.department === filters.dept) &&
      (!filters.status || (s.status || "active") === filters.status) &&
      (!q || [s.staffCode, s.firstName, s.lastName, s.localName, s.email, s.position, s.phone].join(" ").toLowerCase().includes(q)));
    $("#list").innerHTML = `
      <thead><tr><th>ID</th><th>Name</th><th>Type</th><th>Position</th><th>Department</th><th>Phone</th><th>Status</th><th></th></tr></thead>
      <tbody>${rows.map((s) => `
        <tr>
          <td>${esc(s.staffCode)}</td>
          <td><b>${esc(fullName(s))}</b>${s.localName ? `<div class="small muted">${esc(s.localName)}</div>` : ""}<div class="small muted">${esc(s.email)}</div></td>
          <td>${badge(s.type === "teacher" ? "Teacher" : "Staff", s.type === "teacher" ? "info" : "")}</td>
          <td>${esc(s.position)}</td>
          <td>${esc(s.department)}</td>
          <td>${esc(s.phone)}</td>
          <td>${badge(s.status || "active", (s.status || "active") === "active" ? "ok" : "muted")}</td>
          <td class="actions"><button class="btn ghost small" data-edit="${esc(s.id)}">Edit</button></td>
        </tr>`).join("") || `<tr><td colspan="8" class="muted">No staff match.</td></tr>`}</tbody>`;
    $("#count").textContent = `${rows.length} of ${staff.length} records`;
  };
  draw();

  $("#q").oninput = (e) => { filters.q = e.target.value; draw(); };
  for (const [id, key] of [["type", "type"], ["dept", "dept"], ["status", "status"]]) {
    $(`#${id}`).onchange = (e) => { filters[key] = e.target.value; draw(); };
  }
  $("#add").onclick = () => editStaff(null);
  $("#list").onclick = (e) => {
    const id = e.target.dataset.edit;
    if (id) editStaff(staff.find((s) => s.id === id));
  };
  $("#export").onclick = () => exportStaff(staff).catch(showError);
  $("#import").onclick = () => importStaff(staff);
}

function fieldHtml(f, value, lists = {}) {
  const v = f.list ? (value || []).join(", ") : value ?? "";
  const attrs = `name="${f.key}" ${f.required ? "required" : ""} ${f.placeholder ? `placeholder="${esc(f.placeholder)}"` : ""}`;
  let input;
  if (f.dynamic) {
    const opts = (lists[f.dynamic] || []).map((o) => `<option value="${esc(o.id)}" ${o.id === v ? "selected" : ""}>${esc(o.label)}</option>`);
    input = `<select ${attrs}><option value="">—</option>${opts.join("")}</select>`;
  } else if (f.options) {
    input = `<select ${attrs}>${f.options.map((o) => `<option value="${esc(o)}" ${o === v ? "selected" : ""}>${esc(o || "—")}</option>`).join("")}</select>`;
  } else if (f.textarea) {
    input = `<textarea ${attrs} rows="3">${esc(v)}</textarea>`;
  } else {
    input = `<input type="${f.type || "text"}" ${attrs} value="${esc(v)}" ${f.datalist ? `list="dl-${f.datalist}"` : ""}>`;
  }
  return `<label class="${f.wide ? "wide" : ""} ${f.teacher ? "teacher-only" : ""}">${esc(f.label)}${input}</label>`;
}

export function staffForm(s = {}, lists = {}) {
  let html = "";
  let section = "";
  for (const f of FIELDS) {
    if (f.section && f.section !== section) {
      if (section) html += `</div>`;
      section = f.section;
      html += `<h3 class="${f.section === "Teaching" ? "teacher-only" : ""}">${esc(section)}</h3><div class="form-grid">`;
    }
    html += fieldHtml(f, s[f.key] ?? (f.key === "status" ? "active" : f.key === "type" ? "teacher" : undefined), lists);
  }
  html += `</div><datalist id="dl-departments">${ctx.settings.departments.map((d) => `<option value="${esc(d)}">`).join("")}</datalist>`;
  return html;
}

/** Turn form or spreadsheet values into a clean record for the database. */
export function cleanRecord(data) {
  const out = {};
  for (const f of FIELDS) {
    let v = data[f.key];
    if (v === undefined) continue;
    if (f.list) v = Array.isArray(v) ? v : splitList(v);
    else if (f.type === "number") v = v === "" ? null : Number(v);
    else v = String(v ?? "").trim();
    if (f.key === "email") v = v.toLowerCase();
    if (f.key === "type") v = String(v).toLowerCase().startsWith("t") ? "teacher" : "staff";
    if (f.key === "status") v = (v || "active").toLowerCase();
    out[f.key] = v;
  }
  return out;
}

export async function editStaff(s) {
  const isNew = !s;
  const [jobs, everyone] = await Promise.all([listJobs(), listStaff()]);
  const lists = {
    jobs: jobs.map((j) => ({ id: j.id, label: pick(j.titleEn, j.titleKm) })),
    staff: everyone.filter((x) => x.id !== s?.id && (x.status || "active") === "active")
      .map((x) => ({ id: x.id, label: `${fullName(x)}${x.position ? ` · ${x.position}` : ""}` })),
  };
  openDialog({
    title: isNew ? "Add staff" : `Edit ${fullName(s)}`,
    wide: true,
    body: staffForm(s || {}, lists) + `
      <label class="check"><input type="checkbox" name="canEditProfile" ${s?.profileLocked ? "" : "checked"}> Employee can fill in / edit their own profile</label>` +
      (isNew ? "" : `<p><button type="button" class="btn danger small" id="del">Delete this record</button></p>`),
    onOpen(dlg) {
      const typeSel = dlg.querySelector("[name=type]");
      const sync = () => dlg.querySelectorAll(".teacher-only").forEach((el) => (el.hidden = typeSel.value !== "teacher"));
      typeSel.onchange = sync;
      sync();
      dlg.querySelector("#del")?.addEventListener("click", async () => {
        if (!(await confirmDialog(`Delete ${fullName(s)}? Attendance and leave history stay, but the person loses access. Consider setting status to "resigned" instead.`, "Delete"))) return;
        try {
          await deleteDoc(doc(db, "staff", s.id));
          dlg.close(); dlg.remove();
          toast("Deleted.");
          refresh();
        } catch (err) { showError(err); }
      });
    },
    async onSubmit(data) {
      const rec = cleanRecord(data);
      rec.profileLocked = !data.canEditProfile;
      if (rec.email) {
        const all = await listStaff();
        const dup = all.find((x) => x.email === rec.email && x.id !== s?.id);
        if (dup) { toast(`${rec.email} is already used by ${fullName(dup)}.`, "error"); return false; }
      }
      rec.updatedAt = serverTimestamp();
      if (isNew) {
        rec.createdAt = serverTimestamp();
        await addDoc(collection(db, "staff"), rec);
      } else {
        await setDoc(doc(db, "staff", s.id), rec, { merge: true });
      }
      toast("Saved.");
      publishOrgChart().catch(console.error);
      if (rec.email === ctx.email) await reloadAll(); else refresh();
    },
  });
}

async function exportStaff(staff) {
  const cols = FIELDS.filter((f) => !f.noExport);
  const rows = staff.map((s) => Object.fromEntries(cols.map((f) => [f.label, f.list ? (s[f.key] || []).join(", ") : s[f.key] ?? ""])));
  if (!rows.length) rows.push(Object.fromEntries(cols.map((f) => [f.label, ""])));
  await downloadXlsx(rows, "Staff", `staff-${today()}.xlsx`);
}

function importStaff(existing) {
  openDialog({
    title: "Import staff from Excel",
    submitLabel: "Import",
    body: `
      <p>Use the same columns as Export Excel. Export once to get a template.</p>
      <p>Rows whose Staff ID or Email matches an existing record update it. Other rows are added.</p>
      <input type="file" name="file" accept=".xlsx,.xls,.csv" required>
      <div id="preview" class="small muted"></div>`,
    async onSubmit(_, dlg) {
      const file = dlg.querySelector("[name=file]").files[0];
      const sheet = await readXlsx(file);
      const byLabel = Object.fromEntries(FIELDS.map((f) => [f.label.toLowerCase(), f.key]));
      const records = sheet.map((row) => {
        const data = {};
        for (const [col, val] of Object.entries(row)) {
          const key = byLabel[col.trim().toLowerCase()] || FIELDS.find((f) => f.key.toLowerCase() === col.trim().toLowerCase())?.key;
          if (key) data[key] = val;
        }
        return cleanRecord(data);
      }).filter((r) => r.firstName || r.lastName);
      if (!records.length) { toast("No rows with a first or last name found.", "error"); return false; }

      let added = 0, updated = 0;
      // Firestore batches hold up to 500 writes.
      for (let i = 0; i < records.length; i += 400) {
        const batch = writeBatch(db);
        for (const rec of records.slice(i, i + 400)) {
          const match = existing.find((s) => (rec.staffCode && s.staffCode === rec.staffCode) || (rec.email && s.email === rec.email));
          rec.updatedAt = serverTimestamp();
          if (match) { batch.set(doc(db, "staff", match.id), rec, { merge: true }); updated++; }
          else {
            rec.createdAt = serverTimestamp();
            rec.status ||= "active";
            rec.type ||= "staff";
            batch.set(doc(collection(db, "staff")), rec);
            added++;
          }
        }
        await batch.commit();
      }
      toast(`Imported: ${added} added, ${updated} updated.`);
      refresh();
    },
  });
}
