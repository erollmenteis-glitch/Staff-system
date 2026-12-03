// Telegram sender for the staff system.
// The website can't hold the bot token safely (everyone could read it), so this job
// does the sending. It runs on GitHub Actions every few minutes and:
//   1. links Telegram chats to staff accounts (people press Start on a one-time link), and
//   2. sends messages for notes the website left in the `outbox` collection,
//      after checking the record they point to.
// Needs: TELEGRAM_BOT_TOKEN, and GOOGLE_APPLICATION_CREDENTIALS (Firebase service account file).
import { initializeApp, applicationDefault } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";

const TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const SITE = process.env.SITE_URL || "https://eis-staff-2026.web.app";
const RUN_SECONDS = Number(process.env.RUN_SECONDS || 0); // keep polling this long (0 = one pass)
if (!TOKEN) throw new Error("TELEGRAM_BOT_TOKEN is not set");

initializeApp({ credential: applicationDefault(), projectId: process.env.FIREBASE_PROJECT || "eis-staff-2026" });
const db = getFirestore();

const esc = (s) => String(s ?? "").replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
const clip = (s, n) => (String(s || "").length > n ? String(s).slice(0, n - 1) + "…" : String(s || ""));

async function tg(method, body) {
  const res = await fetch(`${process.env.TELEGRAM_API || "https://api.telegram.org"}/bot${TOKEN}/${method}`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!data.ok) throw new Error(`Telegram ${method}: ${data.description}`);
  return data.result;
}

async function send(chatId, html) {
  try {
    await tg("sendMessage", { chat_id: chatId, text: html, parse_mode: "HTML", disable_web_page_preview: true });
    return true;
  } catch (err) {
    console.warn(`send to ${chatId} failed: ${err.message}`);
    return false;
  }
}

/* ---------- 1. Linking chats ---------- */

async function linkChats() {
  const stateRef = db.doc("config/telegram");
  const state = (await stateRef.get()).data() || {};
  const updates = await tg("getUpdates", { offset: state.offset || 0, timeout: 0, allowed_updates: ["message"] });
  for (const u of updates) {
    const msg = u.message;
    const text = msg?.text || "";
    if (msg && msg.chat?.type === "private" && text.startsWith("/start")) {
      const code = text.split(/\s+/)[1] || "";
      const linkRef = /^[0-9a-f]{16,64}$/.test(code) ? db.doc(`telegramLinks/${code}`) : null;
      const link = linkRef ? await linkRef.get() : null;
      const fresh = link?.exists && Date.now() - link.data().createdAt.toMillis() < 24 * 3600e3;
      if (fresh) {
        const email = link.data().email;
        await db.doc(`telegram/${email}`).set({ chatId: msg.chat.id, username: msg.from?.username || "", linkedAt: FieldValue.serverTimestamp() });
        await linkRef.delete();
        await send(msg.chat.id, `✅ Connected to <b>${esc(email)}</b>. You will get staff notifications here.\n✅ បានភ្ជាប់ជាមួយ <b>${esc(email)}</b>។ អ្នកនឹងទទួលបានការជូនដំណឹងនៅទីនេះ។`);
        console.log(`linked a chat to ${email}`);
      } else {
        await send(msg.chat.id, `To connect, open the staff system, go to My profile and press "Connect Telegram".\nដើម្បីភ្ជាប់ សូមបើកប្រព័ន្ធបុគ្គលិក ចូលទៅ ប្រវត្តិរូបរបស់ខ្ញុំ ហើយចុច «ភ្ជាប់ Telegram»។\n${SITE}`);
      }
    }
    state.offset = u.update_id + 1;
  }
  if (updates.length) await stateRef.set({ offset: state.offset }, { merge: true });
}

/* ---------- 2. Sending notifications ---------- */

async function chatsFor(emails) {
  const out = [];
  for (const e of new Set(emails.filter(Boolean))) {
    const d = await db.doc(`telegram/${e}`).get();
    if (d.exists && d.data().chatId) out.push(d.data().chatId);
  }
  return out;
}
async function hrEmails() {
  const snap = await db.collection("roles").get();
  return snap.docs.filter((d) => ["admin", "hr"].includes(d.data().role)).map((d) => d.id);
}
async function isHR(email) {
  const d = await db.doc(`roles/${email}`).get();
  return d.exists && ["admin", "hr"].includes(d.data().role);
}
async function allLinkedChats() {
  return (await db.collection("telegram").get()).docs.map((d) => d.data().chatId).filter(Boolean);
}
const dates = (l) => (l.from === l.to ? l.from : `${l.from} → ${l.to}`);
const STATUS_KM = { approved: "បានអនុម័ត", rejected: "បានបដិសេធ", pending: "រង់ចាំ" };

