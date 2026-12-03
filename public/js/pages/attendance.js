import { db } from "../firebase.js";
import { doc, setDoc, deleteDoc, Timestamp, serverTimestamp } from "../sdk.js";
import { ctx, refresh } from "../app.js";
import {
  esc, today, fmtTime, fmtDate, toDate, badge, openDialog, showError, toast, fullName,
  addDays, weekday, workingDays, downloadXlsx,
} from "../ui.js";
import { listStaff, listAttendance, isLate, listLeave, attendanceId } from "../data.js";

let tab = "daily";
let day = today();
let month = today().slice(0, 7);

export async function render(page) {
  if (!ctx.isHR) tab = "mine";
  const tabs = ctx.isHR
    ? `<div class="tabs">
        <button data-tab="daily" class="${tab === "daily" ? "on" : ""}">Daily</button>
        <button data-tab="monthly" class="${tab === "monthly" ? "on" : ""}">Monthly report</button>
        <button data-tab="mine" class="${tab === "mine" ? "on" : ""}">My attendance</button>
      </div>` : "";
  page.innerHTML = `<h1>Attendance</h1>${tabs}<div id="body"><p class="muted">Loading…</p></div>`;
  page.querySelector(".tabs")?.addEventListener("click", (e) => {
    if (e.target.dataset.tab) { tab = e.target.dataset.tab; render(page); }
  });
  const body = page.querySelector("#body");
  if (tab === "daily") await renderDaily(body);
  else if (tab === "monthly") await renderMonthly(body);
  else await renderMine(body);
}

const hours = (r) => (r.clockIn && r.clockOut ? ((toDate(r.clockOut) - toDate(r.clockIn)) / 36e5).toFixed(1) : "");
const monthRange = (m) => [`${m}-01`, addDays(`${m}-01`, 31).slice(0, 7) + "-01"].map((d, i) => (i ? addDays(d, -1) : d));

function statusOf(rec, leave, date) {
  if (leave) return ["On leave", "info"];
  if (rec?.clockIn) return isLate(rec) ? ["Late", "warn"] : ["Present", "ok"];
  if (!ctx.settings.workDays.includes(weekday(date))) return ["Day off", "muted"];
  if (date === today()) return ["Not in yet", "muted"];
  return date < today() ? ["Absent", "bad"] : ["", ""];
}

async function renderMine(body) {
  if (!ctx.me) { body.innerHTML = `<p class="muted">Your account is not linked to a staff record yet. Ask HR to add your email.</p>`; return; }
  const [from, to] = monthRange(month);
  const [recs, leave] = await Promise.all([
    listAttendance({ from, to, email: ctx.email }),
    listLeave({ email: ctx.email }),
  ]);
  const approved = leave.filter((l) => l.status === "approved");
  const rows = [];
  for (let d = to; d >= from; d = addDays(d, -1)) {
    if (d > today()) continue;
    const r = recs.find((x) => x.date === d);
    const lv = approved.find((l) => l.from <= d && l.to >= d);
    const [st, kind] = statusOf(r, lv, d);
    if (st === "Day off" && !r) continue;
    rows.push({ d, r, st, kind, lv });
  }
  const count = (s) => rows.filter((x) => x.st === s).length;
  body.innerHTML = `
    <div class="filters"><label>Month <input type="month" id="m" value="${esc(month)}"></label></div>
    <section class="stats">
      <div class="stat"><b>${count("Present") + count("Late")}</b><span>Days present</span></div>
      <div class="stat"><b>${count("Late")}</b><span>Late</span></div>
      <div class="stat"><b>${count("On leave")}</b><span>On leave</span></div>
      <div class="stat"><b>${count("Absent")}</b><span>Absent</span></div>
    </section>
    <div class="table-wrap"><table class="table">
      <thead><tr><th>Date</th><th>In</th><th>Out</th><th>Hours</th><th>Status</th><th>Note</th></tr></thead>
      <tbody>${rows.map(({ d, r, st, kind, lv }) => `<tr>
        <td>${esc(fmtDate(d))}</td><td>${esc(fmtTime(r?.clockIn))}</td><td>${esc(fmtTime(r?.clockOut))}</td>
        <td>${esc(r ? hours(r) : "")}</td><td>${st ? badge(st, kind) : ""}</td><td>${esc(r?.note || lv?.type || "")}</td>
      </tr>`).join("") || `<tr><td colspan="6" class="muted">Nothing this month.</td></tr>`}</tbody>
    </table></div>`;
  body.querySelector("#m").onchange = (e) => { month = e.target.value || month; renderMine(body); };
}

