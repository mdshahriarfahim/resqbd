import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

type Lang = "en" | "bn";

const dict = {
  appTag: { en: "Emergency Incident & Volunteer Dispatch", bn: "জরুরি ঘটনা ও স্বেচ্ছাসেবক প্রেরণ" },
  switchRole: { en: "Demo role", bn: "ডেমো ভূমিকা" },
  logout: { en: "Log out", bn: "লগ আউট" },
  login: { en: "Log in", bn: "লগ ইন" },
  phone: { en: "Phone", bn: "ফোন" },
  password: { en: "Password", bn: "পাসওয়ার্ড" },
  signInAs: { en: "Quick sign in as", bn: "দ্রুত লগ ইন করুন" },
  ADMIN: { en: "Admin", bn: "অ্যাডমিন" },
  CITIZEN: { en: "Citizen", bn: "নাগরিক" },
  VOLUNTEER: { en: "Volunteer", bn: "স্বেচ্ছাসেবক" },
  heroTitle: { en: "Every second counts.", bn: "প্রতিটি সেকেন্ড মূল্যবান।" },
  heroSub: {
    en: "Report emergencies, dispatch the nearest verified volunteer, and track the response live.",
    bn: "জরুরি অবস্থা জানান, নিকটতম যাচাইকৃত স্বেচ্ছাসেবক পাঠান এবং সরাসরি সাড়া দেখুন।",
  },
  serverUrl: { en: "Server URL", bn: "সার্ভার URL" },
  save: { en: "Save", bn: "সংরক্ষণ" },
  sos: { en: "Emergency SOS", bn: "জরুরি SOS" },
  type: { en: "Incident type", bn: "ঘটনার ধরন" },
  severity: { en: "Severity", bn: "তীব্রতা" },
  description: { en: "What is happening?", bn: "কী ঘটছে?" },
  contact: { en: "Contact number (optional)", bn: "যোগাযোগ নম্বর (ঐচ্ছিক)" },
  address: { en: "Address / landmark", bn: "ঠিকানা / চিহ্ন" },
  district: { en: "District", bn: "জেলা" },
  useGps: { en: "Use my GPS", bn: "আমার GPS ব্যবহার" },
  pinHint: { en: "Tap the map to move the pin", bn: "পিন সরাতে ম্যাপে ট্যাপ করুন" },
  send: { en: "Send SOS", bn: "SOS পাঠান" },
  sending: { en: "Sending…", bn: "পাঠানো হচ্ছে…" },
  myIncidents: { en: "My incidents", bn: "আমার ঘটনা" },
  none: { en: "Nothing here yet.", bn: "এখনো কিছু নেই।" },
  cancel: { en: "Cancel", bn: "বাতিল" },
  cancelConfirm: { en: "Cancel this incident?", bn: "এই ঘটনা বাতিল করবেন?" },
  priority: { en: "Priority", bn: "অগ্রাধিকার" },
  available: { en: "Available for dispatch", bn: "প্রেরণের জন্য প্রস্তুত" },
  online: { en: "Online", bn: "অনলাইন" },
  offline: { en: "Offline", bn: "অফলাইন" },
  locationSync: { en: "Location sharing", bn: "লোকেশন শেয়ার" },
  newOffer: { en: "New emergency assignment", bn: "নতুন জরুরি দায়িত্ব" },
  accept: { en: "Accept", bn: "গ্রহণ" },
  decline: { en: "Decline", bn: "প্রত্যাখ্যান" },
  expiresIn: { en: "Expires in", bn: "মেয়াদ শেষ" },
  activeAssignment: { en: "Active assignment", bn: "সক্রিয় দায়িত্ব" },
  noActive: { en: "No active assignment. Stay online to receive offers.", bn: "কোনো সক্রিয় দায়িত্ব নেই। অফার পেতে অনলাইনে থাকুন।" },
  directions: { en: "Directions", bn: "দিকনির্দেশ" },
  markEnRoute: { en: "I'm on the way", bn: "আমি রওনা দিয়েছি" },
  markOnScene: { en: "Arrived on scene", bn: "ঘটনাস্থলে পৌঁছেছি" },
  markCompleted: { en: "Mark completed", bn: "সম্পন্ন" },
  history: { en: "History", bn: "ইতিহাস" },
  distance: { en: "Distance", bn: "দূরত্ব" },
  match: { en: "Match score", bn: "ম্যাচ স্কোর" },
  overview: { en: "Overview", bn: "সারসংক্ষেপ" },
  incidents: { en: "Incidents", bn: "ঘটনা" },
  users: { en: "Users", bn: "ব্যবহারকারী" },
  volunteers: { en: "Volunteers", bn: "স্বেচ্ছাসেবক" },
  scoring: { en: "Scoring", bn: "স্কোরিং" },
  openIncidents: { en: "Open incidents", bn: "খোলা ঘটনা" },
  needsAttention: { en: "Needs attention", bn: "মনোযোগ প্রয়োজন" },
  activeVols: { en: "Available volunteers", bn: "উপলব্ধ স্বেচ্ছাসেবক" },
  verifiedVols: { en: "Verified volunteers", bn: "যাচাইকৃত স্বেচ্ছাসেবক" },
  avgAccept: { en: "Avg. minutes to accept", bn: "গ্রহণে গড় মিনিট" },
  avgResolve: { en: "Avg. minutes to resolve", bn: "সমাধানে গড় মিনিট" },
  liveMap: { en: "Live map", bn: "লাইভ ম্যাপ" },
  rematch: { en: "Rematch", bn: "পুনরায় ম্যাচ" },
  close: { en: "Close", bn: "বন্ধ" },
  verified: { en: "Verified", bn: "যাচাইকৃত" },
  active: { en: "Active", bn: "সক্রিয়" },
  notifications: { en: "Notifications", bn: "বিজ্ঞপ্তি" },
  markAllRead: { en: "Mark all read", bn: "সব পড়া হয়েছে" },
  live: { en: "Live", bn: "লাইভ" },
  disconnected: { en: "Offline", bn: "সংযোগ নেই" },
  soundOn: { en: "Enable alert sound", bn: "সতর্ক শব্দ চালু" },
  signIn: { en: "Sign In", bn: "সাইন ইন" },
  signUp: { en: "Sign Up", bn: "সাইন আপ" },
  emailOrPhone: { en: "Email or phone number", bn: "ইমেইল বা ফোন নম্বর" },
  noAccount: { en: "Don't have an account?", bn: "অ্যাকাউন্ট নেই?" },
  haveAccount: { en: "Already have an account?", bn: "অ্যাকাউন্ট আছে?" },
  adminDefault: { en: "Use default admin login", bn: "ডিফল্ট অ্যাডমিন লগইন" },
  citizenNoLogin: { en: "Citizens don't need an account — report an emergency now", bn: "নাগরিকদের অ্যাকাউন্ট লাগবে না — এখনই জরুরি রিপোর্ট করুন" },
  teamSignUp: { en: "Register a volunteer community", bn: "ভলান্টিয়ার কমিউনিটি নিবন্ধন" },
  orgName: { en: "Organization / team name", bn: "সংগঠন / দলের নাম" },
  coordinator: { en: "Coordinator name", bn: "সমন্বয়কারীর নাম" },
  whatsapp: { en: "WhatsApp / hotline number", bn: "হোয়াটসঅ্যাপ / হটলাইন নম্বর" },
  upazila: { en: "Upazila", bn: "উপজেলা" },
  union: { en: "Union / ward", bn: "ইউনিয়ন / ওয়ার্ড" },
  teamSize: { en: "Active team members", bn: "সক্রিয় সদস্য সংখ্যা" },
  services: { en: "Response services", bn: "সেবা ও সক্ষমতা" },
  confirmPassword: { en: "Confirm password", bn: "পাসওয়ার্ড নিশ্চিত করুন" },
  reporterName: { en: "Your name", bn: "আপনার নাম" },
  livePhoto: { en: "Live camera photo", bn: "লাইভ ক্যামেরার ছবি" },
  openCamera: { en: "Open camera", bn: "ক্যামেরা চালু করুন" },
  capture: { en: "Capture photo", bn: "ছবি তুলুন" },
  retake: { en: "Retake", bn: "আবার তুলুন" },
  stopCamera: { en: "Close camera", bn: "ক্যামেরা বন্ধ" },
  missingName: { en: "Missing person's name & age", bn: "নিখোঁজ ব্যক্তির নাম ও বয়স" },
  lastSeen: { en: "Last seen place & time", bn: "সর্বশেষ যেখানে ও যখন দেখা গেছে" },
  appearance: { en: "Clothing & identifying features", bn: "পোশাক ও শনাক্তকরণ বৈশিষ্ট্য" },
} as const;

