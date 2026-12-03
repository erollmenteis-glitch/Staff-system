// Firebase setup for the Staff system (project: eis-staff-2026).
// Loaded straight from Google's CDN, so no build step is needed.
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getAnalytics, isSupported } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-analytics.js";
import { getAuth, connectAuthEmulator } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { getFirestore, connectFirestoreEmulator } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

// These values are public client identifiers, safe to keep in the repo.
// Access is protected by Firebase Auth and firestore.rules.
const firebaseConfig = {
  apiKey: "AIzaSyBtdMz2I7ojPqEBwmDBpKPQPg5fQMsl4xQ",
  authDomain: "eis-staff-2026.firebaseapp.com",
  projectId: "eis-staff-2026",
  storageBucket: "eis-staff-2026.firebasestorage.app",
  messagingSenderId: "1024657664291",
  appId: "1:1024657664291:web:1f306fc193629c16aa8496",
  measurementId: "G-C02FH2M3R1",
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

// Local testing: open http://localhost:5000/?emulator=1 while
// `firebase emulators:start` is running to use fake local data instead of the live project.
export const usingEmulator =
  ["localhost", "127.0.0.1"].includes(location.hostname) &&
  new URLSearchParams(location.search).has("emulator");
if (usingEmulator) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
}

// Analytics only runs where the browser supports it (not on file:// or some private modes).
export const analyticsReady = usingEmulator
  ? Promise.resolve(null)
  : isSupported().then((ok) => (ok ? getAnalytics(app) : null));
