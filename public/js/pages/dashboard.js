import { db } from "../firebase.js";
import { collection, getDocs, query, orderBy, limit } from "../sdk.js";
import { ctx, refresh } from "../app.js";
import { esc, today, fmtTime, fmtDate, fmtDateTime, showError, toast, weekday } from "../ui.js";
import {
  getTodayAttendance, clockIn, clockOut, listStaff, listAttendance, isLate,
  listLeave, leaveOnDate, leaveUsed, leaveQuota,
} from "../data.js";

export async function render(page) {
  const name = ctx.me?.firstName || ctx.user.displayName || "";
  page.innerHTML = `
    <h1>Hello${name ? `, ${esc(name)}` : ""}</h1>
    <p class="muted">${esc(fmtDate(today()))}</p>
    ${ctx.me && !ctx.me.profileLocked ? `<div class="card notice"><b>Please complete your profile.</b> <a href="#/profile">Open my profile →</a></div>` : ""}
    ${ctx.isHR ? `<section class="stats" id="stats"><p class="muted">Loading numbers…</p></section>` : ""}
    <div class="grid-2">
      <section class="card" id="clock"></section>
      <section class="card" id="balance"></section>
    </div>
    <section class="card" id="news"><h2>Announcements</h2><p class="muted">Loading…</p></section>`;

  await Promise.all([
    renderClock(page.querySelector("#clock")),
    renderBalance(page.querySelector("#balance")),
    renderNews(page.querySelector("#news")),
    ctx.isHR ? renderStats(page.querySelector("#stats")) : null,
  ].map((p) => Promise.resolve(p).catch(showError)));
}

async function renderClock(el) {
  if (!ctx.me) {
    el.innerHTML = `<h2>Clock in</h2>
      <p class="muted">Your account is not linked to a staff record yet. Ask HR to add your email.</p>
      <p class="small" translate="no">${esc(ctx.email)}</p>`;
    return;
  }
  const rec = await getTodayAttendance(ctx.me.id);
  const workDay = ctx.settings.workDays.includes(weekday(today()));
  let body;
  if (!rec) {
    body = `<p>You have not clocked in today.${workDay ? "" : " <span class='muted'>(Not a working day.)</span>"}</p>
      <button class="btn primary big" id="in">Clock in</button>`;
  } else if (!rec.clockOut) {
    body = `<p><span>Clocked in at</span> <b>${esc(fmtTime(rec.clockIn))}</b>${isLate(rec) ? ` <span class="badge warn">Late</span>` : ""}.</p>
      <button class="btn primary big" id="out">Clock out</button>`;
  } else {
    body = `<p><span>In</span> <b>${esc(fmtTime(rec.clockIn))}</b> · <span>Out</span> <b>${esc(fmtTime(rec.clockOut))}</b></p><p>Have a good evening.</p>`;
  }
  el.innerHTML = `<h2>Today</h2>${body}<p class="small muted">Work hours ${esc(ctx.settings.workStart)}–${esc(ctx.settings.workEnd)}</p>`;
  el.querySelector("#in")?.addEventListener("click", async (e) => {
    e.target.disabled = true;
    try { await clockIn(ctx.me); toast("Clocked in."); refresh(); } catch (err) { showError(err); e.target.disabled = false; }
  });
  el.querySelector("#out")?.addEventListener("click", async (e) => {
    e.target.disabled = true;
    try { await clockOut(ctx.me); toast("Clocked out."); refresh(); } catch (err) { showError(err); e.target.disabled = false; }
  });
}

async function renderBalance(el) {
  if (!ctx.me) { el.innerHTML = `<h2>Leave balance</h2><p class="muted">Available once HR links your record.</p>`; return; }
  const used = leaveUsed(await listLeave({ email: ctx.email }));
  const rows = ctx.settings.leaveTypes.map((t) => {
    const quota = leaveQuota(ctx.me, t.name);
    const u = used[t.name] || 0;
    return `<tr><td>${esc(t.name)}</td><td>${u}</td><td>${quota ? quota - u : "—"}</td></tr>`;
  }).join("");
  el.innerHTML = `<h2>Leave balance ${esc(today().slice(0, 4))}</h2>
    <table class="table compact"><thead><tr><th>Type</th><th>Used</th><th>Left</th></tr></thead><tbody>${rows}</tbody></table>
    <a class="btn ghost small" href="#/leave">Request leave</a>`;
}

async function renderNews(el) {
  const snap = await getDocs(query(collection(db, "announcements"), orderBy("createdAt", "desc"), limit(3)));
  const items = snap.docs.map((d) => d.data());
  el.innerHTML = `<h2>Announcements</h2>${items.length
    ? items.map((a) => `<article class="news"><h3>${esc(a.title)}</h3><div class="small muted">${esc(fmtDateTime(a.createdAt))} · ${esc(a.authorName || "")}</div><p>${esc(a.body).replace(/\n/g, "<br>")}</p></article>`).join("")
    : `<p class="muted">No announcements yet.</p>`}
    <a class="small" href="#/announcements">All announcements →</a>`;
}

async function renderStats(el) {
  const d = today();
  const [staff, att, onLeave, pending] = await Promise.all([
    listStaff({ activeOnly: true }),
    listAttendance({ from: d, to: d }),
    leaveOnDate(d),
    listLeave({ status: "pending" }),
  ]);
  const teachers = staff.filter((s) => s.type === "teacher").length;
  const late = att.filter(isLate).length;
  const card = (n, label, href = "") =>
    `<a class="stat" ${href ? `href="${href}"` : ""}><b>${n}</b><span>${esc(label)}</span></a>`;
  el.innerHTML = [
    card(staff.length, "Active staff", "#/staff"),
    card(teachers, "Teachers", "#/teachers"),
    card(att.length, "Clocked in today", "#/attendance"),
    card(late, "Late today", "#/attendance"),
    card(onLeave.length, "On leave today", "#/leave"),
    card(pending.length, "Leave to approve", "#/leave"),
  ].join("");
}