async function renderDaily(body) {
  const [staff, recs, leave] = await Promise.all([
    listStaff({ activeOnly: true }),
    listAttendance({ from: day, to: day }),
    listLeave({ status: "approved" }),
  ]);
  const rows = staff.map((s) => {
    const r = recs.find((x) => x.staffId === s.id);
    const lv = leave.find((l) => l.staffId === s.id && l.from <= day && l.to >= day);
    const [st, kind] = statusOf(r, lv, day);
    return { s, r, lv, st, kind };
  });
  const count = (s) => rows.filter((x) => x.st === s).length;
  body.innerHTML = `
    <div class="filters">
      <button class="btn ghost small" id="prev">◀</button>
      <input type="date" id="d" value="${esc(day)}">
      <button class="btn ghost small" id="next">▶</button>
      <button class="btn ghost small" id="today">Today</button>
      <span class="spacer"></span>
      <button class="btn ghost" id="export">Export Excel</button>
    </div>
    <section class="stats">
      <div class="stat"><b>${count("Present")}</b><span>On time</span></div>
      <div class="stat"><b>${count("Late")}</b><span>Late</span></div>
      <div class="stat"><b>${count("On leave")}</b><span>On leave</span></div>
      <div class="stat"><b>${count("Absent") + count("Not in yet")}</b><span>${day === today() ? "Not in yet" : "Absent"}</span></div>
    </section>
    <div class="table-wrap"><table class="table" id="list">
      <thead><tr><th>Name</th><th>Department</th><th>In</th><th>Out</th><th>Hours</th><th>Status</th><th>Note</th><th></th></tr></thead>
      <tbody>${rows.map(({ s, r, lv, st, kind }) => `<tr>
        <td><b>${esc(fullName(s))}</b><div class="small muted">${esc(s.position || "")}</div></td>
        <td>${esc(s.department)}</td>
        <td>${esc(fmtTime(r?.clockIn))}</td><td>${esc(fmtTime(r?.clockOut))}</td><td>${esc(r ? hours(r) : "")}</td>
        <td>${st ? badge(st, kind) : ""}</td>
        <td>${esc(r?.note || lv?.type || "")}${r?.source === "hr" ? ` <span class="small muted">(edited by HR)</span>` : ""}</td>
        <td class="actions"><button class="btn ghost small" data-edit="${esc(s.id)}">Edit</button></td>
      </tr>`).join("") || `<tr><td colspan="8" class="muted">No active staff yet. Add them on the Staff page.</td></tr>`}</tbody>
    </table></div>`;

  const go = (d) => { day = d; renderDaily(body); };
  body.querySelector("#d").onchange = (e) => e.target.value && go(e.target.value);
  body.querySelector("#prev").onclick = () => go(addDays(day, -1));
  body.querySelector("#next").onclick = () => go(addDays(day, 1));
  body.querySelector("#today").onclick = () => go(today());
  body.querySelector("#list").onclick = (e) => {
    const id = e.target.dataset.edit;
    if (!id) return;
    const row = rows.find((x) => x.s.id === id);
    editRecord(row.s, row.r);
  };
  body.querySelector("#export").onclick = () => downloadXlsx(rows.map(({ s, r, st, lv }) => ({
    Date: day, "Staff ID": s.staffCode || "", Name: fullName(s), Department: s.department || "",
    In: fmtTime(r?.clockIn), Out: fmtTime(r?.clockOut), Hours: r ? hours(r) : "", Status: st, Note: r?.note || lv?.type || "",
  })), "Attendance", `attendance-${day}.xlsx`).catch(showError);
}

