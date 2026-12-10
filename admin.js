const root = document.getElementById("app");
const STATUSES = ["pending", "changes_requested", "approved", "rejected", "draft"];
let user = null, isAdmin = false, list = [], types = [], filter = "pending", query = "", open = null, docs = [];
lang = "en";

const check = (res) => { if (res.error) throw res.error; return res.data; };
const run = (fn) => fn().catch((e) => toast(t("err") + e.message, true));

async function load() {
  isAdmin = check(await sb.rpc("is_admin"));
  if (!isAdmin) return;
  types = check(await sb.from("doc_types").select("*").order("sort"));
  list = [];
  for (let from = 0; ; from += 1000) { // Supabase returns at most 1000 rows per request
    const page = check(await sb.from("providers").select("*").order("created_at", { ascending: false }).range(from, from + 999));
    list.push(...page);
    if (page.length < 1000) break;
  }
}

async function show(p) {
  docs = check(await sb.from("provider_documents").select("*").eq("user_id", p.user_id).order("created_at"));
  open = p; render(); window.scrollTo(0, 0);
}

function login() {
  const email = h("input", { type: "email", required: true });
  const pass = h("input", { type: "password", required: true });
  return h("form", { className: "card", onsubmit: (e) => {
      e.preventDefault();
      run(async () => check(await sb.auth.signInWithPassword({ email: email.value.trim(), password: pass.value })));
    } },
    h("label", {}, "Email", email), h("label", {}, "Password", pass),
    h("button", { type: "submit", className: "primary" }, "Sign in"));
}

function listView() {
  const rows = h("div", {});
  const fill = () => {
    const q = query.toLowerCase();
    const found = list.filter((p) => p.status === filter && [p.full_name_ar, p.full_name_en, p.phone, p.national_id].join(" ").toLowerCase().includes(q));
    rows.replaceChildren(...(found.length ? found.map((p) => h("button", { type: "button", className: "card item", onclick: () => run(() => show(p)) },
      h("strong", { dir: "auto" }, p.full_name_en), h("span", { dir: "auto" }, p.full_name_ar),
      h("small", {}, `${t(p.role)} · ${p.governorate} · ${p.phone}`))) : [h("p", { className: "card muted" }, "Nothing here.")]));
  };
  fill();
  return [
    h("div", { className: "tabs" }, STATUSES.map((s) => h("button", { type: "button", className: s === filter ? "on" : "", onclick: () => { filter = s; render(); } },
      `${t(s)} (${list.filter((p) => p.status === s).length})`))),
    h("input", { type: "search", placeholder: "Search name, phone or National ID", value: query, oninput: (e) => { query = e.target.value; fill(); } }),
    rows];
}

function detailView() {
  const p = open;
  const note = h("textarea", { rows: 3, id: "note", placeholder: "Message to the applicant (required to reject or request changes)" });
  const decide = (status, text, cls) => h("button", { type: "button", className: cls, onclick: () => {
    if (status !== "approved" && !note.value.trim()) return toast("Write a message to the applicant first.", true);
    if (!confirm(text + "?")) return;
    run(async () => {
      check(await sb.rpc("review_application", { p_user: p.user_id, p_status: status, p_note: note.value }));
      open = null; await load(); render(); toast("Done.");
    });
  } }, text);
  const fields = ["role", "full_name_ar", "full_name_en", "national_id", "phone", "governorate", "address", "license_number", "specialty", "workplace", "years_experience", "coverage_areas", "signature", "submitted_at", "admin_note"];
  const mine = types.filter((x) => x.role === p.role);
  const extra = [...new Set(docs.map((d) => d.doc_type))].filter((c) => !mine.some((x) => x.code === c)).map((code) => ({ code, label_en: code }));
  return [
    h("button", { type: "button", className: "link", onclick: () => { open = null; render(); } }, "← Back to list"),
    h("section", { className: "card" },
      h("h2", { dir: "auto" }, p.full_name_en),
      h("dl", {}, fields.filter((f) => p[f] !== null && p[f] !== "").map((f) => [
        h("dt", {}, f === "signature" ? "Signature" : f === "submitted_at" ? "Submitted" : f === "admin_note" ? "Last message" : t(f)),
        h("dd", { dir: "auto" }, f === "role" ? t(p[f]) : f === "submitted_at" ? new Date(p[f]).toLocaleString() : String(p[f]))]))),
    h("section", { className: "card" }, h("h2", {}, "Documents"),
      mine.concat(extra).map((type) => {
        const files = docs.filter((d) => d.doc_type === type.code);
        return h("div", { className: "doc" + (files.length ? " done" : "") },
          h("div", { className: "row" }, h("strong", {}, type.label_en), !files.length && h("small", { className: type.required ? "req" : "" }, type.required ? "MISSING" : "not provided")),
          files.map((d) => h("div", { className: "file" }, h("span", { dir: "auto" }, d.title ? `${d.title} — ${d.file_name}` : d.file_name),
            h("button", { type: "button", className: "link", onclick: () => openFile(d.path) }, "View"))));
      })),
    p.status !== "draft" && h("section", { className: "card" }, h("h2", {}, "Decision"), note,
      p.status === "pending" && decide("approved", "Approve", "primary"),
      decide("changes_requested", "Request changes", ""),
      decide("rejected", "Reject", "danger"))];
}

function render() {
  const header = h("header", {}, h("div", {}, h("h1", {}, "MedDrive admin"), h("p", {}, "Provider applications")),
    user && h("div", { className: "actions" },
      isAdmin && h("button", { type: "button", onclick: () => run(async () => { open = null; await load(); render(); }) }, "Refresh"),
      h("button", { type: "button", onclick: () => sb.auth.signOut() }, "Sign out")));
  const body = !sb ? h("p", { className: "card" }, t("noSb")) : !user ? login() : !isAdmin ? h("p", { className: "card" }, "This account is not an admin.") : open ? detailView() : listView();
  root.replaceChildren(header, ...[body].flat().filter(Boolean));
}

render();
if (sb) sb.auth.onAuthStateChange((event, session) => setTimeout(() => run(async () => {
  const next = session ? session.user : null;
  if ((next && next.id) === (user && user.id)) return;
  user = next; isAdmin = false; list = []; docs = []; open = null;
  if (user) await load();
  render();
}), 0));