export type TKey = keyof typeof dict;

const I18nCtx = createContext<{ lang: Lang; setLang: (l: Lang) => void; t: (k: TKey | string) => string }>({
  lang: "en",
  setLang: () => {},
  t: (k) => String(k),
});

const statusBn: Record<string, string> = {
  REPORTED: "রিপোর্ট হয়েছে", PRIORITIZED: "অগ্রাধিকার নির্ধারিত", MATCHING: "খোঁজা হচ্ছে", ASSIGNED: "দায়িত্ব দেওয়া",
  ACCEPTED: "গৃহীত", EN_ROUTE: "পথে", ON_SCENE: "ঘটনাস্থলে", RESOLVED: "সমাধান", CLOSED: "বন্ধ", CANCELLED: "বাতিল",
  ESCALATED: "এস্কেলেটেড", COMPLETED: "সম্পন্ন", OFFERED: "অফার", DECLINED: "প্রত্যাখ্যাত", EXPIRED: "মেয়াদোত্তীর্ণ",
  FIRE: "আগুন", FLOOD: "বন্যা", ROAD_ACCIDENT: "সড়ক দুর্ঘটনা", MEDICAL: "চিকিৎসা", CYCLONE: "ঘূর্ণিঝড়",
  BUILDING_COLLAPSE: "ভবন ধস", MISSING_PERSON: "নিখোঁজ ব্যক্তি", OTHER: "অন্যান্য", LOW: "নিম্ন", MEDIUM: "মাঝারি", HIGH: "উচ্চ", CRITICAL: "সংকটজনক",
};

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  useEffect(() => {
    const s = localStorage.getItem("resq_lang");
    if (s === "bn" || s === "en") setLangState(s);
  }, []);
  const setLang = (l: Lang) => {
    setLangState(l);
    localStorage.setItem("resq_lang", l);
  };
  const t = (k: string) => {
    const e = (dict as any)[k];
    if (e) return e[lang];
    if (lang === "bn" && statusBn[k]) return statusBn[k];
    return k.replace(/_/g, " ");
  };
  return <I18nCtx.Provider value={{ lang, setLang, t }}>{children}</I18nCtx.Provider>;
}

export const useI18n = () => useContext(I18nCtx);