/** HR fixes or adds a record by hand (forgot to clock in, phone problem…). */
function editRecord(s, r) {
  const t = (v) => (v ? fmtTime(v) : "");
  openDialog({
    title: `${fullName(s)} · ${fmtDate(day)}`,
    body: `
      <div class="form-grid">
        <label>Clock in<input type="time" name="in" value="${esc(t(r?.clockIn))}"></label>
        <label>Clock out<input type="time" name="out" value="${esc(t(r?.clockOut))}"></label>
        <label class="wide">Note<input name="note" value="${esc(r?.note || "")}" placeholder="e.g. Forgot to clock in, confirmed by principal"></label>
      </div>
      ${r ? `<p><button type="button" class="btn danger small" id="del">Remove this record</button></p>` : ""}`,
    onOpen(dlg) {
      dlg.querySelector("#del")?.addEventListener("click", async () => {
        try {
          await deleteDoc(doc(db, "attendance", attendanceId(s.id, day)));
          dlg.close(); dlg.remove(); toast("Removed."); refresh();
        } catch (err) { showError(err); }
      });
    },
    async onSubmit(data) {
      if (!data.in) { toast("Clock-in time is needed.", "error"); return false; }
      // Times are typed in school time (UTC+7).
      const at = (hhmm) => Timestamp.fromDate(new Date(`${day}T${hhmm}:00+07:00`));
      const rec = {
        staffId: s.id, email: s.email || "", name: fullName(s), date: day,
        clockIn: at(data.in), source: "hr", note: data.note, editedBy: ctx.email, editedAt: serverTimestamp(),
      };
      if (data.out) rec.clockOut = at(data.out);
      await setDoc(doc(db, "attendance", attendanceId(s.id, day)), rec);
      toast("Saved.");
      refresh();
    },
  });
}

async function renderMonthly(body) {
  const [from, to] = monthRange(month);
  const until = to < today() ? to : today();
  const [staff, recs, leave] = await Promise.all([
    listStaff({ activeOnly: true }),
    listAttendance({ from, to }),
    listLeave({ status: "approved" }),
  ]);
  const workDaysSoFar = until >= from ? workingDays(from, until, ctx.settings.workDays) : 0;
  const rows = staff.map((s) => {
    const mine = recs.filter((r) => r.staffId === s.id);
    const lv = leave.filter((l) => l.staffId === s.id);
    let leaveDays = 0, absent = 0;
    for (let d = from; d <= until; d = addDays(d, 1)) {
      if (!ctx.settings.workDays.includes(weekday(d))) continue;
      const onLeave = lv.some((l) => l.from <= d && l.to >= d);
      if (onLeave) leaveDays++;
      else if (!mine.some((r) => r.date === d) && d < today()) absent++;
    }
    const totalHours = mine.reduce((n, r) => n + Number(hours(r) || 0), 0);
    return { s, present: mine.length, late: mine.filter(isLate).length, leaveDays, absent, totalHours: totalHours.toFixed(1) };
  });
  body.innerHTML = `
    <div class="filters">
      <label>Month <input type="month" id="m" value="${esc(month)}"></label>
      <span class="muted small">${workDaysSoFar} working days so far</span>
      <span class="spacer"></span>
      <button class="btn ghost" id="export">Export Excel</button>
    </div>
    <div class="table-wrap"><table class="table">
      <thead><tr><th>Name</th><th>Department</th><th>Present</th><th>Late</th><th>Leave days</th><th>Absent</th><th>Hours</th></tr></thead>
      <tbody>${rows.map((x) => `<tr>
        <td><b>${esc(fullName(x.s))}</b></td><td>${esc(x.s.department)}</td>
        <td>${x.present}</td><td>${x.late ? badge(x.late, "warn") : 0}</td><td>${x.leaveDays}</td>
        <td>${x.absent ? badge(x.absent, "bad") : 0}</td><td>${x.totalHours}</td>
      </tr>`).join("") || `<tr><td colspan="7" class="muted">No active staff.</td></tr>`}</tbody>
    </table></div>
    <p class="small muted">Absent = a working day with no clock-in and no approved leave. Public holidays are not counted yet.</p>`;
  body.querySelector("#m").onchange = (e) => { month = e.target.value || month; renderMonthly(body); };
  body.querySelector("#export").onclick = () => downloadXlsx(rows.map((x) => ({
    Month: month, "Staff ID": x.s.staffCode || "", Name: fullName(x.s), Department: x.s.department || "",
    Present: x.present, Late: x.late, "Leave days": x.leaveDays, Absent: x.absent, Hours: Number(x.totalHours),
  })), "Monthly", `attendance-${month}.xlsx`).catch(showError);
}
