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

console.log(`\n${pass} passed, ${fail} failed`);
await env.cleanup();
process.exit(fail ? 1 : 0);
