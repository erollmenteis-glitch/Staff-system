import { db } from "../firebase.js";
import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from "../sdk.js";
import { ctx, reloadAll } from "../app.js";
import { esc, fmtDate, badge, fullName, formData, showError, toast, confirmDialog } from "../ui.js";
import { FIELDS } from "./staff.js";
import { jobHtml } from "./jobs.js";

// Fields an employee may fill in themselves while their profile is open.
// Keep in sync with SELF_FIELDS in firestore.rules.
export const SELF_FIELDS = ["localName", "gender", "dob", "nationality", "phone", "address", "qualification", "emergencyName", "emergencyPhone"];

export async function render(page) {
  let me = ctx.me;
  if (me) {
    // Re-read so changes HR made since sign-in (job, lock) show straight away.
    const fresh = await getDoc(doc(db, "staff", me.id));
    if (fresh.exists()) me = ctx.me = { id: fresh.id, ...fresh.data() };
  }
  if (!me) {
    page.innerHTML = `<h1>My profile</h1><div class="card">
      <p>Signed in as <b translate="no">${esc(ctx.email)}</b></p>
      <p class="muted">There is no staff record with this email yet. Ask HR to add you on the Staff page using exactly this email address.</p></div>`;
    return;
  }
  const [jobSnap, tgSnap] = await Promise.all([
    me.jobId ? getDoc(doc(db, "jobs", me.jobId)) : null,
    getDoc(doc(db, "telegram", ctx.email)).catch(() => null),
  ]);
  const job = jobSnap?.exists() ? { id: jobSnap.id, ...jobSnap.data() } : null;
  const editable = !me.profileLocked;

  const show = (f) => {
    const v = me[f.key];
    if (f.dynamic || v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length)) return "";
    if (f.teacher && me.type !== "teacher") return "";
    const text = Array.isArray(v) ? v.join(", ") : f.type === "date" ? fmtDate(v) : v;
    return `<div><dt>${esc(f.label)}</dt><dd>${esc(text)}</dd></div>`;
  };

  page.innerHTML = `
    <h1>${esc(fullName(me))}</h1>
    <p>${badge(me.type === "teacher" ? "Teacher" : "Staff", "info")} ${esc(me.position || "")}</p>
    ${editable ? editForm(me) : `
      <div class="card"><dl class="details">${FIELDS.filter((f) => f.key !== "notes").map(show).join("")}</dl></div>
      <p class="small muted">To change any of these details, ask HR.</p>`}
    <section class="card" id="tg"></section>
    <section class="card">
      <h2>My job description</h2>
      ${job ? jobHtml(job) : `<p class="muted">No job description assigned yet.</p>`}
    </section>`;

  renderTelegram(page.querySelector("#tg"), tgSnap?.exists?.() ? tgSnap.data() : null);

  page.querySelector("#self")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const submit = e.submitter?.value === "submit";
    if (submit && !(await confirmDialog("After you submit, only HR can change your profile. Submit now?", "Submit"))) return;
    const data = formData(e.target);
    const rec = Object.fromEntries(SELF_FIELDS.filter((k) => k in data).map((k) => [k, data[k]]));
    if (submit) Object.assign(rec, { profileLocked: true, profileSubmittedAt: serverTimestamp() });
    try {
      await updateDoc(doc(db, "staff", me.id), rec);
      toast(submit ? "Profile submitted." : "Saved.");
      await reloadAll();
    } catch (err) { showError(err); }
  });
}

function editForm(me) {
  const fields = FIELDS.filter((f) => SELF_FIELDS.includes(f.key));
  const input = (f) => {
    const v = me[f.key] ?? "";
    if (f.options) return `<select name="${f.key}">${f.options.map((o) => `<option value="${esc(o)}" ${o === v ? "selected" : ""}>${esc(o || "—")}</option>`).join("")}</select>`;
    return `<input name="${f.key}" type="${f.type || "text"}" value="${esc(v)}">`;
  };
  return `
    <form class="card" id="self">
      <h2>Complete your profile</h2>
      <p class="small muted">Please check and fill in your details. You can save and come back later. After you submit, only HR can change them.</p>
      <div class="form-grid">
        ${fields.map((f) => `<label class="${f.wide ? "wide" : ""}">${esc(f.label)}${input(f)}</label>`).join("")}
      </div>
      <p class="row">
        <button class="btn ghost" name="action" value="save">Save draft</button>
        <button class="btn primary" name="action" value="submit">Submit to HR</button>
      </p>
    </form>`;
}

function renderTelegram(el, link) {
  const bot = (ctx.settings.telegramBot || "").replace(/^@/, "");
  if (!bot) {
    el.innerHTML = `<h2>Telegram</h2><p class="muted">Telegram notifications are not set up yet.</p>`;
    return;
  }
  el.innerHTML = `<h2>Telegram</h2>
    ${link?.chatId
      ? `<p>${badge("Connected", "ok")} <span>You will get notifications on Telegram.</span></p>`
      : `<p>Get leave updates and announcements on Telegram.</p>`}
    <button class="btn ${link?.chatId ? "ghost" : "primary"}" id="tgLink">${link?.chatId ? "Connect again" : "Connect Telegram"}</button>
    <p class="small muted" id="tgHelp" hidden>Telegram opened. Press Start in the chat with the bot. It can take a few minutes to confirm.</p>`;
  el.querySelector("#tgLink").onclick = async () => {
    // A one-time code ties this account to the Telegram chat that presses Start.
    const code = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join("");
    try {
      await setDoc(doc(db, "telegramLinks", code), { email: ctx.email, createdAt: serverTimestamp() });
      window.open(`https://t.me/${encodeURIComponent(bot)}?start=${code}`, "_blank");
      el.querySelector("#tgHelp").hidden = false;
    } catch (err) { showError(err); }
  };
}

