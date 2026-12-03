import { initializeTestEnvironment, assertSucceeds, assertFails } from "@firebase/rules-unit-testing";
import { readFileSync } from "fs";
import { doc, setDoc, getDoc, getDocs, updateDoc, deleteDoc, writeBatch, collection, query, where, serverTimestamp, Timestamp, addDoc } from "firebase/firestore";

const env = await initializeTestEnvironment({
  projectId: "demo-staff",
  firestore: { rules: readFileSync(new URL("../firestore.rules", import.meta.url), "utf8"), host: "127.0.0.1", port: 8080 },
});
const as = (email, verified = true) => env.authenticatedContext(email, { email, email_verified: verified }).firestore();
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(new Date());
let pass = 0, fail = 0;
async function t(name, p) { try { await p; pass++; console.log("ok  ", name); } catch (e) { fail++; console.log("FAIL", name, e.message.slice(0, 200)); } }

const admin = as("boss@s.edu"), hr = as("hr@s.edu"), amy = as("amy@s.edu"), bob = as("bob@s.edu"), unv = as("x@s.edu", false);

// Setup
function setup(db, email) {
  const b = writeBatch(db);
  b.set(doc(db, "roles", email), { role: "admin" });
  b.set(doc(db, "config", "setup"), { adminEmail: email });
  return b.commit();
}
await t("unverified cannot claim admin", assertFails(setup(unv, "x@s.edu")));
await t("role alone without setup fails", assertFails(setDoc(doc(amy, "roles", "amy@s.edu"), { role: "admin" })));
await t("first user claims admin", assertSucceeds(setup(admin, "boss@s.edu")));
await t("second user cannot claim admin", assertFails(setup(amy, "amy@s.edu")));
await t("staff cannot make self hr", assertFails(setDoc(doc(amy, "roles", "amy@s.edu"), { role: "hr" })));
await t("admin adds hr", assertSucceeds(setDoc(doc(admin, "roles", "hr@s.edu"), { role: "hr" })));
await t("hr cannot add roles", assertFails(setDoc(doc(hr, "roles", "bob@s.edu"), { role: "hr" })));
await t("admin saves settings", assertSucceeds(setDoc(doc(admin, "settings", "school"), { schoolName: "X" })));
await t("hr cannot save settings", assertFails(setDoc(doc(hr, "settings", "school"), { schoolName: "Y" })));
await t("staff reads settings", assertSucceeds(getDoc(doc(amy, "settings", "school"))));

// Staff
await t("hr adds amy", assertSucceeds(setDoc(doc(hr, "staff", "s1"), { firstName: "Amy", email: "amy@s.edu", type: "teacher" })));
await t("hr adds bob", assertSucceeds(setDoc(doc(hr, "staff", "s2"), { firstName: "Bob", email: "bob@s.edu", type: "staff" })));
await t("amy cannot add staff", assertFails(setDoc(doc(amy, "staff", "s3"), { firstName: "Z", email: "z@s.edu" })));
await t("amy reads own record", assertSucceeds(getDoc(doc(amy, "staff", "s1"))));
await t("amy queries own record", assertSucceeds(getDocs(query(collection(amy, "staff"), where("email", "==", "amy@s.edu")))));
await t("amy cannot read bob", assertFails(getDoc(doc(amy, "staff", "s2"))));
await t("amy cannot list all staff", assertFails(getDocs(collection(amy, "staff"))));
await t("amy cannot edit own record", assertFails(updateDoc(doc(amy, "staff", "s1"), { position: "Principal" })));
await t("unverified cannot read own record", assertFails(getDoc(doc(as("amy@s.edu", false), "staff", "s1"))));

