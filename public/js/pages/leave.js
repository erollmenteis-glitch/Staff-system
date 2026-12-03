import { db } from "../firebase.js";
import { collection, doc, addDoc, updateDoc, deleteDoc, serverTimestamp } from "../sdk.js";
import { ctx, refresh } from "../app.js";
import {
  esc, today, fmtDate, fmtDateTime, badge, openDialog, confirmDialog, showError, toast, fullName,
  workingDays, downloadXlsx,
} from "../ui.js";
import { listLeave, listStaff, leaveUsed, leaveQuota, notify } from "../data.js";

let tab = "";
const STATUS_KIND = { pending: "warn", approved: "ok", rejected: "bad" };

export async function render(page) {
  tab ||= ctx.isHR ? "pending" : "mine";
  const tabs = ctx.isHR
    ? `<div class="tabs">
        <button data-tab="pending" class="${tab === "pending" ? "on" : ""}">To approve</button>
        <button data-tab="all" class="${tab === "all" ? "on" : ""}">All requests</button>
        <button data-tab="mine" class="${tab === "mine" ? "on" : ""}">My leave</button>
      </div>` : "";
  page.innerHTML = `
    <div class="page-head">
      <h1>Leave</h1>
      <div class="row">
        ${ctx.isHR ? `<button class="btn ghost" id="record">Record leave for staff</button>` : ""}
        ${ctx.me ? `<button class="btn primary" id="request">+ Request leave</button>` : ""}
      </div>
    </div>${tabs}<div id="body"><p class="muted">Loading…</p></div>`;
  page.querySelector(".tabs")?.addEventListener("click", (e) => {
    if (e.target.dataset.tab) { tab = e.target.dataset.tab; render(page); }
  });
  page.querySelector("#request")?.addEventListener("click", () => requestLeave(ctx.me));
  page.querySelector("#record")?.addEventListener("click", recordForStaff);

  const body = page.querySelector("#body");
  if (tab === "mine") return renderMine(body);
  const rows = await listLeave(tab === "pending" ? { status: "pending" } : {});
  body.innerHTML = `
    ${tab === "all" ? `<div class="filters"><span class="spacer"></span><button class="btn ghost" id="export">Export Excel</button></div>` : ""}
    ${table(rows, { who: true, review: true })}`;
  body.querySelector("#export")?.addEventListener("click", () => downloadXlsx(rows.map((r) => ({
    Name: r.name, Email: r.email, Type: r.type, From: r.from, To: r.to, Days: r.days, Reason: r.reason || "",
    Status: r.status, "Reviewed by": r.reviewedBy || "", "Review note": r.reviewNote || "",
  })), "Leave", `leave-${today()}.xlsx`).catch(showError));
  wireActions(body, rows);
}

function table(rows, { who = false, review = false, cancel = false } = {}) {
  if (!rows.length) return `<p class="muted">Nothing here.</p>`;
  return `<div class="table-wrap"><table class="table">
    <thead><tr>${who ? "<th>Name</th>" : ""}<th>Type</th><th>Dates</th><th>Days</th><th>Reason</th><th>Status</th><th></th></tr></thead>
    <tbody>${rows.map((r) => `<tr>
      ${who ? `<td><b>${esc(r.name)}</b></td>` : ""}
      <td>${esc(r.type)}</td>
      <td>${esc(fmtDate(r.from))}${r.to !== r.from ? ` – ${esc(fmtDate(r.to))}` : ""}</td>
      <td>${esc(r.days)}</td>
      <td>${esc(r.reason)}</td>
      <td>${badge(r.status, STATUS_KIND[r.status])}
        ${r.reviewedBy ? `<div class="small muted">${esc(r.reviewedBy)} · ${esc(fmtDateTime(r.reviewedAt))}</div>` : ""}
        ${r.reviewNote ? `<div class="small">${esc(r.reviewNote)}</div>` : ""}</td>
      <td class="actions">
        ${review && r.status === "pending" ? `<button class="btn primary small" data-approve="${esc(r.id)}">Approve</button>
          <button class="btn ghost small" data-reject="${esc(r.id)}">Reject</button>` : ""}
        ${review && r.status !== "pending" ? `<button class="btn ghost small" data-reopen="${esc(r.id)}">Change</button>` : ""}
        ${cancel && r.status === "pending" ? `<button class="btn ghost small" data-cancel="${esc(r.id)}">Cancel</button>` : ""}
      </td>
    </tr>`).join("")}</tbody></table></div>`;
}

