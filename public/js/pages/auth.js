import { auth, db, usingEmulator } from "../firebase.js";
import {
  signInWithEmailAndPassword, createUserWithEmailAndPassword, sendEmailVerification,
  sendPasswordResetEmail, signInWithPopup, GoogleAuthProvider, signOut, updateProfile,
  doc, setDoc, writeBatch, serverTimestamp,
} from "../sdk.js";
import { esc, showError, toast, formData } from "../ui.js";
import { langButton } from "../i18n.js";

export function renderAuth(root, mode = "signin") {
  const signup = mode === "signup";
  root.innerHTML = `
    <div class="center-card">
      <div class="lang-corner">${langButton()}</div>
      <h1>Staff system</h1>
      <p class="muted">${signup ? "Create your account with your school email." : "Sign in to continue."}</p>
      <button class="btn google" id="google">Continue with Google</button>
      <div class="or"><span>or</span></div>
      <form id="f" class="stack">
        ${signup ? `<label>Full name<input name="name" required autocomplete="name"></label>` : ""}
        <label>Email<input name="email" type="email" required autocomplete="email"></label>
        <label>Password<input name="password" type="password" required minlength="6"
          autocomplete="${signup ? "new-password" : "current-password"}"></label>
        <button class="btn primary" type="submit">${signup ? "Create account" : "Sign in"}</button>
      </form>
      <p class="small">
        ${signup
          ? `Already have an account? <a href="#" id="switch">Sign in</a>`
          : `New here? <a href="#" id="switch">Create an account</a> · <a href="#" id="forgot">Forgot password?</a>`}
      </p>
    </div>`;

  root.querySelector("#switch").onclick = (e) => { e.preventDefault(); renderAuth(root, signup ? "signin" : "signup"); };
  root.querySelector("#google").onclick = () =>
    signInWithPopup(auth, new GoogleAuthProvider()).catch(showError);
  root.querySelector("#forgot")?.addEventListener("click", async (e) => {
    e.preventDefault();
    const email = root.querySelector("[name=email]").value.trim();
    if (!email) return toast("Type your email first, then click Forgot password.", "error");
    try {
      await sendPasswordResetEmail(auth, email);
      toast("Password reset email sent.");
    } catch (err) { showError(err); }
  });
  root.querySelector("#f").onsubmit = async (e) => {
    e.preventDefault();
    const { name, email, password } = formData(e.target);
    const btn = e.target.querySelector("button");
    btn.disabled = true;
    try {
      if (signup) {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(cred.user, { displayName: name });
        if (!usingEmulator) await sendEmailVerification(cred.user);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (err) {
      showError(err);
      btn.disabled = false;
    }
  };
}

export function renderVerify(root, user) {
  root.innerHTML = `
    <div class="center-card">
      <h1>Check your email</h1>
      <p>We sent a confirmation link to <b translate="no">${esc(user.email)}</b></p>
      <p>Click it, then come back and press the button below.</p>
      <div class="row">
        <button class="btn primary" id="done">I've confirmed</button>
        <button class="btn ghost" id="again">Send again</button>
        <button class="btn ghost" id="out">Sign out</button>
      </div>
    </div>`;
  root.querySelector("#done").onclick = async () => {
    await user.reload();
    if (auth.currentUser.emailVerified) {
      await auth.currentUser.getIdToken(true); // refresh so the database sees the confirmed email
      location.reload();
    } else toast("Not confirmed yet. Check your inbox and spam folder.", "error");
  };
  root.querySelector("#again").onclick = () =>
    sendEmailVerification(user).then(() => toast("Sent again.")).catch(showError);
  root.querySelector("#out").onclick = () => signOut(auth);
}

/** First run: nobody is admin yet. The first person to press the button becomes the admin. */
export function renderSetup(root, onDone) {
  const email = auth.currentUser.email.toLowerCase();
  root.innerHTML = `
    <div class="center-card">
      <h1>Welcome</h1>
      <p>This system has no admin yet. Set it up with <b translate="no">${esc(email)}</b> as the first admin. You can add HR staff and other admins later in Settings.</p>
      <form id="f" class="stack">
        <label>School name<input name="schoolName" required placeholder="e.g. Excellent International School"></label>
        <button class="btn primary">Make me the admin</button>
      </form>
      <button class="btn ghost small" id="out">Sign out</button>
    </div>`;
  root.querySelector("#out").onclick = () => signOut(auth);
  root.querySelector("#f").onsubmit = async (e) => {
    e.preventDefault();
    const { schoolName } = formData(e.target);
    try {
      // Both writes go together; the security rules only allow this while config/setup is missing.
      const batch = writeBatch(db);
      batch.set(doc(db, "roles", email), { role: "admin", name: auth.currentUser.displayName || "", createdAt: serverTimestamp() });
      batch.set(doc(db, "config", "setup"), { adminEmail: email, createdAt: serverTimestamp() });
      await batch.commit();
      // Settings are admin-only, so save them once the admin role exists.
      await setDoc(doc(db, "settings", "school"), { schoolName }, { merge: true });
      toast("You are now the admin.");
      onDone();
    } catch (err) { showError(err); }
  };
}