// Attendance
const rec = (staffId, email, date = today, extra = {}) => ({ staffId, email, name: "n", date, clockIn: serverTimestamp(), source: "self", ...extra });
await t("amy clocks in", assertSucceeds(setDoc(doc(amy, "attendance", `s1_${today}`), rec("s1", "amy@s.edu"))));
await t("amy cannot clock in twice (overwrite)", assertFails(setDoc(doc(amy, "attendance", `s1_${today}`), rec("s1", "amy@s.edu"))));
await t("amy cannot clock in for bob", assertFails(setDoc(doc(amy, "attendance", `s2_${today}`), rec("s2", "amy@s.edu"))));
await t("amy cannot clock in as bob email", assertFails(setDoc(doc(amy, "attendance", `s2_${today}`), rec("s2", "bob@s.edu"))));
await t("amy cannot fake time", assertFails(setDoc(doc(amy, "attendance", `s1_2020-01-01`), rec("s1", "amy@s.edu", "2020-01-01", { clockIn: Timestamp.fromDate(new Date("2020-01-01T00:30:00Z")) }))));
await t("amy cannot clock in for another date", assertFails(setDoc(doc(amy, "attendance", `s1_2099-01-01`), rec("s1", "amy@s.edu", "2099-01-01"))));
await t("amy clocks out", assertSucceeds(updateDoc(doc(amy, "attendance", `s1_${today}`), { clockOut: serverTimestamp() })));
await t("amy cannot clock out twice", assertFails(updateDoc(doc(amy, "attendance", `s1_${today}`), { clockOut: serverTimestamp() })));
await t("amy reads own attendance", assertSucceeds(getDocs(query(collection(amy, "attendance"), where("email", "==", "amy@s.edu"), where("date", ">=", "2026-01-01")))));
await t("amy can check a missing day", assertSucceeds(getDoc(doc(amy, "attendance", "s1_2026-01-01"))));
await t("bob cannot read amy attendance", assertFails(getDoc(doc(bob, "attendance", `s1_${today}`))));
await t("hr edits attendance", assertSucceeds(setDoc(doc(hr, "attendance", `s2_${today}`), { staffId: "s2", email: "bob@s.edu", date: today, clockIn: Timestamp.now(), source: "hr" })));
await t("hr reads all attendance", assertSucceeds(getDocs(query(collection(hr, "attendance"), where("date", "==", today)))));
await t("amy cannot delete attendance", assertFails(deleteDoc(doc(amy, "attendance", `s1_${today}`))));

// Leave
const lv = (extra = {}) => ({ staffId: "s1", email: "amy@s.edu", name: "Amy", type: "Annual leave", from: today, to: today, days: 1, status: "pending", ...extra });
await t("amy requests leave", assertSucceeds(setDoc(doc(amy, "leave", "l1"), lv())));
await t("amy cannot self-approve", assertFails(setDoc(doc(amy, "leave", "l2"), lv({ status: "approved" }))));
await t("amy cannot request for bob", assertFails(setDoc(doc(amy, "leave", "l3"), lv({ staffId: "s2", email: "bob@s.edu" }))));
await t("amy cannot approve own via update", assertFails(updateDoc(doc(amy, "leave", "l1"), { status: "approved" })));
await t("amy lists own leave", assertSucceeds(getDocs(query(collection(amy, "leave"), where("email", "==", "amy@s.edu")))));
await t("bob cannot list pending leave", assertFails(getDocs(query(collection(bob, "leave"), where("status", "==", "pending")))));
await t("amy cancels pending", assertSucceeds(deleteDoc(doc(amy, "leave", "l1"))));
await t("amy requests again", assertSucceeds(setDoc(doc(amy, "leave", "l4"), lv())));
await t("hr approves", assertSucceeds(updateDoc(doc(hr, "leave", "l4"), { status: "approved", reviewedBy: "hr@s.edu" })));
await t("amy cannot delete approved", assertFails(deleteDoc(doc(amy, "leave", "l4"))));

// Announcements
await t("hr posts", assertSucceeds(addDoc(collection(hr, "announcements"), { title: "t", body: "b" })));
await t("amy cannot post", assertFails(addDoc(collection(amy, "announcements"), { title: "t", body: "b" })));
await t("amy reads", assertSucceeds(getDocs(collection(amy, "announcements"))));
await t("signed out cannot read", assertFails(getDocs(collection(env.unauthenticatedContext().firestore(), "announcements"))));

// Own profile (first time)
await t("amy fills in her phone", assertSucceeds(updateDoc(doc(amy, "staff", "s1"), { phone: "012 345 678", address: "Phnom Penh" })));
await t("amy cannot change her position", assertFails(updateDoc(doc(amy, "staff", "s1"), { position: "Principal" })));
await t("amy submits her profile", assertSucceeds(updateDoc(doc(amy, "staff", "s1"), { phone: "012 000 000", profileLocked: true })));
await t("amy cannot edit after submitting", assertFails(updateDoc(doc(amy, "staff", "s1"), { phone: "099" })));
await t("amy cannot unlock herself", assertFails(updateDoc(doc(amy, "staff", "s1"), { profileLocked: false })));
await t("bob cannot edit amy", assertFails(updateDoc(doc(bob, "staff", "s1"), { phone: "1" })));
await t("hr re-opens amy's profile", assertSucceeds(updateDoc(doc(hr, "staff", "s1"), { profileLocked: false })));

