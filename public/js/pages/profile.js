import { ctx } from "../app.js";
import { esc, fmtDate, badge, fullName } from "../ui.js";
import { FIELDS } from "./staff.js";

export async function render(page) {
  const me = ctx.me;
  if (!me) {
    page.innerHTML = `<h1>My profile</h1><div class="card">
      <p>Signed in as <b>${esc(ctx.email)}</b>.</p>
      <p class="muted">There is no staff record with this email yet. Ask HR to add you on the Staff page using exactly this email address.</p></div>`;
    return;
  }
  const show = (f) => {
    const v = me[f.key];
    if (v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length)) return "";
    if (f.teacher && me.type !== "teacher") return "";
    const text = Array.isArray(v) ? v.join(", ") : f.type === "date" ? fmtDate(v) : v;
    return `<div><dt>${esc(f.label)}</dt><dd>${esc(text)}</dd></div>`;
  };
  page.innerHTML = `
    <h1>${esc(fullName(me))}</h1>
    <p>${badge(me.type === "teacher" ? "Teacher" : "Staff", "info")} ${esc(me.position || "")}</p>
    <div class="card"><dl class="details">${FIELDS.filter((f) => f.key !== "notes").map(show).join("")}</dl></div>
    <p class="small muted">To change any of these details, ask HR.</p>`;
}
