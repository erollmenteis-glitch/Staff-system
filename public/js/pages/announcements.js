import { db } from "../firebase.js";
import { collection, doc, getDocs, addDoc, deleteDoc, query, orderBy, serverTimestamp } from "../sdk.js";
import { ctx, refresh } from "../app.js";
import { esc, fmtDateTime, openDialog, confirmDialog, showError, toast } from "../ui.js";
import { notify } from "../data.js";

export async function render(page) {
  const snap = await getDocs(query(collection(db, "announcements"), orderBy("createdAt", "desc")));
  const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  page.innerHTML = `
    <div class="page-head"><h1>Announcements</h1>
      ${ctx.isHR ? `<button class="btn primary" id="add">+ New announcement</button>` : ""}</div>
    <div id="items">${items.map((a) => `<article class="card news">
      <h3>${a.pinned ? "📌 " : ""}${esc(a.title)}</h3>
      <div class="small muted">${esc(fmtDateTime(a.createdAt))} · ${esc(a.authorName || a.author || "")}</div>
      <p>${esc(a.body).replace(/\n/g, "<br>")}</p>
      ${ctx.isHR ? `<button class="btn ghost small" data-del="${esc(a.id)}">Delete</button>` : ""}
    </article>`).join("") || `<p class="muted">No announcements yet.</p>`}</div>`;

  page.querySelector("#add")?.addEventListener("click", () => openDialog({
    title: "New announcement",
    submitLabel: "Post",
    body: `<label>Title<input name="title" required></label>
      <label>Message<textarea name="body" rows="6" required></textarea></label>`,
    async onSubmit(data) {
      const ref = await addDoc(collection(db, "announcements"), {
        title: data.title, body: data.body, createdAt: serverTimestamp(),
        author: ctx.email, authorName: ctx.me ? `${ctx.me.firstName} ${ctx.me.lastName}` : ctx.user.displayName || ctx.email,
      });
      notify("announcement", ref.id);
      toast("Posted.");
      refresh();
    },
  }));
  page.querySelector("#items").addEventListener("click", async (e) => {
    const id = e.target.dataset.del;
    if (!id || !(await confirmDialog("Delete this announcement?", "Delete"))) return;
    try { await deleteDoc(doc(db, "announcements", id)); toast("Deleted."); refresh(); } catch (err) { showError(err); }
  });
}
