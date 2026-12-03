import { db } from "../firebase.js";
import { doc, getDoc, updateDoc, serverTimestamp } from "../sdk.js";
import { ctx, refresh } from "../app.js";
import { esc, showError, toast, fullName, downloadXlsx, today } from "../ui.js";
import { listStaff, publishOrgChart } from "../data.js";

let editing = false;

export async function render(page) {
  let nodes;
  if (ctx.isHR) {
    nodes = (await listStaff({ activeOnly: true })).map((s) => ({
      id: s.id, name: fullName(s), localName: s.localName || "", position: s.position || "",
      department: s.department || "", managerId: s.managerId || "",
    }));
  } else {
    const snap = await getDoc(doc(db, "orgchart", "main"));
    nodes = snap.exists() ? snap.data().nodes || [] : [];
  }
  if (ctx.isHR) publishOrgChart().catch(console.error); // keep everyone's copy fresh
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const kids = new Map();
  for (const n of nodes) {
    const parent = byId.has(n.managerId) && n.managerId !== n.id ? n.managerId : "";
    if (!kids.has(parent)) kids.set(parent, []);
    kids.get(parent).push(n);
  }
  const below = (id, acc = new Set()) => {
    for (const k of kids.get(id) || []) if (!acc.has(k.id)) { acc.add(k.id); below(k.id, acc); }
    return acc;
  };

  const card = (n) => `
    <div class="org-node ${n.id === ctx.me?.id ? "me" : ""}">
      <b translate="no">${esc(n.name)}</b>
      ${n.localName ? `<div class="small" translate="no">${esc(n.localName)}</div>` : ""}
      <div class="small muted">${esc(n.position)}</div>
      ${n.department ? `<div class="small muted">${esc(n.department)}</div>` : ""}
      ${editing ? (() => {
        const blocked = below(n.id);
        return `<select data-manager="${esc(n.id)}" aria-label="Reports to"><option value="">— Top level —</option>${nodes
          .filter((o) => o.id !== n.id && !blocked.has(o.id))
          .map((o) => `<option value="${esc(o.id)}" ${o.id === n.managerId ? "selected" : ""}>${esc(o.name)}</option>`).join("")}</select>`;
      })() : ""}
    </div>`;
  const tree = (parent) => {
    const list = (kids.get(parent) || []).sort((a, b) => a.name.localeCompare(b.name));
    if (!list.length) return "";
    return `<ul>${list.map((n) => `<li>${card(n)}${tree(n.id)}</li>`).join("")}</ul>`;
  };

  page.innerHTML = `
    <div class="page-head">
      <h1>Org chart</h1>
      ${ctx.isHR ? `<div class="row">
        <button class="btn ghost" id="export">Export Excel</button>
        <button class="btn ${editing ? "primary" : "ghost"}" id="edit">${editing ? "Done" : "Edit reporting lines"}</button>
      </div>` : ""}
    </div>
    ${ctx.isHR && editing ? `<p class="small muted">Choose who each person reports to. Changes save straight away.</p>` : ""}
    ${nodes.length ? `<div class="org-wrap"><div class="org">${tree("")}</div></div>` : `<p class="muted">No org chart yet.</p>`}`;

  page.querySelector("#edit")?.addEventListener("click", () => { editing = !editing; refresh(); });
  page.querySelector("#export")?.addEventListener("click", () => downloadXlsx(nodes.map((n) => ({
    Name: n.name, "Name in Khmer / Thai": n.localName, Position: n.position, Department: n.department,
    "Reports to": byId.get(n.managerId)?.name || "",
  })), "Org chart", `org-chart-${today()}.xlsx`).catch(showError));
  page.querySelector(".org")?.addEventListener("change", async (e) => {
    const id = e.target.dataset.manager;
    if (!id) return;
    try {
      await updateDoc(doc(db, "staff", id), { managerId: e.target.value, updatedAt: serverTimestamp() });
      await publishOrgChart();
      toast("Saved.");
      refresh();
    } catch (err) { showError(err); }
  });
}
