const root = document.getElementById("app");
const MIME = { pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", heic: "image/heic", heif: "image/heif" };
const FIELDS = ["full_name_ar", "full_name_en", "national_id", "phone", "address", "license_number", "specialty", "workplace", "years_experience", "coverage_areas"];
const REQUIRED = ["full_name_ar", "full_name_en", "national_id", "phone", "address", "license_number"];

let user = null, profile = null, docs = [], types = [];
let form = { role: "doctor", governorate: "القاهرة" };
let signup = true, recovering = false, consent = false, signature = "";

const editable = () => !profile || profile.status === "draft" || profile.status === "changes_requested";
const label = (type) => (lang === "ar" ? type.label_ar : type.label_en);

// Arabic keyboards type ٠-٩; the database expects 0-9.
const digits = (s) => s.replace(/[٠-٩۰-۹]/g, (c) => c.charCodeAt(0) & 15).replace(/\D/g, "");

function validNid(id) {
  if (!/^[23]\d{13}$/.test(id)) return false;
  const y = (id[0] === "2" ? 1900 : 2000) + Number(id.slice(1, 3));
  const m = Number(id.slice(3, 5)), d = Number(id.slice(5, 7));
  const date = new Date(y, m - 1, d);
  return date.getMonth() === m - 1 && date.getDate() === d && date < new Date();
}

async function run(button, fn) {
  if (button) button.disabled = true;
  try { await fn(); }
  catch (e) { toast(e.code === "23505" && /national_id/.test(e.message) ? t("dupNid") : t("err") + e.message, true); }
  finally { if (button) button.disabled = false; }
}
const check = (res) => { if (res.error) throw res.error; return res.data; };

async function load() {
  types = check(await sb.from("doc_types").select("*").order("sort"));
  profile = check(await sb.from("providers").select("*").eq("user_id", user.id).maybeSingle());
  docs = profile ? check(await sb.from("provider_documents").select("*").eq("user_id", user.id).order("created_at")) : [];
  if (profile) { form = { ...profile }; signature = signature || profile.signature || ""; }
}

function authView() {
  const email = h("input", { type: "email", required: true, autocomplete: "email", dir: "ltr" });
  const pass = h("input", { type: "password", required: true, minLength: 8, dir: "ltr", autocomplete: signup ? "new-password" : "current-password" });
  const btn = h("button", { type: "submit", className: "primary" }, t(signup ? "signup" : "signin"));
  return h("form", { className: "card", onsubmit: (e) => {
      e.preventDefault();
      run(btn, async () => {
        const creds = { email: email.value.trim(), password: pass.value };
        const data = check(signup
          ? await sb.auth.signUp({ ...creds, options: { emailRedirectTo: location.href.split("#")[0] } })
          : await sb.auth.signInWithPassword(creds));
        if (!data.session) { signup = false; render(); toast(t("confirm")); }
      });
    } },
    h("label", {}, t("email"), email),
    h("label", {}, t("password"), pass),
    btn,
    h("button", { type: "button", className: "link", onclick: () => { signup = !signup; render(); } }, t(signup ? "have" : "noacc")),
    !signup && h("button", { type: "button", className: "link", onclick: () => run(null, async () => {
      if (!email.value) return toast(t("needEmail"), true);
      check(await sb.auth.resetPasswordForEmail(email.value.trim(), { redirectTo: location.href.split("#")[0] }));
      toast(t("resetSent"));
    }) }, t("forgot")));
}

function recoveryView() {
  const pass = h("input", { type: "password", required: true, minLength: 8, dir: "ltr" });
  const btn = h("button", { type: "submit", className: "primary" }, t("savePass"));
  return h("form", { className: "card", onsubmit: (e) => {
      e.preventDefault();
      run(btn, async () => {
        check(await sb.auth.updateUser({ password: pass.value }));
        recovering = false; await load(); render(); toast(t("passSaved"));
      });
    } }, h("label", {}, t("newPass"), pass), btn);
}

function detailsCard() {
  const off = !editable();
  const input = (name) => {
    const props = { name, value: form[name] ?? "", disabled: off, required: REQUIRED.includes(name),
      oninput: (e) => {
        if (name === "national_id") e.target.value = digits(e.target.value).slice(0, 14);
        if (name === "phone") e.target.value = digits(e.target.value).slice(0, 11);
        if (name === "years_experience") e.target.value = digits(e.target.value).slice(0, 2);
        form[name] = e.target.value;
      } };
    if (["national_id", "phone", "years_experience"].includes(name)) Object.assign(props, { inputMode: "numeric", dir: "ltr" });
    return h("label", {}, t(name) + (REQUIRED.includes(name) ? " *" : ""), h("input", props));
  };
  const select = (name, options) => {
    const el = h("select", { name, disabled: off, onchange: (e) => { form[name] = e.target.value; if (name === "role") saveRole(); } },
      options.map(([value, text]) => h("option", { value }, text)));
    el.value = form[name];
    return h("label", {}, t(name), el);
  };
  const btn = h("button", { type: "submit", className: "primary" }, t("save"));
  return h("form", { className: "card", noValidate: true, onsubmit: (e) => { e.preventDefault(); run(btn, save); } },
    h("h2", {}, t("s1")),
    select("role", ["doctor", "xray_tech", "nurse"].map((r) => [r, t(r)])),
    FIELDS.slice(0, 4).map(input),
    select("governorate", GOVS.map(([ar, en]) => [ar, lang === "ar" ? ar : en])),
    FIELDS.slice(4).map(input),
    !off && btn);
}

// The document list depends on the saved role, so save right away once a profile exists.
function saveRole() {
  if (profile) run(null, save); else render();
}

async function save() {
  const row = { role: form.role, governorate: form.governorate };
  for (const f of FIELDS) row[f] = String(form[f] ?? "").trim() || null;
  const empty = REQUIRED.find((f) => !row[f] || (f.startsWith("full_name") && row[f].length < 5) || (f === "address" && row[f].length < 5) || (f === "license_number" && row[f].length < 2));
  if (empty) return toast(t("badField") + t(empty), true);
  if (!validNid(row.national_id)) return toast(t("badNid"), true);
  if (!/^01[0125]\d{8}$/.test(row.phone)) return toast(t("badPhone"), true);
  if (row.years_experience !== null) row.years_experience = Number(row.years_experience);
  check(profile
    ? await sb.from("providers").update(row).eq("user_id", user.id).select().single()
    : await sb.from("providers").insert(row).select().single());
  await load(); render(); toast(t("saved"));
}

async function upload(type, files, title) {
  let failed = 0;
  for (const file of files) {
    const ext = file.name.split(".").pop().toLowerCase();
    if (!MIME[ext]) { toast(file.name + ": " + t("badType"), true); failed++; continue; }
    if (file.size > 10485760) { toast(file.name + ": " + t("tooBig"), true); failed++; continue; }
    const path = `${user.id}/${type.code}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    check(await sb.storage.from(CFG.bucket).upload(path, file, { contentType: MIME[ext] }));
    const res = await sb.from("provider_documents").insert({ doc_type: type.code, title: title || null, path, file_name: file.name.slice(-200) });
    if (res.error) { await sb.storage.from(CFG.bucket).remove([path]); throw res.error; }
  }
  await load(); render();
  if (!failed) toast(t("saved"));
}

function docItem(type) {
  const mine = docs.filter((d) => d.doc_type === type.code);
  const title = type.code === "other" && editable() ? h("input", { placeholder: t("docName"), maxLength: 120 }) : null;
  const status = h("span", {}, t("add"));
  const picker = h("input", { type: "file", multiple: true, className: "sr", accept: "image/*,.pdf,.heic,.heif", "data-type": type.code,
    onchange: (e) => {
      const files = [...e.target.files];
      status.textContent = t("uploading"); e.target.disabled = true;
      run(null, () => upload(type, files, title && title.value.trim())).then(() => { status.textContent = t("add"); e.target.disabled = false; e.target.value = ""; });
    } });
  return h("div", { className: "doc" + (mine.length ? " done" : "") },
    h("div", { className: "row" },
      h("strong", {}, (mine.length ? "✓ " : "") + label(type)),
      h("small", { className: type.required ? "req" : "" }, t(type.required ? "required" : "optional"))),
    mine.map((d) => h("div", { className: "file" },
      h("span", { dir: "auto" }, d.title ? `${d.title} — ${d.file_name}` : d.file_name),
      h("button", { type: "button", className: "link", onclick: () => openFile(d.path) }, t("view")),
      editable() && h("button", { type: "button", className: "link danger", onclick: (e) => {
        if (!confirm(t("delAsk"))) return;
        run(e.target, async () => {
          check(await sb.storage.from(CFG.bucket).remove([d.path]));
          check(await sb.from("provider_documents").delete().eq("id", d.id));
          await load(); render();
        });
      } }, t("del")))),
    editable() && title,
    editable() && h("label", { className: "upload" }, status, picker));
}

function docsCard() {
  return h("section", { className: "card" },
    h("h2", {}, t("s2")),
    profile ? [h("p", { className: "muted" }, t("docsHint")), types.filter((x) => x.role === profile.role).map(docItem)]
      : h("p", { className: "muted" }, t("saveFirst")));
}

function submitCard() {
  if (!profile || !editable()) return null;
  const btn = h("button", { type: "button", className: "primary", id: "submit", onclick: () => run(btn, async () => {
    if (!consent || signature.trim().length < 5) return toast(t("tick"), true);
    // Send what is on screen, in case it was edited without pressing Save.
    if (FIELDS.concat("governorate").some((f) => String(form[f] ?? "") !== String(profile[f] ?? ""))) {
      await save();
      if (FIELDS.concat("governorate").some((f) => String(form[f] ?? "").trim() !== String(profile[f] ?? ""))) return;
    }
    const res = await sb.rpc("submit_application", { p_signature: signature });
    if (res.error) {
      const m = res.error.message.match(/MISSING_DOCS:(.*)/);
      if (!m) throw res.error;
      const names = m[1].split(",").map((c) => label(types.find((x) => x.role === profile.role && x.code === c)));
      return toast(t("missing") + names.join("، "), true);
    }
    await load(); render(); window.scrollTo(0, 0);
  }) }, t("submit"));
  return h("section", { className: "card" },
    h("h2", {}, t("s3")),
    h("label", { className: "tick" }, h("input", { type: "checkbox", id: "consent", checked: consent, onchange: (e) => (consent = e.target.checked) }), h("span", {}, t("declare"))),
    h("label", {}, t("sign"), h("input", { id: "signature", value: signature, oninput: (e) => (signature = e.target.value) })),
    btn);
}

function render() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  const header = h("header", {},
    h("div", {}, h("h1", {}, t("title")), h("p", {}, t("sub"))),
    h("div", { className: "actions" },
      h("button", { type: "button", id: "lang", onclick: () => { lang = lang === "ar" ? "en" : "ar"; store("md_lang", lang); render(); } }, lang === "ar" ? "English" : "العربية"),
      user && h("button", { type: "button", onclick: () => sb.auth.signOut() }, t("signout"))));
  let body;
  if (!sb) body = h("p", { className: "card" }, t("noSb"));
  else if (recovering) body = recoveryView();
  else if (!user) body = authView();
  else {
    const status = profile ? profile.status : "draft";
    body = [
      h("div", { className: "status " + status },
        h("strong", {}, t(status)),
        profile && profile.admin_note && status !== "pending" && h("p", { dir: "auto" }, profile.admin_note),
        !editable() && h("p", {}, t("locked"))),
      detailsCard(), docsCard(), submitCard()];
  }
  root.replaceChildren(header, ...[body].flat().filter(Boolean));
}

render();
if (sb) {
  sb.auth.onAuthStateChange((event, session) => {
    // Supabase advises against calling it again from inside this callback, hence the timeout.
    setTimeout(async () => {
      if (event === "PASSWORD_RECOVERY") recovering = true;
      const next = session ? session.user : null;
      const changed = (next && next.id) !== (user && user.id);
      if (!changed && event !== "PASSWORD_RECOVERY") return; // token refresh: don't wipe what is being typed
      user = next;
      if (changed) { profile = null; docs = []; form = { role: "doctor", governorate: "القاهرة" }; consent = false; signature = ""; }
      if (user) await run(null, load);
      render();
    }, 0);
  });
}
