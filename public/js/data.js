// Shared database reads and rules for attendance and leave.
import { db } from "./firebase.js";
import { collection, doc, getDoc, getDocs, setDoc, addDoc, updateDoc, query, where, orderBy, serverTimestamp } from "./sdk.js";
import { lang } from "./i18n.js";
import { ctx } from "./app.js";
import { today, minutesOf, fullName } from "./ui.js";

export async function listStaff({ activeOnly = false } = {}) {
  const snap = await getDocs(query(collection(db, "staff"), orderBy("firstName")));
  const all = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  return activeOnly ? all.filter((s) => (s.status || "active") === "active") : all;
}

export const attendanceId = (staffId, date) => `${staffId}_${date}`;

export async function getTodayAttendance(staffId) {
  const snap = await getDoc(doc(db, "attendance", attendanceId(staffId, today())));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function clockIn(staff) {
  const date = today();
  await setDoc(doc(db, "attendance", attendanceId(staff.id, date)), {
    staffId: staff.id,
    email: staff.email,
    name: fullName(staff),
    date,
    clockIn: serverTimestamp(),
    source: "self",
  });
}

export async function clockOut(staff) {
  await updateDoc(doc(db, "attendance", attendanceId(staff.id, today())), { clockOut: serverTimestamp() });
}

/** Attendance rows between two dates, for one person (staffEmail) or everyone (HR only). */
export async function listAttendance({ from, to, email }) {
  const parts = [where("date", ">=", from), where("date", "<=", to)];
  if (email) parts.unshift(where("email", "==", email));
  const snap = await getDocs(query(collection(db, "attendance"), ...parts));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => b.date.localeCompare(a.date));
}

export function isLate(record) {
  if (!record?.clockIn) return false;
  const s = ctx.settings;
  return minutesOf(record.clockIn) > minutesOf(s.workStart) + Number(s.lateGraceMinutes || 0);
}

/** Leave requests. Pass email to limit to one person; staff can only read their own. */
export async function listLeave({ email, status } = {}) {
  const parts = [];
  if (email) parts.push(where("email", "==", email));
  if (status) parts.push(where("status", "==", status));
  const snap = await getDocs(query(collection(db, "leave"), ...parts));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => b.from.localeCompare(a.from));
}

/** Approved leave covering the given date, for everyone (HR only). */
export async function leaveOnDate(date) {
  const rows = await listLeave({ status: "approved" });
  return rows.filter((r) => r.from <= date && r.to >= date);
}

/** Days used per leave type this calendar year, from approved requests. */
export function leaveUsed(requests, year = today().slice(0, 4)) {
  const used = {};
  for (const r of requests) {
    if (r.status !== "approved" || !r.from.startsWith(year)) continue;
    used[r.type] = (used[r.type] || 0) + Number(r.days || 0);
  }
  return used;
}

/** Quota for a type: the person's own override if HR set one, else the school default. 0 = no limit. */
export function leaveQuota(staff, type) {
  const own = staff?.leaveQuota?.[type];
  if (own !== undefined && own !== "") return Number(own);
  return Number(ctx.settings.leaveTypes.find((t) => t.name === type)?.days || 0);
}

/** Show the Khmer version of a bilingual value when Khmer is on and it exists. */
export function pick(en, km) {
  return lang === "km" && km ? km : en || km || "";
}

export async function listJobs() {
  const snap = await getDocs(collection(db, "jobs"));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (a.department || "").localeCompare(b.department || "") || (a.titleEn || "").localeCompare(b.titleEn || ""));
}

/**
 * Everyone can see the org chart, but staff can't read each other's records.
 * So HR keeps a small public copy (name, position, who they report to) in orgchart/main.
 */
export async function publishOrgChart() {
  if (!ctx.isHR) return;
  const staff = await listStaff({ activeOnly: true });
  const nodes = staff.map((s) => ({
    id: s.id, name: fullName(s), localName: s.localName || "", position: s.position || "",
    department: s.department || "", managerId: s.managerId || "", jobId: s.jobId || "",
  }));
  await setDoc(doc(db, "orgchart", "main"), { nodes, updatedAt: serverTimestamp(), updatedBy: ctx.email });
}

/**
 * Ask the Telegram sender (a GitHub job) to send a message. It checks the
 * referenced record itself, so nothing here can be used to send arbitrary text.
 */
export async function notify(type, refId) {
  try {
    await addDoc(collection(db, "outbox"), { type, refId, createdBy: ctx.email, createdAt: serverTimestamp() });
  } catch (err) {
    console.warn("Telegram notification not queued", err);
  }
}
