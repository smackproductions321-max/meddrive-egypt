var SUPABASE_URL = "https://jyokhztqekfthykkczoc.supabase.co";
var SUPABASE_KEY = "sb_publishable_YbxRIdC9_S0KBROws6qQBg_XN2b0t8E";

var sbClient = null;
try {
  if (window.supabase && typeof window.supabase.createClient === "function") {
    sbClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  }
} catch (err) {
  sbClient = null;
}

var currentRole = "doctor";
var currentStep = 1;
var isSubmitting = false;
var expandedView = false;
var adminSession = null;
var adminError = "";
var submissions = [];
var simDistance = 10;
var simBase = 450;

var GOVERNORATES = [
  "Cairo (القاهرة)",
  "Giza (الجيزة)",
  "Alexandria (الإسكندرية)",
  "Qalyubia (القليوبية)",
  "Dakahlia (الدقهلية)",
  "Sharqia (الشرقية)",
  "Gharbia (الغربية)",
  "Monufia (المنوفية)",
  "Beheira (البحيرة)",
  "Faiyum (الفيوم)",
  "Beni Suef (بني سويف)",
  "Minya (المنيا)",
  "Asyut (أسيوط)",
  "Sohag (سوهاج)",
  "Qena (قنا)",
  "Luxor (الأقصر)",
  "Aswan (أسوان)"
];

var DISTRICTS = [
  "Heliopolis (مصر الجديدة)",
  "Nasr City (مدينة نصر)",
  "New Cairo / 5th Settlement (التجمع الخامس)",
  "Maadi (المعادي)",
  "Dokki & Mohandessin (الدقي والمهندسين)",
  "Sheikh Zayed & 6th of October (الشيخ زايد وأكتوبر)",
  "Zamalek (الزمالك)",
  "Haram & Faisal (الهرم وفيصل)"
];

var formData = {
  doctor: {
    nameEn: "",
    nameAr: "",
    nationalId: "",
    phone: "",
    governorate: "Cairo (القاهرة)",
    district: "Heliopolis (مصر الجديدة)",
    address: "",
    gps: "30.0897° N, 31.3282° E",
    license: "",
    specialty: "Internal Medicine (باطنة)",
    workplace: "",
    equipment: "Digital Stethoscope, BP & Pulse Oximeter",
    idFile: "",
    syndicateFile: "",
    licenseFile: "",
    signature: "",
    legalApproved: false,
    termsAgreed: false,
    baseFee: 450,
    perKm: 15,
    zones: ["Heliopolis (مصر الجديدة)", "Nasr City (مدينة نصر)"]
  },
  radiology: {
    nameEn: "",
    nameAr: "",
    nationalId: "",
    phone: "",
    governorate: "Cairo (القاهرة)",
    district: "Nasr City (مدينة نصر)",
    address: "",
    gps: "30.0561° N, 31.3301° E",
    license: "",
    specialty: "Portable Digital X-Ray & Ultrasound (أشعة متنقلة وسونار)",
    workplace: "",
    equipment: "Portable DR Unit, Lead Apron & Thyroid Shield",
    idFile: "",
    syndicateFile: "",
    licenseFile: "",
    signature: "",
    legalApproved: false,
    termsAgreed: false,
    baseFee: 600,
    perKm: 20,
    zones: ["Nasr City (مدينة نصر)", "Heliopolis (مصر الجديدة)"]
  },
  nurse: {
    nameEn: "",
    nameAr: "",
    nationalId: "",
    phone: "",
    governorate: "Giza (الجيزة)",
    district: "Dokki & Mohandessin (الدقي والمهندسين)",
    address: "",
    gps: "30.0385° N, 31.2118° E",
    license: "",
    specialty: "Home Care, IV Cannulation & Wound Dressing (رعاية منزلية)",
    workplace: "",
    equipment: "Nursing Kit, Sterile Dressing & IV Supplies",
    idFile: "",
    syndicateFile: "",
    licenseFile: "",
    signature: "",
    legalApproved: false,
    termsAgreed: false,
    baseFee: 250,
    perKm: 10,
    zones: ["Dokki & Mohandessin (الدقي والمهندسين)", "Zamalek (الزمالك)"]
  }
};

