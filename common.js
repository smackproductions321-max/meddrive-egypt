const CFG = window.MD_CONFIG;
const sb = window.supabase ? window.supabase.createClient(CFG.url, CFG.key) : null;

function store(k, v) {
  try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {}
  return null;
}
let lang = store("md_lang") || "ar";

const STR = {
  en: {
    title: "Join MedDrive", sub: "Registration for doctors, X-ray technicians and nurses",
    email: "Email", password: "Password (8+ characters)", signin: "Sign in", signup: "Create account",
    have: "I already have an account", noacc: "New here? Create an account", forgot: "Forgot password?",
    resetSent: "Check your email for the reset link.", needEmail: "Enter your email first.",
    newPass: "New password", savePass: "Save password", passSaved: "Password updated.",
    confirm: "Check your email to confirm your account, then sign in.", signout: "Sign out",
    s1: "1. Your details", s2: "2. Your documents", s3: "3. Submit",
    role: "Profession", doctor: "Doctor", xray_tech: "X-ray technician", nurse: "Nurse",
    full_name_ar: "Full name in Arabic (as on ID)", full_name_en: "Full name in English",
    national_id: "National ID (14 digits)", phone: "Mobile (01xxxxxxxxx)", governorate: "Governorate",
    address: "Home address", license_number: "Syndicate / license number", specialty: "Specialty",
    workplace: "Current workplace", years_experience: "Years of experience",
    coverage_areas: "Areas you can visit", save: "Save details", saved: "Saved.",
    saveFirst: "Save your details first, then upload.", docsHint: "PDF or clear photos, up to 10 MB each. You can add several files to each item.",
    add: "Add file", uploading: "Uploading…", view: "View", del: "Delete", delAsk: "Delete this file?",
    required: "Required", optional: "Optional", docName: "What is this document? (optional)",
    tooBig: "File is larger than 10 MB.", badType: "Only PDF, JPG, PNG, WEBP or HEIC files.",
    declare: "I confirm that all details and documents are true and mine, and I agree that MedDrive stores and reviews them to verify my registration.",
    sign: "Type your full name as signature", submit: "Submit for review",
    tick: "Tick the declaration and type your name.", missing: "Still missing: ",
    draft: "Not submitted yet", pending: "Under review", changes_requested: "Changes needed",
    approved: "Approved", rejected: "Rejected",
    locked: "Your application is locked while under review or decided.",
    badNid: "National ID is not valid: 14 digits, starting with your birth date.",
    badPhone: "Enter an Egyptian mobile number: 11 digits starting 010, 011, 012 or 015.",
    badField: "Please complete: ", dupNid: "This National ID is already registered.",
    err: "Something went wrong: ", noSb: "Could not reach the server. Check your connection and reload."
  },
  ar: {
    title: "انضم إلى ميد درايف", sub: "تسجيل الأطباء وفنيي الأشعة والتمريض",
    email: "البريد الإلكتروني", password: "كلمة المرور (8 أحرف على الأقل)", signin: "تسجيل الدخول", signup: "إنشاء حساب",
    have: "لدي حساب بالفعل", noacc: "مستخدم جديد؟ أنشئ حساباً", forgot: "نسيت كلمة المرور؟",
    resetSent: "راجع بريدك لرابط تغيير كلمة المرور.", needEmail: "اكتب بريدك الإلكتروني أولاً.",
    newPass: "كلمة المرور الجديدة", savePass: "حفظ كلمة المرور", passSaved: "تم تغيير كلمة المرور.",
    confirm: "راجع بريدك لتأكيد الحساب ثم سجل الدخول.", signout: "تسجيل الخروج",
    s1: "١. بياناتك", s2: "٢. مستنداتك", s3: "٣. الإرسال",
    role: "المهنة", doctor: "طبيب", xray_tech: "فني أشعة", nurse: "تمريض",
    full_name_ar: "الاسم بالكامل بالعربية (كما في البطاقة)", full_name_en: "الاسم بالكامل بالإنجليزية",
    national_id: "الرقم القومي (14 رقم)", phone: "رقم المحمول (01xxxxxxxxx)", governorate: "المحافظة",
    address: "عنوان السكن", license_number: "رقم النقابة / الترخيص", specialty: "التخصص",
    workplace: "جهة العمل الحالية", years_experience: "سنوات الخبرة",
    coverage_areas: "المناطق التي يمكنك زيارتها", save: "حفظ البيانات", saved: "تم الحفظ.",
    saveFirst: "احفظ بياناتك أولاً ثم ارفع المستندات.", docsHint: "ملفات PDF أو صور واضحة، بحد أقصى 10 ميجا للملف. يمكنك إضافة أكثر من ملف لكل بند.",
    add: "إضافة ملف", uploading: "جارٍ الرفع…", view: "عرض", del: "حذف", delAsk: "حذف هذا الملف؟",
    required: "مطلوب", optional: "اختياري", docName: "ما هو هذا المستند؟ (اختياري)",
    tooBig: "حجم الملف أكبر من 10 ميجا.", badType: "مسموح فقط بملفات PDF أو JPG أو PNG أو WEBP أو HEIC.",
    declare: "أقر بأن جميع البيانات والمستندات صحيحة وتخصني، وأوافق على أن تحتفظ ميد درايف بها وتراجعها للتحقق من تسجيلي.",
    sign: "اكتب اسمك بالكامل كتوقيع", submit: "إرسال للمراجعة",
    tick: "وافق على الإقرار واكتب اسمك.", missing: "ما زال ينقصك: ",
    draft: "لم يتم الإرسال بعد", pending: "قيد المراجعة", changes_requested: "مطلوب تعديلات",
    approved: "تم القبول", rejected: "مرفوض",
    locked: "طلبك مغلق للتعديل أثناء المراجعة أو بعد القرار.",
    badNid: "الرقم القومي غير صحيح: 14 رقم يبدأ بتاريخ ميلادك.",
    badPhone: "اكتب رقم محمول مصري: 11 رقم يبدأ بـ 010 أو 011 أو 012 أو 015.",
    badField: "من فضلك أكمل: ", dupNid: "هذا الرقم القومي مسجل بالفعل.",
    err: "حدث خطأ: ", noSb: "تعذر الاتصال بالخادم. تأكد من الإنترنت وأعد تحميل الصفحة."
  }
};
const t = (k) => STR[lang][k] || k;

