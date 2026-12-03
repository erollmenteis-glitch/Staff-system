import { esc, fullName, badge, downloadXlsx, today, showError } from "../ui.js";
import { listStaff } from "../data.js";
import { editStaff } from "./staff.js";

let subject = "";

export async function render(page) {
  const teachers = (await listStaff({ activeOnly: true })).filter((s) => s.type === "teacher");
  const subjects = [...new Set(teachers.flatMap((t) => t.subjects || []))].sort();
  const bySubject = subjects.map((sub) => [sub, teachers.filter((t) => (t.subjects || []).includes(sub)).length]);
  const totalHours = teachers.reduce((n, t) => n + Number(t.teachingHours || 0), 0);

  page.innerHTML = `
    <div class="page-head">
      <h1>Teachers</h1>
      <div class="row"><button class="btn ghost" id="export">Export Excel</button></div>
    </div>
    <section class="stats">
      <div class="stat"><b>${teachers.length}</b><span>Active teachers</span></div>
      <div class="stat"><b>${subjects.length}</b><span>Subjects</span></div>
      <div class="stat"><b>${totalHours}</b><span>Teaching hours / week</span></div>
    </section>
    <div class="chips">
      <button class="chip ${subject ? "" : "on"}" data-sub="">All</button>
      ${bySubject.map(([s, n]) => `<button class="chip ${s === subject ? "on" : ""}" data-sub="${esc(s)}">${esc(s)} <small>${n}</small></button>`).join("")}
    </div>
    <div class="table-wrap"><table class="table" id="list"></table></div>
    <p class="small muted">Add teachers and change their subjects on the Staff page, or click Edit here.</p>`;

  const draw = () => {
    const rows = teachers.filter((t) => !subject || (t.subjects || []).includes(subject));
    page.querySelector("#list").innerHTML = `
      <thead><tr><th>Name</th><th>Subjects</th><th>Classes</th><th>Homeroom</th><th>Hours/wk</th><th>Qualification</th><th></th></tr></thead>
      <tbody>${rows.map((t) => `<tr>
        <td><b>${esc(fullName(t))}</b><div class="small muted">${esc(t.position || "")}</div></td>
        <td>${(t.subjects || []).map((s) => badge(s, "info")).join(" ")}</td>
        <td>${esc((t.classes || []).join(", "))}</td>
        <td>${esc(t.homeroom)}</td>
        <td>${esc(t.teachingHours ?? "")}</td>
        <td>${esc(t.qualification)}</td>
        <td class="actions"><button class="btn ghost small" data-edit="${esc(t.id)}">Edit</button></td>
      </tr>`).join("") || `<tr><td colspan="7" class="muted">No teachers yet.</td></tr>`}</tbody>`;
  };
  draw();

  page.querySelector(".chips").onclick = (e) => {
    const b = e.target.closest("[data-sub]");
    if (!b) return;
    subject = b.dataset.sub;
    page.querySelectorAll(".chip").forEach((c) => c.classList.toggle("on", c === b));
    draw();
  };
  page.querySelector("#list").onclick = (e) => {
    const id = e.target.dataset.edit;
    if (id) editStaff(teachers.find((t) => t.id === id));
  };
  page.querySelector("#export").onclick = () => downloadXlsx(teachers.map((t) => ({
    "Staff ID": t.staffCode || "", Name: fullName(t), Email: t.email || "", Phone: t.phone || "",
    Subjects: (t.subjects || []).join(", "), Classes: (t.classes || []).join(", "),
    Homeroom: t.homeroom || "", "Hours/week": t.teachingHours ?? "", Qualification: t.qualification || "",
  })), "Teachers", `teachers-${today()}.xlsx`).catch(showError);
}