function esc(val) {
  return String(val || "").replace(/[&<>"']/g, function (ch) {
    return {
      "&": "&",
      "<": "<",
      ">": ">",
      '"': """,
      "'": "'"
    }[ch];
  });
}

function showNotice(title, msg) {
  var box = document.getElementById("noticeBox");
  document.getElementById("noticeTitle").textContent = title;
  document.getElementById("noticeMsg").textContent = msg;
  box.classList.remove("hidden");
  clearTimeout(window._noticeTimer);
  window._noticeTimer = setTimeout(function () {
    box.classList.add("hidden");
  }, 4200);
}

function toggleLang() {
  var isRtl = document.documentElement.dir === "rtl";
  document.documentElement.dir = isRtl ? "ltr" : "rtl";
  document.getElementById("langBtn").textContent = isRtl ? "العربية (RTL)" : "English (LTR)";
}

function toggleViewport() {
  expandedView = !expandedView;
  var shell = document.getElementById("phoneShell");
  var btn = document.getElementById("viewBtn");
  if (expandedView) {
    shell.className = "w-full max-w-5xl bg-slate-50 rounded-3xl border-2 border-slate-700 shadow-2xl overflow-hidden flex flex-col min-h-[680px]";
    btn.textContent = "Mobile Frame";
  } else {
    shell.className = "w-full max-w-[460px] bg-slate-50 rounded-[2.25rem] border-[8px] border-slate-800 shadow-2xl overflow-hidden flex flex-col min-h-[700px]";
    btn.textContent = "Desktop Expand";
  }
}

function selectRole(nextRole) {
  currentRole = nextRole;
  currentStep = 1;
  if (nextRole === "doctor") simBase = formData.doctor.baseFee;
  if (nextRole === "radiology") simBase = formData.radiology.baseFee;
  if (nextRole === "nurse") simBase = formData.nurse.baseFee;

  var tabs = ["doctor", "radiology", "nurse", "simulator"];
  for (var i = 0; i < tabs.length; i++) {
    var t = tabs[i];
    var el = document.getElementById("tab-" + t);
    if (!el) continue;
    if (t === currentRole) {
      el.className = "p-3 rounded-xl bg-white text-slate-900 font-bold text-xs text-left border-2 border-emerald-500 flex items-center gap-2.5";
    } else {
      el.className = "p-3 rounded-xl bg-slate-900 text-slate-200 font-bold text-xs text-left border border-slate-800 flex items-center gap-2.5";
    }
  }
  renderApp();
}

function jumpStep(stepNum) {
  if (currentRole === "simulator") return;
  if (stepNum > currentStep && !validateStep(currentStep)) return;
  currentStep = stepNum;
  renderApp();
}

function prevStep() {
  if (currentStep > 1) {
    currentStep--;
    renderApp();
  }
}

function nextStep() {
  if (currentStep < 4) {
    if (!validateStep(currentStep)) return;
    currentStep++;
    renderApp();
    document.getElementById("formBody").scrollTop = 0;
  } else {
    if (!validateStep(4)) return;
    submitApplication();
  }
}

function cleanNationalId(inputEl) {
  var digits = "";
  for (var i = 0; i < inputEl.value.length; i++) {
    var c = inputEl.value.charAt(i);
    if (c >= "0" && c <= "9" && digits.length < 14) {
      digits += c;
    }
  }
  inputEl.value = digits;
  formData[currentRole].nationalId = digits;
}

function validateStep(stepNum) {
  var d = formData[currentRole];
  if (stepNum === 1) {
    if (!d.nameEn.trim() && !d.nameAr.trim()) {
      showNotice("Missing Name", "Enter full name or click Auto-Fill.");
      return false;
    }
    if (d.nationalId.trim().length !== 14) {
      showNotice("Invalid National ID", "Egyptian National ID must be 14 digits.");
      return false;
    }
    if (!d.phone.trim() || !d.address.trim()) {
      showNotice("Missing Contact/Address", "Enter mobile phone and street address.");
      return false;
    }
  }
  if (stepNum === 2) {
    if (!d.license.trim() || !d.workplace.trim()) {
      showNotice("Missing Credentials", "Enter syndicate/license number and workplace.");
      return false;
    }
  }
  if (stepNum === 3) {
    if (!d.signature.trim() || !d.legalApproved || !d.termsAgreed) {
      showNotice("Approval Required", "Type your signature and check both legal & commission boxes.");
      return false;
    }
  }
  if (stepNum === 4) {
    if (!d.zones || d.zones.length === 0) {
      showNotice("Coverage Zone Required", "Select at least one service district.");
      return false;
    }
  }
  return true;
}

function autoFillForm() {
  if (currentRole === "simulator") {
    simDistance = Math.floor(4 + Math.random() * 18);
    renderApp();
    return;
  }
  if (currentRole === "doctor") {
    formData.doctor = {
      nameEn: "Dr. Omar Khaled Hassan",
      nameAr: "د. عمر خالد حسن",
      nationalId: "29405120101234",
      phone: "01012345678",
      governorate: "Cairo (القاهرة)",
      district: "Heliopolis (مصر الجديدة)",
      address: "24 El-Ahram St, Heliopolis, Cairo",
      gps: "30.0897° N, 31.3282° E",
      license: "SYN-204918",
      specialty: "Internal Medicine (باطنة)",
      workplace: "Cleopatra Hospital",
      equipment: "Digital Stethoscope, BP & Pulse Oximeter",
      idFile: "national_id.pdf",
      syndicateFile: "syndicate_card.pdf",
      licenseFile: "moh_license.pdf",
      signature: "د. عمر خالد حسن",
      legalApproved: true,
      termsAgreed: true,
      baseFee: 450,
      perKm: 15,
      zones: ["Heliopolis (مصر الجديدة)", "Nasr City (مدينة نصر)"]
    };
  } else if (currentRole === "radiology") {
    formData.radiology = {
      nameEn: "Karim Samy Mahmoud",
      nameAr: "كريم سامي محمود",
      nationalId: "29508190105511",
      phone: "01122334455",
      governorate: "Cairo (القاهرة)",
      district: "Nasr City (مدينة نصر)",
      address: "18 Makram Ebeid St, Nasr City, Cairo",
      gps: "30.0561° N, 31.3301° E",
      license: "RAD-ENRRA-7741",
      specialty: "Portable Digital X-Ray & Ultrasound (أشعة متنقلة وسونار)",
      workplace: "Cairo Scan Center",
      equipment: "Portable DR Unit, Lead Apron & Thyroid Shield",
      idFile: "national_id.pdf",
      syndicateFile: "health_syndicate.pdf",
      licenseFile: "enrra_license.pdf",
      signature: "كريم سامي محمود",
      legalApproved: true,
      termsAgreed: true,
      baseFee: 600,
      perKm: 20,
      zones: ["Nasr City (مدينة نصر)", "New Cairo / 5th Settlement (التجمع الخامس)"]
    };
  } else {
    formData.nurse = {
      nameEn: "Sara Tarek Ibrahim",
      nameAr: "سارة طارق إبراهيم",
      nationalId: "29703102108890",
      phone: "01299887766",
      governorate: "Giza (الجيزة)",
      district: "Dokki & Mohandessin (الدقي والمهندسين)",
      address: "12 El-Tahrir St, Dokki, Giza",
      gps: "30.0385° N, 31.2118° E",
      license: "NRS-551029",
      specialty: "Home Care, IV Cannulation & Wound Dressing (رعاية منزلية)",
      workplace: "Dar Al Fouad Hospital",
      equipment: "Nursing Kit, Sterile Dressing & IV Supplies",
      idFile: "national_id.pdf",
      syndicateFile: "nursing_syndicate.pdf",
      licenseFile: "moh_nursing_license.pdf",
      signature: "سارة طارق إبراهيم",
      legalApproved: true,
      termsAgreed: true,
      baseFee: 250,
      perKm: 10,
      zones: ["Dokki & Mohandessin (الدقي والمهندسين)", "Zamalek (الزمالك)"]
    };
  }
  renderApp();
  showNotice("Auto-Filled", "Sample application data populated.");
}

async function submitApplication() {
  if (isSubmitting) return;
  if (!sbClient) {
    showNotice("Supabase Unavailable", "Check network access to Supabase JS SDK.");
    return;
  }

  isSubmitting = true;
  renderApp();

  var d = formData[currentRole];
  var dbRole = currentRole === "radiology" ? "xray_tech" : currentRole;
  var payload = {
    role: dbRole,
    status: "pending",
    full_name: (d.nameEn || d.nameAr).trim(),
    national_id: d.nationalId.trim(),
    phone: d.phone.trim(),
    governorate: d.governorate,
    license_number: d.license.trim(),
    details: {
      nameAr: d.nameAr.trim(),
      nameEn: d.nameEn.trim(),
      district: d.district,
      address: d.address.trim(),
      gps: d.gps,
      specialty: d.specialty,
      workplace: d.workplace.trim(),
      equipment: d.equipment.trim(),
      documents: {
        idFile: d.idFile,
        syndicateFile: d.syndicateFile,
        licenseFile: d.licenseFile
      },
      signature: d.signature.trim(),
      legalApproved: d.legalApproved,
      termsAgreed: d.termsAgreed,
      baseFee: Number(d.baseFee) || 0,
      perKm: Number(d.perKm) || 0,
      zones: d.zones
    }
  };

  var res = await sbClient.from("provider_applications").insert([payload]);
  isSubmitting = false;

  if (res.error) {
    showNotice("Submission Failed", res.error.message);
    renderApp();
    return;
  }

  showNotice("Submitted", "Application saved to Supabase.");
  if (adminSession) {
    await loadSubmissions();
  }

  document.getElementById("stepBar").classList.add("hidden");
  document.getElementById("formFooter").classList.add("hidden");
  document.getElementById("formBody").innerHTML =
    '<div class="bg-white rounded-2xl p-5 border-2 border-emerald-500 shadow text-center space-y-3">' +
      '<div class="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 text-2xl font-extrabold flex items-center justify-center mx-auto">✓</div>' +
      '<h3 class="font-extrabold text-base text-slate-900">Application Submitted</h3>' +
      '<p class="text-xs text-slate-600"><strong>' + esc(payload.full_name) + '</strong> (' + esc(dbRole) + ') is now <strong>pending</strong> review.</p>' +
      '<div class="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-left space-y-1">' +
        '<div><span class="text-slate-500">Governorate:</span> <strong>' + esc(payload.governorate) + '</strong></div>' +
        '<div><span class="text-slate-500">License / Syndicate:</span> <strong class="font-mono">' + esc(payload.license_number) + '</strong></div>' +
        '<div><span class="text-slate-500">Pricing:</span> <strong>' + esc(payload.details.baseFee) + ' EGP + ' + esc(payload.details.perKm) + '/km</strong></div>' +
      '</div>' +
      '<button type="button" onclick="resetFlow()" class="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs">Submit Another Application</button>' +
    '</div>';
}

function resetFlow() {
  currentStep = 1;
  document.getElementById("stepBar").classList.remove("hidden");
  document.getElementById("formFooter").classList.remove("hidden");
  renderApp();
}

function buildSelectOptions(list, selectedValue) {
  var html = "";
  for (var i = 0; i < list.length; i++) {
    var item = list[i];
    var sel = item === selectedValue ? " selected" : "";
    html += '<option value="' + esc(item) + '"' + sel + '>' + esc(item) + '</option>';
  }
  return html;
}

function toggleZone(zoneName) {
  var zones = formData[currentRole].zones;
  var idx = zones.indexOf(zoneName);
  if (idx > -1) {
    zones.splice(idx, 1);
  } else {
    zones.push(zoneName);
  }
  renderApp();
}

function setFileName(fieldKey, inputEl) {
  if (inputEl.files && inputEl.files[0]) {
    formData[currentRole][fieldKey] = inputEl.files[0].name;
    renderApp();
  }
}

function renderApp() {
  var banner = document.getElementById("banner");
  var stepBar = document.getElementById("stepBar");
  var footer = document.getElementById("formFooter");
  var body = document.getElementById("formBody");

  if (currentRole === "simulator") {
    banner.className = "bg-gradient-to-r from-slate-900 to-amber-900 text-white px-5 py-4";
    document.getElementById("bannerTag").textContent = "MARKETPLACE SIMULATOR";
    document.getElementById("bannerTitle").textContent = "Client Bidding & 30% Split";
    document.getElementById("bannerSub").textContent = "Distance fare + 70% provider / 30% MedDrive";
    stepBar.classList.add("hidden");
    footer.classList.add("hidden");

    var rate = currentRole === "radiology" ? 20 : 15;
    var total = (Number(simBase) || 0) + (Number(simDistance) || 0) * rate;
    var commission = Math.round(total * 0.30);
    var payout = total - commission;

    body.innerHTML =
      '<div class="bg-white rounded-2xl p-4 border border-slate-200 space-y-3">' +
        '<div class="flex justify-between text-xs font-bold"><span>Distance:</span><span class="font-mono">' + simDistance + ' km (' + rate + ' EGP/km)</span></div>' +
        '<input type="range" min="1" max="35" value="' + simDistance + '" oninput="simDistance=Number(this.value);renderApp();" class="w-full accent-emerald-600" />' +
        '<div><label class="block text-xs font-bold mb-1">Base Visit Offer (EGP)</label>' +
        '<input type="number" value="' + esc(simBase) + '" oninput="simBase=Number(this.value)||0;renderApp();" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold" /></div>' +
        '<div class="bg-slate-900 text-white rounded-xl p-3.5 text-xs space-y-1.5">' +
          '<div class="flex justify-between"><span>Total Fare:</span><strong class="text-sm">' + total + ' EGP</strong></div>' +
          '<div class="flex justify-between text-rose-300"><span>MedDrive Commission (30%):</span><span>-' + commission + ' EGP</span></div>' +
          '<div class="flex justify-between text-emerald-400 font-extrabold text-sm border-t border-slate-700 pt-1.5"><span>Provider Payout (70%):</span><span>' + payout + ' EGP</span></div>' +
        '</div>' +
      '</div>';
    return;
  }

  stepBar.classList.remove("hidden");
  footer.classList.remove("hidden");

  var roleMeta = {
    doctor: { cls: "bg-gradient-to-r from-emerald-700 to-teal-600 text-white px-5 py-4", tag: "MEDDRIVE DOCTOR PORTAL", title: "Doctor Registration" },
    radiology: { cls: "bg-gradient-to-r from-cyan-800 to-blue-700 text-white px-5 py-4", tag: "MEDDRIVE X-RAY PORTAL", title: "X-Ray Technician Registration" },
    nurse: { cls: "bg-gradient-to-r from-rose-700 to-pink-600 text-white px-5 py-4", tag: "MEDDRIVE NURSE PORTAL", title: "Nurse Registration" }
  };
  var meta = roleMeta[currentRole];
  banner.className = meta.cls;
  document.getElementById("bannerTag").textContent = meta.tag;
  document.getElementById("bannerTitle").textContent = meta.title;
  document.getElementById("bannerSub").textContent = "Step " + currentStep + " of 4";
  document.getElementById("stepCounter").textContent = "Step " + currentStep + " / 4";

  for (var s = 1; s <= 4; s++) {
    var sBtn = document.getElementById("step-" + s);
    if (!sBtn) continue;
    sBtn.className = s === currentStep
      ? "py-1.5 px-2 rounded-lg bg-white text-slate-900 truncate shadow"
      : "py-1.5 px-2 rounded-lg bg-white/20 text-white truncate";
  }

  var backBtn = document.getElementById("backBtn");
  var nextBtn = document.getElementById("nextBtn");
  backBtn.disabled = currentStep === 1 || isSubmitting;
  nextBtn.disabled = isSubmitting;
  nextBtn.textContent = isSubmitting ? "Saving..." : (currentStep === 4 ? "Submit Application" : "Next →");

  var d = formData[currentRole];

  if (currentStep === 1) {
    body.innerHTML =
      '<div class="bg-white rounded-2xl p-4 border border-slate-200 space-y-3">' +
        '<h3 class="font-extrabold text-sm text-slate-900">1. Identity, Contact & Location</h3>' +
        '<div><label class="block text-xs font-bold mb-1">Full Name (English) *</label>' +
        '<input type="text" value="' + esc(d.nameEn) + '" oninput="formData[currentRole].nameEn=this.value;" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" placeholder="e.g. Dr. Omar Khaled" /></div>' +
        '<div><label class="block text-xs font-bold mb-1">Full Name (Arabic) الاسم بالعربية</label>' +
        '<input type="text" dir="rtl" value="' + esc(d.nameAr) + '" oninput="formData[currentRole].nameAr=this.value;" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" placeholder="الاسم الثلاثي أو الرباعي" /></div>' +
        '<div class="grid grid-cols-2 gap-2.5">' +
          '<div><label class="block text-xs font-bold mb-1">National ID (14 digits) *</label>' +
          '<input type="text" value="' + esc(d.nationalId) + '" oninput="cleanNationalId(this);" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono" placeholder="29xxxxxxxxxxxx" /></div>' +
          '<div><label class="block text-xs font-bold mb-1">Mobile Phone *</label>' +
          '<input type="tel" value="' + esc(d.phone) + '" oninput="formData[currentRole].phone=this.value;" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono" placeholder="010xxxxxxxx" /></div>' +
        '</div>' +
        '<div class="grid grid-cols-2 gap-2.5">' +
          '<div><label class="block text-xs font-bold mb-1">Governorate</label>' +
          '<select onchange="formData[currentRole].governorate=this.value;" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">' + buildSelectOptions(GOVERNORATES, d.governorate) + '</select></div>' +
          '<div><label class="block text-xs font-bold mb-1">District</label>' +
          '<select onchange="formData[currentRole].district=this.value;" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">' + buildSelectOptions(DISTRICTS, d.district) + '</select></div>' +
        '</div>' +
        '<div><label class="block text-xs font-bold mb-1">Street Address *</label>' +
        '<input type="text" value="' + esc(d.address) + '" oninput="formData[currentRole].address=this.value;" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" placeholder="Building, street, neighborhood" /></div>' +
        '<div class="bg-slate-100 rounded-xl p-2.5 flex items-center justify-between text-xs">' +
          '<span class="font-mono font-bold text-slate-700">GPS: ' + esc(d.gps) + '</span>' +
          '<button type="button" onclick="formData[currentRole].gps=(29.98+Math.random()*0.12).toFixed(4)+\'° N, \'+(31.20+Math.random()*0.25).toFixed(4)+\'° E\';renderApp();" class="px-2.5 py-1 rounded-lg bg-slate-900 text-white font-bold">Pin GPS</button>' +
        '</div>' +
      '</div>';
  } else if (currentStep === 2) {
    body.innerHTML =
      '<div class="bg-white rounded-2xl p-4 border border-slate-200 space-y-3">' +
        '<h3 class="font-extrabold text-sm text-slate-900">2. Credentials, Workplace & Gear</h3>' +
        '<div><label class="block text-xs font-bold mb-1">Syndicate / MOH / Radiation License No. *</label>' +
        '<input type="text" value="' + esc(d.license) + '" oninput="formData[currentRole].license=this.value;" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono" placeholder="Registration / License ID" /></div>' +
        '<div><label class="block text-xs font-bold mb-1">Specialty / Clinical Scope</label>' +
        '<input type="text" value="' + esc(d.specialty) + '" oninput="formData[currentRole].specialty=this.value;" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" /></div>' +
        '<div><label class="block text-xs font-bold mb-1">Hospital / Clinic / Center *</label>' +
        '<input type="text" value="' + esc(d.workplace) + '" oninput="formData[currentRole].workplace=this.value;" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" placeholder="Current workplace" /></div>' +
        '<div><label class="block text-xs font-bold mb-1">Portable Equipment / Supplies</label>' +
        '<input type="text" value="' + esc(d.equipment) + '" oninput="formData[currentRole].equipment=this.value;" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" /></div>' +
      '</div>';
  } else if (currentStep === 3) {
    var docs = [
      { key: "idFile", label: "National ID Copy (صورة البطاقة)" },
      { key: "syndicateFile", label: "Syndicate Card (كارنيه النقابة)" },
      { key: "licenseFile", label: "Practice / Radiation License (الترخيص)" }
    ];
    var docHtml = "";
    for (var i = 0; i < docs.length; i++) {
      var item = docs[i];
      var fname = d[item.key];
      docHtml +=
        '<div class="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50">' +
          '<div class="text-xs overflow-hidden">' +
            '<div class="font-bold text-slate-800 truncate">' + esc(item.label) + '</div>' +
            '<div class="font-mono text-[11px] text-emerald-700 truncate">' + (fname ? "📎 " + esc(fname) : "No file selected") + '</div>' +
          '</div>' +
          '<label class="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold cursor-pointer shrink-0">' +
            'Attach<input type="file" accept="image/*,.pdf" class="hidden" onchange="setFileName(\'' + item.key + '\', this);" />' +
          '</label>' +
        '</div>';
    }

    body.innerHTML =
      '<div class="bg-white rounded-2xl p-4 border border-slate-200 space-y-3">' +
        '<h3 class="font-extrabold text-sm text-slate-900">3. Documents & Medico-Legal Approval</h3>' +
        docHtml +
        '<div class="p-3 rounded-xl border border-amber-300 bg-amber-50/70 space-y-2">' +
          '<div class="text-xs font-extrabold text-slate-900">Medico-Legal & Commission Agreement</div>' +
          '<p class="text-[11px] text-slate-700">I confirm my identity, syndicate/license details, and equipment declarations are accurate, and I accept MedDrive Egypt\'s 30% platform commission.</p>' +
          '<input type="text" value="' + esc(d.signature) + '" oninput="formData[currentRole].signature=this.value;" class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold" placeholder="Type full name as signature *" />' +
          '<label class="flex items-center gap-2 text-xs font-bold text-slate-900 cursor-pointer">' +
            '<input type="checkbox"' + (d.legalApproved ? " checked" : "") + ' onchange="formData[currentRole].legalApproved=this.checked;" class="w-4 h-4 accent-emerald-600" />' +
            '<span>I approve the medico-legal declaration *</span>' +
          '</label>' +
          '<label class="flex items-center gap-2 text-xs font-bold text-slate-900 cursor-pointer">' +
            '<input type="checkbox"' + (d.termsAgreed ? " checked" : "") + ' onchange="formData[currentRole].termsAgreed=this.checked;" class="w-4 h-4 accent-emerald-600" />' +
            '<span>I agree to the 30% platform commission & terms *</span>' +
          '</label>' +
        '</div>' +
      '</div>';
  } else {
    var total10 = (Number(d.baseFee) || 0) + 10 * (Number(d.perKm) || 0);
    var comm10 = Math.round(total10 * 0.30);
    var payout10 = total10 - comm10;

    var zoneButtons = "";
    for (var z = 0; z < DISTRICTS.length; z++) {
      var dist = DISTRICTS[z];
      var active = d.zones.indexOf(dist) > -1;
      zoneButtons +=
        '<button type="button" onclick="toggleZone(\'' + esc(dist) + '\');" class="px-2.5 py-1 rounded-xl text-[11px] font-bold border ' +
        (active ? "bg-slate-900 text-emerald-400 border-slate-900" : "bg-slate-50 text-slate-700 border-slate-300") + '">' +
        (active ? "✓ " : "+ ") + esc(dist) + '</button>';
    }

    body.innerHTML =
      '<div class="bg-white rounded-2xl p-4 border border-slate-200 space-y-3">' +
        '<h3 class="font-extrabold text-sm text-slate-900">4. Visit Rates & Coverage Zones</h3>' +
        '<div class="grid grid-cols-2 gap-2.5">' +
          '<div><label class="block text-xs font-bold mb-1">Base Visit Fee (EGP)</label>' +
          '<input type="number" value="' + esc(d.baseFee) + '" oninput="formData[currentRole].baseFee=Number(this.value)||0;renderApp();" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold" /></div>' +
          '<div><label class="block text-xs font-bold mb-1">Per KM Rate (EGP)</label>' +
          '<input type="number" value="' + esc(d.perKm) + '" oninput="formData[currentRole].perKm=Number(this.value)||0;renderApp();" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold" /></div>' +
        '</div>' +
        '<div class="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs space-y-1">' +
          '<div class="font-extrabold text-emerald-900">Sample 10 km Visit:</div>' +
          '<div class="flex justify-between"><span>Total Fare:</span><strong>' + total10 + ' EGP</strong></div>' +
          '<div class="flex justify-between text-rose-700"><span>30% Commission:</span><span>-' + comm10 + ' EGP</span></div>' +
          '<div class="flex justify-between text-emerald-800 font-extrabold border-t border-emerald-200 pt-1"><span>70% Provider Payout:</span><span>' + payout10 + ' EGP</span></div>' +
        '</div>' +
        '<div><label class="block text-xs font-bold mb-1.5">Coverage Districts *</label>' +
        '<div class="flex flex-wrap gap-1.5">' + zoneButtons + '</div></div>' +
      '</div>';
  }
}

async function openAdminModal() {
  document.getElementById("adminModal").classList.remove("hidden");
  if (sbClient && !adminSession) {
    var res = await sbClient.auth.getSession();
    adminSession = res.data ? res.data.session : null;
  }
  if (adminSession) {
    await loadSubmissions();
  }
  renderAdminModal();
}

function closeAdminModal() {
  document.getElementById("adminModal").classList.add("hidden");
}

async function loginAdmin(evt) {
  evt.preventDefault();
  if (!sbClient) return;
  var email = document.getElementById("admEmail").value.trim();
  var password = document.getElementById("admPass").value;
  adminError = "";
  var res = await sbClient.auth.signInWithPassword({ email: email, password: password });
  if (res.error) {
    adminError = res.error.message;
    renderAdminModal();
    return;
  }
  adminSession = res.data.session;
  await loadSubmissions();
  renderAdminModal();
}

async function logoutAdmin() {
  if (!sbClient) return;
  await sbClient.auth.signOut();
  adminSession = null;
  submissions = [];
  document.getElementById("adminBadge").textContent = "0";
  renderAdminModal();
}

async function loadSubmissions() {
  if (!sbClient || !adminSession) return;
  var res = await sbClient
    .from("provider_applications")
    .select("*")
    .order("created_at", { ascending: false });
  if (res.error) {
    showNotice("Admin Load Error", res.error.message);
    return;
  }
  submissions = res.data || [];
  document.getElementById("adminBadge").textContent = String(submissions.length);
}

async function updateSubmissionStatus(id, status) {
  if (!sbClient || !adminSession) return;
  var res = await sbClient
    .from("provider_applications")
    .update({ status: status })
    .eq("id", id);
  if (res.error) {
    showNotice("Update Error", res.error.message);
    return;
  }
  await loadSubmissions();
  renderAdminModal();
  showNotice("Updated", "Status set to " + status + ".");
}

function renderAdminModal() {
  var body = document.getElementById("adminBody");
  if (!adminSession) {
    body.innerHTML =
      '<form onsubmit="loginAdmin(event)" class="max-w-sm mx-auto bg-white p-5 rounded-2xl border border-slate-200 space-y-3">' +
        '<h4 class="font-extrabold text-sm text-slate-900">Admin Sign In</h4>' +
        (adminError ? '<div class="p-2.5 rounded-xl bg-rose-50 text-rose-700 font-bold">' + esc(adminError) + '</div>' : '') +
        '<input id="admEmail" type="email" required value="approvals@meddriveegypt.com" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />' +
        '<input id="admPass" type="password" required placeholder="Password" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />' +
        '<button type="submit" class="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-xs">Sign In</button>' +
      '</form>';
    return;
  }

  var listHtml = "";
  if (submissions.length === 0) {
    listHtml = '<div class="bg-white p-5 rounded-2xl border text-center text-slate-500 font-bold">No applications found.</div>';
  } else {
    for (var i = 0; i < submissions.length; i++) {
      var r = submissions[i];
      listHtml +=
        '<div class="bg-white p-4 rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between gap-2">' +
          '<div>' +
            '<div class="font-extrabold text-sm text-slate-900">' + esc(r.full_name) + ' • <span class="text-indigo-700">' + esc(r.role) + '</span></div>' +
            '<div class="text-slate-600">' + esc(r.governorate) + ' • ' + esc(r.phone) + ' • ID: ' + esc(r.national_id) + ' • Lic: ' + esc(r.license_number) + '</div>' +
          '</div>' +
          '<div class="flex items-center gap-2">' +
            '<span class="px-2.5 py-1 rounded-full font-bold bg-amber-100 text-amber-800">' + esc(r.status) + '</span>' +
            '<button type="button" onclick="updateSubmissionStatus(\'' + esc(r.id) + '\', \'approved\')" class="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold">Approve</button>' +
            '<button type="button" onclick="updateSubmissionStatus(\'' + esc(r.id) + '\', \'rejected\')" class="px-2.5 py-1.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 font-bold">Reject</button>' +
          '</div>' +
        '</div>';
    }
  }

  body.innerHTML =
    '<div class="flex items-center justify-between bg-slate-900 text-white px-4 py-2.5 rounded-2xl">' +
      '<span>Signed in: <strong>' + esc(adminSession.user && adminSession.user.email ? adminSession.user.email : "Admin") + '</strong></span>' +
      '<div class="flex gap-2">' +
        '<button type="button" onclick="loadSubmissions().then(renderAdminModal)" class="px-3 py-1 rounded-lg bg-slate-800 font-bold">Refresh</button>' +
        '<button type="button" onclick="logoutAdmin()" class="px-3 py-1 rounded-lg bg-rose-600 font-bold">Sign Out</button>' +
      '</div>' +
    '</div>' +
    listHtml;
}

(async function initApp() {
  renderApp();
  var badge = document.getElementById("sbBadge");
  if (!sbClient) {
    if (badge) badge.textContent = "Supabase SDK Missing";
    return;
  }
  if (badge) badge.textContent = "Supabase Connected";
  try {
    var res = await sbClient.auth.getSession();
    adminSession = res.data ? res.data.session : null;
    if (adminSession) {
      await loadSubmissions();
    }
  } catch (e) {
    if (badge) badge.textContent = "Session Check Failed";
  }
})();