// Each handler checks the note is genuine, returns { chats, text, mark } or null to drop it.
const HANDLERS = {
  async leave_request(n) {
    const ref = db.doc(`leave/${n.refId}`);
    const l = (await ref.get()).data();
    if (!l || l.email !== n.createdBy || l.status !== "pending" || l.notifiedRequest) return null;
    return {
      chats: await chatsFor(await hrEmails()),
      text: `📝 <b>Leave request</b> · <b>សំណើសុំច្បាប់</b>\n${esc(l.name)}: ${esc(l.type)}\n${esc(dates(l))} (${l.days} days / ថ្ងៃ)\n${l.reason ? esc(clip(l.reason, 300)) + "\n" : ""}${SITE}/#/leave`,
      mark: () => ref.update({ notifiedRequest: true }),
    };
  },
  async leave_decision(n) {
    const ref = db.doc(`leave/${n.refId}`);
    const l = (await ref.get()).data();
    if (!l || !(await isHR(n.createdBy)) || !["approved", "rejected"].includes(l.status) || l.notifiedStatus === l.status) return null;
    const icon = l.status === "approved" ? "✅" : "❌";
    return {
      chats: await chatsFor([l.email]),
      text: `${icon} <b>Your leave was ${l.status}</b> · <b>ច្បាប់របស់អ្នក${STATUS_KM[l.status]}</b>\n${esc(l.type)}, ${esc(dates(l))}\n${l.reviewNote ? esc(clip(l.reviewNote, 300)) + "\n" : ""}${SITE}/#/leave`,
      mark: () => ref.update({ notifiedStatus: l.status }),
    };
  },
  async announcement(n) {
    const ref = db.doc(`announcements/${n.refId}`);
    const a = (await ref.get()).data();
    if (!a || a.notified || !(await isHR(n.createdBy))) return null;
    return {
      chats: await allLinkedChats(),
      text: `📢 <b>${esc(clip(a.title, 200))}</b>\n\n${esc(clip(a.body, 3000))}\n\n— ${esc(a.authorName || "")}\n${SITE}/#/announcements`,
      mark: () => ref.update({ notified: true }),
    };
  },
  async kpi_self(n) {
    const ref = db.doc(`kpiReviews/${n.refId}`);
    const r = (await ref.get()).data();
    if (!r || r.status !== "self" || r.notifiedSelf || !(await isHR(n.createdBy))) return null;
    return {
      chats: await chatsFor([r.email]),
      text: `★ <b>KPI self-assessment</b> · <b>ការវាយតម្លៃខ្លួនឯង KPI</b>\n${esc(r.period)} · ${esc(r.templateNameEn)}\nPlease score yourself. · សូមវាយតម្លៃខ្លួនឯង។\n${SITE}/#/kpi`,
      mark: () => ref.update({ notifiedSelf: true }),
    };
  },
  async kpi_submitted(n) {
    const ref = db.doc(`kpiReviews/${n.refId}`);
    const r = (await ref.get()).data();
    if (!r || r.email !== n.createdBy || r.status !== "review" || r.notifiedSubmitted) return null;
    return {
      chats: await chatsFor(await hrEmails()),
      text: `★ <b>KPI ready for review</b> · <b>KPI រួចរាល់សម្រាប់ពិនិត្យ</b>\n${esc(r.name)} · ${esc(r.period)} (self ${r.selfTotal ?? "-"}%)\n${SITE}/#/kpi`,
      mark: () => ref.update({ notifiedSubmitted: true }),
    };
  },
  async kpi_final(n) {
    const ref = db.doc(`kpiReviews/${n.refId}`);
    const r = (await ref.get()).data();
    if (!r || r.status !== "final" || r.notifiedFinal || !(await isHR(n.createdBy))) return null;
    return {
      chats: await chatsFor([r.email]),
      text: `★ <b>Your KPI result is ready</b> · <b>លទ្ធផល KPI របស់អ្នករួចរាល់</b>\n${esc(r.period)}: ${r.total ?? "-"}%\n${SITE}/#/kpi`,
      mark: () => ref.update({ notifiedFinal: true }),
    };
  },
};

async function sendOutbox() {
  const snap = await db.collection("outbox").orderBy("createdAt").limit(100).get();
  for (const d of snap.docs) {
    const n = d.data();
    try {
      const job = HANDLERS[n.type] ? await HANDLERS[n.type](n) : null;
      if (job) {
        let ok = 0;
        for (const chat of job.chats) if (await send(chat, job.text)) ok++;
        await job.mark();
        console.log(`${n.type}: sent to ${ok}/${job.chats.length} chats`);
      }
      await d.ref.delete();
    } catch (err) {
      console.error(`${n.type} ${n.refId}: ${err.message}`);
      const tries = (n.tries || 0) + 1;
      if (tries >= 5) await d.ref.delete(); else await d.ref.update({ tries });
    }
  }
}

const until = Date.now() + RUN_SECONDS * 1000;
do {
  await linkChats();
  await sendOutbox();
  if (Date.now() < until) await new Promise((r) => setTimeout(r, 15000));
} while (Date.now() < until);
console.log("done");