function wireActions(el, rows) {
  el.addEventListener("click", async (e) => {
    const { approve, reject, reopen, cancel } = e.target.dataset;
    const id = approve || reject || reopen || cancel;
    if (!id) return;
    const r = rows.find((x) => x.id === id);
    try {
      if (cancel) {
        if (!(await confirmDialog("Cancel this leave request?", "Cancel request"))) return;
        await deleteDoc(doc(db, "leave", id));
        toast("Request cancelled.");
        return refresh();
      }
      const status = approve ? "approved" : reject ? "rejected" : null;
      const result = await openDialog({
        title: `${status ? (approve ? "Approve" : "Reject") : "Change"} leave for ${r.name}`,
        submitLabel: status ? (approve ? "Approve" : "Reject") : "Save",
        body: `<p>${esc(r.type)}, ${esc(fmtDate(r.from))} – ${esc(fmtDate(r.to))} (${esc(r.days)} days)</p>
          ${status ? "" : `<label>Status<select name="status">${["pending", "approved", "rejected"].map((s) => `<option ${s === r.status ? "selected" : ""}>${s}</option>`).join("")}</select></label>`}
          <label>Note to staff (optional)<input name="note" value="${esc(r.reviewNote || "")}"></label>`,
      });
      if (!result) return;
      await updateDoc(doc(db, "leave", id), {
        status: status || result.status,
        reviewNote: result.note,
        reviewedBy: ctx.email,
        reviewedAt: serverTimestamp(),
      });
      notify("leave_decision", id);
      toast("Saved.");
      refresh();
    } catch (err) { showError(err); }
  });
}

async function renderMine(body) {
  if (!ctx.me) { body.innerHTML = `<p class="muted">Your account is not linked to a staff record yet. Ask HR to add your email.</p>`; return; }
  const rows = await listLeave({ email: ctx.email });
  const used = leaveUsed(rows);
  body.innerHTML = `
    <section class="stats">${ctx.settings.leaveTypes.map((t) => {
      const q = leaveQuota(ctx.me, t.name);
      const u = used[t.name] || 0;
      return `<div class="stat"><b>${q ? `${q - u}<small>/${q}</small>` : u}</b><span>${esc(t.name)} ${q ? "left" : "used"}</span></div>`;
    }).join("")}</section>
    <h2>My requests</h2>
    ${table(rows, { cancel: true })}`;
  wireActions(body, rows);
}

function leaveForm(staffPicker = "") {
  const types = ctx.settings.leaveTypes.map((t) => `<option>${esc(t.name)}</option>`).join("");
  return `
    ${staffPicker}
    <div class="form-grid">
      <label>Leave type<select name="type" required>${types}</select></label>
      <label class="check"><input type="checkbox" name="halfDay"> Half day</label>
      <label>From<input type="date" name="from" required value="${today()}"></label>
      <label>To<input type="date" name="to" required value="${today()}"></label>
      <label class="wide">Reason<textarea name="reason" rows="2"></textarea></label>
    </div>
    <p class="small muted" id="days"></p>`;
}

function wireDays(dlg) {
  const f = dlg.querySelector("form");
  const upd = () => {
    const from = f.from.value, to = f.to.value;
    if (f.halfDay.checked) f.to.value = from;
    const n = f.halfDay.checked ? 0.5 : workingDays(from, f.to.value, ctx.settings.workDays);
    dlg.querySelector("#days").textContent = to < from ? "End date is before start date." : `${n} working day(s)`;
  };
  f.addEventListener("input", upd);
  upd();
}

function buildLeave(staff, data) {
  const days = data.halfDay ? 0.5 : workingDays(data.from, data.halfDay ? data.from : data.to, ctx.settings.workDays);
  return {
    staffId: staff.id, email: staff.email || "", name: fullName(staff),
    type: data.type, from: data.from, to: data.halfDay ? data.from : data.to, halfDay: !!data.halfDay,
    days, reason: data.reason, status: "pending", createdAt: serverTimestamp(), createdBy: ctx.email,
  };
}

function requestLeave(staff) {
  openDialog({
    title: "Request leave",
    submitLabel: "Send request",
    body: leaveForm(),
    onOpen: wireDays,
    async onSubmit(data) {
      if (data.to < data.from && !data.halfDay) { toast("End date is before start date.", "error"); return false; }
      const rec = buildLeave(staff, data);
      if (!rec.days) { toast("Those dates have no working days.", "error"); return false; }
      const quota = leaveQuota(staff, rec.type);
      const used = leaveUsed(await listLeave({ email: staff.email }))[rec.type] || 0;
      if (quota && used + rec.days > quota &&
          !(await confirmDialog(`This is more than your remaining ${rec.type} (${quota - used} days). Send anyway?`, "Send anyway"))) return false;
      const ref = await addDoc(collection(db, "leave"), rec);
      notify("leave_request", ref.id);
      toast("Request sent to HR.");
      refresh();
    },
  });
}

async function recordForStaff() {
  const staff = await listStaff({ activeOnly: true });
  openDialog({
    title: "Record leave for a staff member",
    submitLabel: "Save as approved",
    body: leaveForm(`<label>Staff member<select name="staffId" required>
      ${staff.map((s) => `<option value="${esc(s.id)}">${esc(fullName(s))}</option>`).join("")}</select></label>`),
    onOpen: wireDays,
    async onSubmit(data) {
      const s = staff.find((x) => x.id === data.staffId);
      const rec = buildLeave(s, data);
      Object.assign(rec, { status: "approved", reviewedBy: ctx.email, reviewedAt: serverTimestamp() });
      const ref = await addDoc(collection(db, "leave"), rec);
      notify("leave_decision", ref.id);
      toast("Leave recorded.");
      refresh();
    },
  });
}
