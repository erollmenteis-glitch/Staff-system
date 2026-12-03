import { db } from "../firebase.js";
import { collection, doc, getDocs, setDoc, deleteDoc, serverTimestamp } from "../sdk.js";
import { ctx, reloadAll, refresh } from "../app.js";
import { esc, formData, showError, toast, splitList, confirmDialog, badge } from "../ui.js";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export async function render(page) {
  const s = ctx.settings;
  const roles = (await getDocs(collection(db, "roles"))).docs.map((d) => ({ email: d.id, ...d.data() }));
  page.innerHTML = `
    <h1>Settings</h1>

    <section class="card">
      <h2>Who can manage the system</h2>
      <ul class="small muted">
        <li>Staff: everyone else who signs in. They see only their own record, attendance and leave.</li>
        <li>HR can manage staff, attendance, leave and announcements.</li>
        <li>Admin can also change these settings.</li>
      </ul>
      <table class="table compact"><thead><tr><th>Email</th><th>Role</th><th></th></tr></thead>
        <tbody>${roles.map((r) => `<tr><td translate="no">${esc(r.email)}</td><td>${badge(r.role, r.role === "admin" ? "info" : "")}</td>
          <td class="actions">${r.email === ctx.email ? `<span class="small muted">you</span>` : `<button class="btn ghost small" data-remove="${esc(r.email)}">Remove</button>`}</td></tr>`).join("")}</tbody>
      </table>
      <form id="role" class="row">
        <input name="email" type="email" required placeholder="email@school.edu">
        <select name="role"><option value="hr">HR</option><option value="admin">Admin</option></select>
        <button class="btn primary">Add</button>
      </form>
    </section>

    <form id="school" class="card">
      <h2>School</h2>
      <div class="form-grid">
        <label class="wide">School name<input name="schoolName" required value="${esc(s.schoolName)}"></label>
        <label>Work starts<input type="time" name="workStart" value="${esc(s.workStart)}"></label>
        <label>Work ends<input type="time" name="workEnd" value="${esc(s.workEnd)}"></label>
        <label>Telegram bot username<input name="telegramBot" placeholder="e.g. MySchoolStaffBot" value="${esc(s.telegramBot || "")}"></label>
        <label>Late after (minutes past start)<input type="number" min="0" name="lateGraceMinutes" value="${esc(s.lateGraceMinutes)}"></label>
      </div>
      <fieldset class="days"><legend>Working days</legend>
        ${DAYS.map((d, i) => `<label class="check"><input type="checkbox" name="wd${i}" ${s.workDays.includes(i) ? "checked" : ""}> ${d}</label>`).join("")}
      </fieldset>
      <label>Departments (comma separated)<textarea name="departments" rows="2">${esc(s.departments.join(", "))}</textarea></label>
      <h3>Leave types</h3>
      <p class="small muted">Days per year for each type. Use 0 for no limit (for example unpaid leave).</p>
      <div id="types">${s.leaveTypes.map((t) => typeRow(t)).join("")}</div>
      <button type="button" class="btn ghost small" id="addType">+ Add leave type</button>
      <p><button class="btn primary">Save settings</button></p>
    </form>`;

  page.querySelector("#addType").onclick = () =>
    page.querySelector("#types").insertAdjacentHTML("beforeend", typeRow({ name: "", days: 0 }));
  page.querySelector("#types").onclick = (e) => { if (e.target.dataset.rmType !== undefined) e.target.closest(".type-row").remove(); };

  page.querySelector("#school").onsubmit = async (e) => {
    e.preventDefault();
    const d = formData(e.target);
    const leaveTypes = [...page.querySelectorAll(".type-row")].map((row) => ({
      name: row.querySelector("[data-n]").value.trim(),
      days: Number(row.querySelector("[data-d]").value || 0),
    })).filter((t) => t.name);
    try {
      await setDoc(doc(db, "settings", "school"), {
        schoolName: d.schoolName,
        workStart: d.workStart || "07:30",
        workEnd: d.workEnd || "17:00",
        lateGraceMinutes: Number(d.lateGraceMinutes || 0),
        workDays: DAYS.map((_, i) => i).filter((i) => d[`wd${i}`]),
        departments: splitList(d.departments),
        telegramBot: (d.telegramBot || "").replace(/^@/, ""),
        leaveTypes,
        updatedAt: serverTimestamp(),
        updatedBy: ctx.email,
      });
      toast("Settings saved.");
      await reloadAll();
    } catch (err) { showError(err); }
  };

  page.querySelector("#role").onsubmit = async (e) => {
    e.preventDefault();
    const { email, role } = formData(e.target);
    try {
      await setDoc(doc(db, "roles", email.toLowerCase()), { role, addedBy: ctx.email, createdAt: serverTimestamp() });
      toast(`${email} is now ${role === "hr" ? "HR" : "an admin"}. They may need to sign out and in again.`);
      refresh();
    } catch (err) { showError(err); }
  };
  page.querySelector("table").onclick = async (e) => {
    const email = e.target.dataset.remove;
    if (!email || !(await confirmDialog(`Remove ${email}'s ${roles.find((r) => r.email === email)?.role} access? They become regular staff.`, "Remove"))) return;
    try { await deleteDoc(doc(db, "roles", email)); toast("Removed."); refresh(); } catch (err) { showError(err); }
  };
}

function typeRow(t) {
  return `<div class="type-row row">
    <input data-n placeholder="Leave type" value="${esc(t.name)}">
    <input data-d type="number" min="0" step="0.5" value="${esc(t.days)}" style="width:6rem"> days
    <button type="button" class="icon-btn" data-rm-type aria-label="Remove">×</button>
  </div>`;
}