// Job descriptions, org chart, KPI templates
await t("hr adds job", assertSucceeds(setDoc(doc(hr, "jobs", "j1"), { titleEn: "Teacher" })));
await t("amy reads jobs", assertSucceeds(getDoc(doc(amy, "jobs", "j1"))));
await t("amy cannot edit jobs", assertFails(setDoc(doc(amy, "jobs", "j1"), { titleEn: "Boss" })));
await t("hr publishes org chart", assertSucceeds(setDoc(doc(hr, "orgchart", "main"), { nodes: [] })));
await t("amy reads org chart", assertSucceeds(getDoc(doc(amy, "orgchart", "main"))));
await t("amy cannot edit org chart", assertFails(setDoc(doc(amy, "orgchart", "main"), { nodes: [] })));
await t("hr adds kpi template", assertSucceeds(setDoc(doc(hr, "kpiTemplates", "k1"), { nameEn: "Teacher KPI", items: [] })));
await t("amy cannot add kpi template", assertFails(setDoc(doc(amy, "kpiTemplates", "k2"), { nameEn: "x" })));

// KPI reviews
const rv = { staffId: "s1", email: "amy@s.edu", name: "Amy", status: "self", items: [{ weight: 100 }], self: [], scores: [] };
await t("amy cannot create review", assertFails(setDoc(doc(amy, "kpiReviews", "r0"), rv)));
await t("hr starts review", assertSucceeds(setDoc(doc(hr, "kpiReviews", "r1"), rv)));
await t("amy reads own review", assertSucceeds(getDocs(query(collection(amy, "kpiReviews"), where("email", "==", "amy@s.edu")))));
await t("bob cannot read amy review", assertFails(getDoc(doc(bob, "kpiReviews", "r1"))));
await t("amy cannot score herself as manager", assertFails(updateDoc(doc(amy, "kpiReviews", "r1"), { scores: [{ score: 5 }], total: 100 })));
await t("amy cannot finalize", assertFails(updateDoc(doc(amy, "kpiReviews", "r1"), { status: "final" })));
await t("amy submits self-assessment", assertSucceeds(updateDoc(doc(amy, "kpiReviews", "r1"), { self: [{ score: 4 }], selfTotal: 80, status: "review" })));
await t("amy cannot change it after", assertFails(updateDoc(doc(amy, "kpiReviews", "r1"), { self: [{ score: 5 }] })));
await t("hr finalizes", assertSucceeds(updateDoc(doc(hr, "kpiReviews", "r1"), { scores: [{ score: 4 }], total: 80, status: "final" })));

// Telegram
const ob = (extra = {}) => ({ type: "leave_request", refId: "l4", createdBy: "amy@s.edu", createdAt: serverTimestamp(), ...extra });
await t("amy queues a notification", assertSucceeds(addDoc(collection(amy, "outbox"), ob())));
await t("amy cannot queue as someone else", assertFails(addDoc(collection(amy, "outbox"), ob({ createdBy: "hr@s.edu" }))));
await t("amy cannot queue free text", assertFails(addDoc(collection(amy, "outbox"), ob({ text: "spam" }))));
await t("amy cannot queue unknown type", assertFails(addDoc(collection(amy, "outbox"), ob({ type: "broadcast" }))));
await t("nobody reads the outbox", assertFails(getDocs(collection(hr, "outbox"))));
await t("amy creates a link code", assertSucceeds(setDoc(doc(amy, "telegramLinks", "0123456789abcdef01"), { email: "amy@s.edu", createdAt: serverTimestamp() })));
await t("amy cannot create a code for bob", assertFails(setDoc(doc(amy, "telegramLinks", "0123456789abcdef02"), { email: "bob@s.edu", createdAt: serverTimestamp() })));
await t("amy cannot read link codes", assertFails(getDoc(doc(amy, "telegramLinks", "0123456789abcdef01"))));
await t("amy reads own telegram status", assertSucceeds(getDoc(doc(amy, "telegram", "amy@s.edu"))));
await t("amy cannot read bob telegram", assertFails(getDoc(doc(amy, "telegram", "bob@s.edu"))));
await t("amy cannot fake a telegram link", assertFails(setDoc(doc(amy, "telegram", "amy@s.edu"), { chatId: 1 })));

console.log(`\n${pass} passed, ${fail} failed`);
await env.cleanup();
process.exit(fail ? 1 : 0);
