import { app, auth, analyticsReady } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

const status = document.getElementById("status");
const userLine = document.getElementById("user");

status.textContent = `Connected to Firebase project "${app.options.projectId}".`;
status.classList.add("ok");

analyticsReady.then((a) => {
  if (a) console.log("Firebase Analytics ready");
});

onAuthStateChanged(auth, (user) => {
  userLine.textContent = user ? `Signed in as ${user.email}` : "Not signed in";
});