const GOVS = ["القاهرة|Cairo","الجيزة|Giza","الإسكندرية|Alexandria","القليوبية|Qalyubia","الدقهلية|Dakahlia","الشرقية|Sharqia","الغربية|Gharbia","المنوفية|Monufia","البحيرة|Beheira","كفر الشيخ|Kafr El Sheikh","دمياط|Damietta","بورسعيد|Port Said","الإسماعيلية|Ismailia","السويس|Suez","شمال سيناء|North Sinai","جنوب سيناء|South Sinai","الفيوم|Faiyum","بني سويف|Beni Suef","المنيا|Minya","أسيوط|Asyut","سوهاج|Sohag","قنا|Qena","الأقصر|Luxor","أسوان|Aswan","البحر الأحمر|Red Sea","الوادي الجديد|New Valley","مطروح|Matrouh"].map((s) => s.split("|"));

// All page content is built with text nodes, so user input is never parsed as HTML.
function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k in el && k !== "list") el[k] = v;
    else el.setAttribute(k, v);
  }
  el.append(...kids.flat(Infinity).filter((x) => x !== null && x !== undefined && x !== false));
  return el;
}

let toastTimer;
function toast(msg, bad) {
  const box = document.getElementById("toast");
  box.textContent = msg;
  box.className = bad ? "show bad" : "show";
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (box.className = ""), bad ? 8000 : 3500);
}

async function openFile(path) {
  const win = window.open("", "_blank"); // opened before the await so phones don't block it
  const { data, error } = await sb.storage.from(CFG.bucket).createSignedUrl(path, 300);
  if (error) { if (win) win.close(); return toast(t("err") + error.message, true); }
  if (win) { win.opener = null; win.location = data.signedUrl; }
  else window.location = data.signedUrl;
}
