const SB_URL = "https://jyokhztqekfthykkczoc.supabase.co";
const SB_KEY = "sb_publishable_YbxRIdC9_S0KBROws6qQBg_XN2b0t8E";
const client = window.supabase && window.supabase.createClient
  ? window.supabase.createClient(SB_URL, SB_KEY)
  : null;

let role = "doctor";
let step = 1;
let busy = false;
let session = null;
let authError = "";
let apps = [];
let simKm = 10;
let simBase = 450;

const forms = {
  doctor: {
    fullName: "",
    nationalId: "",
    phone: "",
    governorate: "Cairo",
    licenseNumber: "",
    workplace: "",
    signature: "",
    agreed: false,
    baseFee: 450,
    perKm: 15
  },
  radiology: {
    fullName: "",
    nationalId: "",
    phone: "",
    governorate: "Cairo",
    licenseNumber: "",
    workplace: "",
    signature: "",
    agreed: false,
    baseFee: 600,
    perKm: 20
  },
  nurse: {
    fullName: "",
    nationalId: "",
    phone: "",
    governorate: "Giza",
    licenseNumber: "",
    workplace: "",
    signature: "",
    agreed: false,
    baseFee: 250,
    perKm: 10
  }
};

function esc(s) {
  return String(s || "").replace(/[&<>"']/g, function (c) {
    return {
      "&": "&",
      "<": "<",
      ">": ">",
      '"': """,
      "'": "'"
    }[c];
  });
}

function toggleDir() {
  document.documentElement.dir =
    document.documentElement.dir === "rtl" ? "ltr" : "rtl";
}

function setRole(nextRole) {
  role = nextRole;
  step = 1;
  if (role === "doctor") simBase = forms.doctor.baseFee;
  if (role === "radiology") simBase = forms.radiology.baseFee;
  if (role === "nurse") simBase = forms.nurse.baseFee;

  ["doctor", "radiology", "nurse", "sim"].forEach(function (id) {
    const el = document.getElementById("tab-" + id);
    if (!el) return;
    if (id === role) {
      el.className =
        "p-3 rounded-xl bg-white text-slate-900 font-bold text-xs text-left border-2 border-emerald-500";
    } else {
      el.className =
        "p-3 rounded-xl bg-slate-900 text-slate-200 font-bold text-xs text-left border border-slate-800";
    }
  });
  renderView();
}

function autoFill() {
  if (role === "sim") {
    simKm = Math.floor(5 + Math.random() * 15);
    renderView();
    return;
  }
  if (role === "doctor") {
    forms.doctor = {
      fullName: "Dr. Omar Khaled",
      nationalId: "29405120101234",
      phone: "01012345678",
      governorate: "Cairo",
      licenseNumber: "DOC-10293",
      workplace: "Cleopatra Hospital",
      signature: "Omar Khaled",
      agreed: true,
      baseFee: 450,
      perKm: 15
    };
  } else if (role === "radiology") {
    forms.radiology = {
      fullName: "Karim Samy",
      nationalId: "29508190105511",
      phone: "01122334455",
      governorate: "Cairo",
      licenseNumber: "RAD-88412",
      workplace: "Cairo Scan",
      signature: "Karim Samy",
      agreed: true,
      baseFee: 600,
      perKm: 20
    };
  } else {
    forms.nurse = {
      fullName: "Sara Tarek",
      nationalId: "29703102108890",
      phone: "01299887766",
      governorate: "Giza",
      licenseNumber: "NRS-55109",
      workplace: "Dar Al Fouad",
      signature: "Sara Tarek",
      agreed: true,
      baseFee: 250,
      perKm: 10
    };
  }
  renderView();
}

function prevStep() {
  if (step > 1) {
    step--;
    renderView();
  }
}

function nextStep() {
  const f = forms[role];
  if (step === 1) {
    if (!f.fullName.trim() || !f.nationalId.trim() || !f.phone.trim()) {
      alert("Please fill Name, National ID, and Phone (or click Auto-Fill).");
      return;
    }
    step = 2;
    renderView();
    return;
  }
  submitForm();
}

async function submitForm() {
  if (busy) return;
  if (!client) {
    alert("Supabase client not initialized.");
    return;
  }
  const f = forms[role];
  if (!f.licenseNumber.trim() || !f.agreed || !f.signature.trim()) {
    alert("Please enter License Number, signature, and check agreement.");
    return;
  }

  busy = true;
  renderView();

  const dbRole = role === "radiology" ? "xray_tech" : role;
  const payload = {
    role: dbRole,
    status: "pending",
    full_name: f.fullName.trim(),
    national_id: f.nationalId.trim(),
    phone: f.phone.trim(),
    governorate: f.governorate,
    license_number: f.licenseNumber.trim(),
    details: {
      workplace: f.workplace,
      signature: f.signature,
      baseFee: f.baseFee,
      perKm: f.perKm
    }
  };

  const res = await client.from("provider_applications").insert([payload]);
  busy = false;

  if (res.error) {
    alert("Supabase Error: " + res.error.message);
    renderView();
    return;
  }

  if (session) await loadApps();
  document.getElementById("viewFooter").classList.add("hidden");
  document.getElementById("viewBody").innerHTML =
    '<div class="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 text-center space-y-2">' +
    '<div class="font-extrabold text-emerald-900">Application Submitted</div>' +
    '<div class="text-xs text-emerald-800">' +
    esc(payload.full_name) +
    " (" +
    esc(dbRole) +
    ") saved as pending.</div>" +
    '<button type="button" onclick="resetView()" class="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold">New Application</button>' +
    "</div>";
}

function resetView() {
  step = 1;
  document.getElementById("viewFooter").classList.remove("hidden");
  renderView();
}

function renderView() {
  const banner = document.getElementById("banner");
  const body = document.getElementById("viewBody");
  const footer = document.getElementById("viewFooter");
  const nextBtn = document.getElementById("nextStepBtn");
  const prevBtn = document.getElementById("prevStepBtn");

  if (role === "sim") {
    banner.className =
      "bg-slate-900 text-white p-4 flex items-center justify-between";
    document.getElementById("bannerTitle").textContent =
      "Client Bidding & 30% Split";
    document.getElementById("bannerSub").textContent =
      "70% Provider / 30% MedDrive";
    footer.classList.add("hidden");
    const total = Number(simBase || 0) + Number(simKm || 0) * 15;
    const comm = Math.round(total * 0.3);
    body.innerHTML =
      '<label class="block text-xs font-bold">Distance (km): ' +
      simKm +
      "</label>" +
      '<input type="range" min="1" max="30" value="' +
      simKm +
      '" oninput="simKm=Number(this.value);renderView();" class="w-full" />' +
      '<label class="block text-xs font-bold">Base Offer (EGP)</label>' +
      '<input type="number" value="' +
      simBase +
      '" oninput="simBase=Number(this.value)||0;renderView();" class="w-full px-3 py-2 rounded-xl border text-sm font-bold" />' +
      '<div class="p-3 rounded-xl bg-slate-900 text-white text-xs space-y-1">' +
      "<div>Total Fare: <strong>" +
      total +
      " EGP</strong></div>" +
      '<div class="text-rose-300">30% Commission: -' +
      comm +
      " EGP</div>" +
      '<div class="text-emerald-400 font-bold">70% Payout: ' +
      (total - comm) +
      " EGP</div>" +
      "</div>";
    return;
  }

  footer.classList.remove("hidden");
  prevBtn.disabled = step === 1 || busy;
  nextBtn.disabled = busy;
  nextBtn.textContent = busy
    ? "Saving..."
    : step === 2
      ? "Submit Application"
      : "Next";

  const labels = {
    doctor: "Doctor Registration",
    radiology: "X-Ray Tech Registration",
    nurse: "Nurse Registration"
  };
  const colors = {
    doctor: "bg-emerald-700",
    radiology: "bg-cyan-800",
    nurse: "bg-rose-700"
  };
  banner.className =
    (colors[role] || "bg-emerald-700") +
    " text-white p-4 flex items-center justify-between";
  document.getElementById("bannerTitle").textContent = labels[role];
  document.getElementById("bannerSub").textContent = "Step " + step + " of 2";

  const f = forms[role];
  if (step === 1) {
    body.innerHTML =
      '<div><label class="block text-xs font-bold mb-1">Full Name *</label><input type="text" value="' +
      esc(f.fullName) +
      '" oninput="forms[role].fullName=this.value" class="w-full px-3 py-2 rounded-xl border text-sm" /></div>' +
      '<div><label class="block text-xs font-bold mb-1">National ID (14 digits) *</label><input type="text" maxlength="14" value="' +
      esc(f.nationalId) +
      '" oninput="forms[role].nationalId=this.value" class="w-full px-3 py-2 rounded-xl border text-sm font-mono" /></div>' +
      '<div><label class="block text-xs font-bold mb-1">Phone *</label><input type="tel" value="' +
      esc(f.phone) +
      '" oninput="forms[role].phone=this.value" class="w-full px-3 py-2 rounded-xl border text-sm font-mono" /></div>' +
      '<div><label class="block text-xs font-bold mb-1">Governorate</label><select onchange="forms[role].governorate=this.value" class="w-full px-3 py-2 rounded-xl border text-xs bg-white">' +
      ["Cairo", "Giza", "Alexandria", "Dakahlia", "Sharqia"]
        .map(function (g) {
          return (
            '<option value="' +
            g +
            '"' +
            (f.governorate === g ? " selected" : "") +
            ">" +
            g +
            "</option>"
          );
        })
        .join("") +
      "</select></div>";
  } else {
    body.innerHTML =
      '<div><label class="block text-xs font-bold mb-1">Syndicate / License No. *</label><input type="text" value="' +
      esc(f.licenseNumber) +
      '" oninput="forms[role].licenseNumber=this.value" class="w-full px-3 py-2 rounded-xl border text-sm font-mono" /></div>' +
      '<div><label class="block text-xs font-bold mb-1">Hospital / Clinic / Center</label><input type="text" value="' +
      esc(f.workplace) +
      '" oninput="forms[role].workplace=this.value" class="w-full px-3 py-2 rounded-xl border text-sm" /></div>' +
      '<div class="grid grid-cols-2 gap-2">' +
      '<div><label class="block text-xs font-bold mb-1">Base Fee (EGP)</label><input type="number" value="' +
      esc(f.baseFee) +
      '" oninput="forms[role].baseFee=Number(this.value)||0" class="w-full px-3 py-2 rounded-xl border text-sm font-bold" /></div>' +
      '<div><label class="block text-xs font-bold mb-1">Per KM (EGP)</label><input type="number" value="' +
      esc(f.perKm) +
      '" oninput="forms[role].perKm=Number(this.value)||0" class="w-full px-3 py-2 rounded-xl border text-sm font-bold" /></div>' +
      "</div>" +
      '<div><label class="block text-xs font-bold mb-1">Signature *</label><input type="text" value="' +
      esc(f.signature) +
      '" oninput="forms[role].signature=this.value" class="w-full px-3 py-2 rounded-xl border text-sm" /></div>' +
      '<label class="flex items-center gap-2 text-xs font-bold"><input type="checkbox"' +
      (f.agreed ? " checked" : "") +
      ' onchange="forms[role].agreed=this.checked" /><span>I agree to terms & 30% platform commission</span></label>';
  }
}

async function openAdminModal() {
  document.getElementById("adminModal").classList.remove("hidden");
  if (client && !session) {
    const res = await client.auth.getSession();
    session = res.data ? res.data.session : null;
  }
  if (session) await loadApps();
  renderAdmin();
}

function closeAdminModal() {
  document.getElementById("adminModal").classList.add("hidden");
}

async function loginAdmin(e) {
  e.preventDefault();
  if (!client) return;
  const email = document.getElementById("admEmail").value.trim();
  const password = document.getElementById("admPass").value;
  authError = "";
  const res = await client.auth.signInWithPassword({
    email: email,
    password: password
  });
  if (res.error) {
    authError = res.error.message;
    renderAdmin();
    return;
  }
  session = res.data.session;
  await loadApps();
  renderAdmin();
}

async function logoutAdmin() {
  if (!client) return;
  await client.auth.signOut();
  session = null;
  apps = [];
  document.getElementById("adminCount").textContent = "0";
  renderAdmin();
}

async function loadApps() {
  if (!client || !session) return;
  const res = await client
    .from("provider_applications")
    .select("*")
    .order("created_at", { ascending: false });
  if (res.error) {
    alert("Load error: " + res.error.message);
    return;
  }
  apps = res.data || [];
  document.getElementById("adminCount").textContent = String(apps.length);
}

async function setAppStatus(id, status) {
  if (!client || !session) return;
  const res = await client
    .from("provider_applications")
    .update({ status: status })
    .eq("id", id);
  if (res.error) {
    alert("Update error: " + res.error.message);
    return;
  }
  await loadApps();
  renderAdmin();
}

function renderAdmin() {
  const box = document.getElementById("adminContent");
  if (!session) {
    box.innerHTML =
      '<form onsubmit="loginAdmin(event)" class="space-y-2.5 max-w-sm mx-auto">' +
      (authError
        ? '<div class="p-2 rounded bg-rose-100 text-rose-800 font-bold">' +
          esc(authError) +
          "</div>"
        : "") +
      '<input id="admEmail" type="email" required value="approvals@meddriveegypt.com" class="w-full px-3 py-2 rounded-xl border" />' +
      '<input id="admPass" type="password" required placeholder="Password" class="w-full px-3 py-2 rounded-xl border" />' +
      '<button type="submit" class="w-full py-2 rounded-xl bg-emerald-600 text-white font-bold">Sign In</button>' +
      "</form>";
    return;
  }

  box.innerHTML =
    '<div class="flex items-center justify-between bg-slate-900 text-white p-3 rounded-xl">' +
    "<span>" +
    esc(session.user && session.user.email ? session.user.email : "Admin") +
    "</span>" +
    '<div class="flex gap-2">' +
    '<button type="button" onclick="loadApps().then(renderAdmin)" class="px-2.5 py-1 rounded bg-slate-800 font-bold">Refresh</button>' +
    '<button type="button" onclick="logoutAdmin()" class="px-2.5 py-1 rounded bg-rose-600 font-bold">Sign Out</button>' +
    "</div>" +
    "</div>" +
    (apps.length === 0
      ? '<div class="p-4 text-center text-slate-500">No applications yet.</div>'
      : apps
          .map(function (r) {
            return (
              '<div class="p-3 rounded-xl border bg-slate-50 flex flex-wrap items-center justify-between gap-2">' +
              '<div><div class="font-bold">' +
              esc(r.full_name) +
              " - " +
              esc(r.role) +
              ' - <span class="text-amber-700">' +
              esc(r.status) +
              "</span></div>" +
              '<div class="text-slate-600">' +
              esc(r.governorate) +
              " - " +
              esc(r.phone) +
              " - Lic: " +
              esc(r.license_number) +
              "</div></div>" +
              '<div class="flex gap-1.5">' +
              '<button type="button" onclick="setAppStatus(\'' +
              esc(r.id) +
              '\', \'approved\')" class="px-2.5 py-1 rounded bg-emerald-600 text-white font-bold">Approve</button>' +
              '<button type="button" onclick="setAppStatus(\'' +
              esc(r.id) +
              '\', \'rejected\')" class="px-2.5 py-1 rounded bg-rose-600 text-white font-bold">Reject</button>' +
              "</div>" +
              "</div>"
            );
          })
          .join(""));
}

(async function start() {
  renderView();
  const statusEl = document.getElementById("sbStatus");
  if (!client) {
    if (statusEl) statusEl.textContent = "Supabase SDK unavailable";
    return;
  }
  if (statusEl) statusEl.textContent = "Connected to Supabase";
  const res = await client.auth.getSession();
  session = res.data ? res.data.session : null;
  if (session) await loadApps();
})();