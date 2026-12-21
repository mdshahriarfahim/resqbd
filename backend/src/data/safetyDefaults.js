// Built-in starting content for every safety guide. Admins can edit/replace all of it.
// Emergency numbers: 999 = national emergency service (police, fire, ambulance),
// 102 = Fire Service & Civil Defence hotline, 02223355555 = Dhaka central control room.
import { FIRE_EXTRAS, BASE_EXTRAS } from "./safetyExtras.js";

const t = (en, bn) => ({ en, bn });

const LABELS = {
  FIRE: t("Fire", "অগ্নিকাণ্ড"),
  FLOOD: t("Flood", "বন্যা"),
  ROAD_ACCIDENT: t("Road accident", "সড়ক দুর্ঘটনা"),
  MEDICAL: t("Medical emergency", "চিকিৎসা জরুরি অবস্থা"),
  CYCLONE: t("Cyclone", "ঘূর্ণিঝড়"),
  BUILDING_COLLAPSE: t("Building collapse", "ভবন ধস"),
  MISSING_PERSON: t("Missing person", "নিখোঁজ ব্যক্তি"),
  OTHER: t("Other emergency", "অন্যান্য জরুরি অবস্থা"),
};

const SHOW_ALL = {
  video: true, dos: true, steps: true, equipment: true, checklists: true, numbers: true, stations: true, faqs: true,
  gallery: true, advisories: true, stats: true, risk: true, plan: true, quiz: true, share: true,
};
const NUMBER_999 = {
  name: t("National Emergency Service (Police, Fire, Ambulance)", "জাতীয় জরুরি সেবা (পুলিশ, ফায়ার, অ্যাম্বুলেন্স)"),
  number: "999",
  note: t("Available 24/7 from anywhere in Bangladesh", "সারা বাংলাদেশ থেকে ২৪ ঘণ্টা"),
};

const base = (label) => ({
  title: t(`${label.en} safety guide`, `${label.bn} নিরাপত্তা নির্দেশিকা`),
  tagline: t("Stay calm. Stay safe. Call for help.", "শান্ত থাকুন। নিরাপদ থাকুন। সাহায্য ডাকুন।"),
  intro: t(
    "Basic guidance for this emergency. In danger to life, call 999 first.",
    "এই জরুরি অবস্থার জন্য প্রাথমিক নির্দেশনা। জীবনের ঝুঁকি থাকলে আগে ৯৯৯-এ কল করুন."
  ),
  heroImageUrl: "",
  video: { mode: "none", url: "", title: t("", "") },
  dos: [
    t("Stay calm and move to a safe place", "শান্ত থাকুন এবং নিরাপদ স্থানে যান"),
    t("Call 999 and share your exact location", "৯৯৯-এ কল করে আপনার সঠিক অবস্থান জানান"),
    t("Follow the instructions of responders", "উদ্ধারকর্মীদের নির্দেশ মেনে চলুন"),
  ],
  donts: [
    t("Do not put yourself in danger to save belongings", "জিনিসপত্র বাঁচাতে নিজেকে ঝুঁকিতে ফেলবেন না"),
    t("Do not spread unverified information", "যাচাই না করা তথ্য ছড়াবেন না"),
  ],
  stepGroups: [],
  equipment: { title: t("", ""), intro: t("", ""), items: [] },
  checklists: [],
  numbers: [NUMBER_999],
  faqs: [],
  show: { ...SHOW_ALL },
});

const FIRE = {
  title: t("Fire Safety Guide", "অগ্নি নিরাপত্তা নির্দেশিকা"),
  tagline: t("Stay calm. Get out. Call for help.", "শান্ত থাকুন। বেরিয়ে আসুন। সাহায্য ডাকুন।"),
  intro: t(
    "Fires spread fast, and smoke can be more dangerous than flames. This guide explains what to do before, during and after a fire. Learn it now and share it with your family and workplace.",
    "আগুন খুব দ্রুত ছড়ায় এবং অনেক সময় আগুনের চেয়ে ধোঁয়া বেশি বিপজ্জনক হয়। এই নির্দেশিকায় আগুন লাগার আগে, আগুন লাগলে এবং পরে কী করতে হবে তা বলা হয়েছে। এখনই শিখে নিন এবং পরিবার ও কর্মস্থলের সবাইকে জানান।"
  ),
  heroImageUrl: "",
  video: { mode: "none", url: "", title: t("Fire safety video", "অগ্নি নিরাপত্তা ভিডিও") },
  dos: [
    t("Raise the alarm and shout “Fire!” so everyone can leave", "অ্যালার্ম বাজান এবং “আগুন!” বলে চিৎকার করে সবাইকে সতর্ক করুন"),
    t("Call 999 or the Fire Service hotline 102 and give your exact address", "৯৯৯ বা ফায়ার সার্ভিসের হটলাইন ১০২-এ কল করে সঠিক ঠিকানা জানান"),
    t("Leave at once by the nearest safe exit and stay outside", "নিকটতম নিরাপদ পথ দিয়ে এখনই বেরিয়ে আসুন এবং বাইরে অবস্থান করুন"),
    t("Stay low and crawl under the smoke, where the air is cleaner", "ধোঁয়া থাকলে মাথা নিচু করে হামাগুড়ি দিন, নিচে বাতাস তুলনামূলক পরিষ্কার থাকে"),
    t("Cover your nose and mouth with a wet cloth", "ভেজা কাপড় দিয়ে নাক ও মুখ ঢেকে নিন"),
    t("Touch a closed door with the back of your hand first. If it is hot, do not open it", "দরজা খোলার আগে হাতের পিঠ দিয়ে ছুঁয়ে দেখুন; গরম হলে খুলবেন না"),
    t("Close doors behind you to slow the spread of fire and smoke", "পেছনের দরজা বন্ধ করে আসুন, এতে আগুন ও ধোঁয়া ছড়ানো ধীর হয়"),
    t("If your clothes catch fire: Stop, Drop and Roll", "পোশাকে আগুন ধরলে: থামুন, মাটিতে শুয়ে পড়ুন ও গড়াগড়ি দিন"),
    t("Meet at a fixed assembly point and count everyone", "নির্দিষ্ট জমায়েত স্থানে একত্র হয়ে সবাইকে গুনে নিন"),
    t("If trapped, seal door gaps with wet cloth, go to a window and signal for help", "আটকে গেলে দরজার ফাঁক ভেজা কাপড়ে বন্ধ করে জানালার কাছে গিয়ে সাহায্যের জন্য সংকেত দিন"),
  ],
  donts: [
    t("Do not use the lift. Use the stairs", "লিফট ব্যবহার করবেন না, সিঁড়ি ব্যবহার করুন"),
    t("Do not go back inside for belongings or pets", "জিনিসপত্র বা পোষা প্রাণীর জন্য ভেতরে ফিরে যাবেন না"),
    t("Do not throw water on an electrical, oil or gas fire", "বৈদ্যুতিক, তেল বা গ্যাসের আগুনে পানি ঢালবেন না"),
    t("Do not hide under beds or inside cupboards", "খাট বা আলমারির নিচে লুকাবেন না"),
    t("Do not run if your clothes are on fire", "পোশাকে আগুন ধরলে দৌড়াবেন না"),
    t("Do not open doors or windows needlessly; fresh air can feed the fire", "অকারণে দরজা বা জানালা খুলবেন না, নতুন বাতাস আগুন বাড়াতে পারে"),
    t("If you smell gas, do not touch switches or light a flame", "গ্যাসের গন্ধ পেলে সুইচ ছোঁবেন না বা আগুন জ্বালাবেন না"),
  ],
  stepGroups: [
    {
      title: t("RACE: your first moves", "RACE: প্রথম করণীয়"),
      intro: t("Four quick steps to remember when you discover a fire.", "আগুন দেখলে মনে রাখার মতো চারটি দ্রুত ধাপ।"),
      steps: [
        { title: t("R · Rescue", "R · উদ্ধার"), body: t("Help anyone in immediate danger, but only if it is safe for you to do so.", "বিপদে থাকা মানুষকে সাহায্য করুন, তবে শুধু আপনার নিজের জন্য নিরাপদ হলে।") },
        { title: t("A · Alarm", "A · সতর্কতা"), body: t("Activate the fire alarm and call 999 or 102.", "ফায়ার অ্যালার্ম বাজান এবং ৯৯৯ বা ১০২-এ কল করুন।") },
        { title: t("C · Contain", "C · আটকানো"), body: t("Close doors and windows to slow the fire. Do not lock them.", "আগুনের বিস্তার ধীর করতে দরজা-জানালা বন্ধ করুন, তালা দেবেন না।") },
        { title: t("E · Evacuate", "E · বেরিয়ে যাওয়া"), body: t("Leave by the nearest exit. Try to put out a small fire only if you are trained and your way out is behind you.", "নিকটতম পথে বেরিয়ে যান। ছোট আগুন নেভানোর চেষ্টা কেবল প্রশিক্ষিত হলে এবং পালানোর পথ পেছনে থাকলে করুন।") },
      ],
    },
    {
      title: t("Stop, Drop and Roll", "থামুন, শুয়ে পড়ুন, গড়াগড়ি দিন"),
      intro: t("If your clothes catch fire, do this immediately.", "পোশাকে আগুন ধরলে সঙ্গে সঙ্গে এটি করুন।"),
      steps: [
        { title: t("Stop", "থামুন"), body: t("Do not run. Running feeds the flames.", "দৌড়াবেন না, দৌড়ালে আগুন বাড়ে।") },
        { title: t("Drop", "শুয়ে পড়ুন"), body: t("Drop to the ground and cover your face with your hands.", "মাটিতে শুয়ে পড়ুন এবং দুই হাতে মুখ ঢাকুন।") },
        { title: t("Roll", "গড়াগড়ি দিন"), body: t("Roll over and over until the flames are out.", "আগুন না নেভা পর্যন্ত গড়াগড়ি দিন।") },
        { title: t("Cool the burn", "পোড়া স্থান ঠান্ডা করুন"), body: t("Cool the burn under running water for 20 minutes, then get medical help.", "পোড়া স্থান ২০ মিনিট প্রবাহিত পানির নিচে ঠান্ডা করুন, তারপর চিকিৎসকের সাহায্য নিন।") },
      ],
    },
    {
      title: t("If you are trapped", "আটকে গেলে করণীয়"),
      intro: t("When you cannot get out, protect yourself and make yourself seen.", "বের হতে না পারলে নিজেকে রক্ষা করুন এবং নিজের অবস্থান জানান দিন।"),
      steps: [
        { title: t("Move away", "দূরে সরুন"), body: t("Go to a room away from the fire and close the door.", "আগুন থেকে দূরের কোনো ঘরে গিয়ে দরজা বন্ধ করুন।") },
        { title: t("Seal the gaps", "ফাঁক বন্ধ করুন"), body: t("Block gaps under and around the door with wet cloth to keep smoke out.", "ধোঁয়া ঠেকাতে দরজার নিচের ও পাশের ফাঁক ভেজা কাপড়ে বন্ধ করুন।") },
        { title: t("Signal for help", "সাহায্যের সংকেত দিন"), body: t("Go to a window, wave a bright cloth or use a light, and call 999 or 102 with your exact location.", "জানালার কাছে গিয়ে উজ্জ্বল কাপড় নাড়ুন বা আলো জ্বালান এবং ৯৯৯ বা ১০২-এ সঠিক অবস্থান জানান।") },
        { title: t("Stay low", "নিচু থাকুন"), body: t("Stay close to the floor where the air is clearer and keep talking to the emergency operator.", "মেঝের কাছাকাছি থাকুন, সেখানে বাতাস পরিষ্কার, এবং জরুরি অপারেটরের সঙ্গে কথা চালিয়ে যান।") },
      ],
    },
    {
      title: t("If you smell gas (LPG)", "গ্যাসের গন্ধ পেলে (এলপিজি)"),
      intro: t("Gas leaks can cause fires and explosions. Act quietly and quickly.", "গ্যাস লিক থেকে আগুন ও বিস্ফোরণ হতে পারে। শান্তভাবে কিন্তু দ্রুত কাজ করুন।"),
      steps: [
        { title: t("No sparks", "স্ফুলিঙ্গ নয়"), body: t("Do not touch switches, lighters or phones near the leak.", "লিকের কাছে সুইচ, লাইটার বা ফোন ব্যবহার করবেন না।") },
        { title: t("Shut the gas", "গ্যাস বন্ধ করুন"), body: t("If it is safe, close the regulator or cylinder valve.", "নিরাপদ হলে রেগুলেটর বা সিলিন্ডারের ভালভ বন্ধ করুন।") },
        { title: t("Ventilate", "বাতাস চলাচল করান"), body: t("Open doors and windows to let the gas escape.", "গ্যাস বেরিয়ে যেতে দরজা-জানালা খুলে দিন।") },
        { title: t("Leave and call", "বেরিয়ে কল করুন"), body: t("Get everyone out, then call 999 or 102 from a safe distance.", "সবাইকে বের করে নিরাপদ দূরত্ব থেকে ৯৯৯ বা ১০২-এ কল করুন।") },
      ],
    },
  ],
  equipment: {
    title: t("Fire extinguishers: know before you need", "অগ্নিনির্বাপক যন্ত্র: প্রয়োজনের আগেই জানুন"),
    intro: t(
      "Use an extinguisher only on a small fire and keep an exit behind you. Remember PASS: Pull the pin, Aim at the base of the fire, Squeeze the handle, Sweep from side to side.",
      "অগ্নিনির্বাপক যন্ত্র কেবল ছোট আগুনে ব্যবহার করুন এবং পেছনে পালানোর পথ রাখুন। মনে রাখুন PASS: পিন টানুন (Pull), আগুনের গোড়ায় তাক করুন (Aim), হাতল চাপুন (Squeeze), পাশাপাশি ঘুরিয়ে ছিটান (Sweep)।"
    ),
    items: [
      { name: t("Water", "পানি"), useFor: t("Paper, wood, cloth", "কাগজ, কাঠ, কাপড়"), avoid: t("Electrical equipment, oil, gas", "বৈদ্যুতিক যন্ত্র, তেল, গ্যাস") },
      { name: t("Dry chemical powder (ABC)", "ড্রাই কেমিক্যাল পাউডার (ABC)"), useFor: t("Wood, paper, flammable liquids, gas and electrical equipment (multi-purpose)", "কাঠ, কাগজ, দাহ্য তরল, গ্যাস ও বৈদ্যুতিক যন্ত্র (বহুমুখী)"), avoid: t("Use with care in small closed rooms; the powder reduces visibility", "ছোট বদ্ধ ঘরে সতর্কভাবে ব্যবহার করুন; পাউডারে দৃষ্টিসীমা কমে যায়") },
      { name: t("Carbon dioxide (CO₂)", "কার্বন ডাই-অক্সাইড (CO₂)"), useFor: t("Electrical equipment, server rooms, flammable liquids", "বৈদ্যুতিক যন্ত্র, সার্ভার রুম, দাহ্য তরল"), avoid: t("Do not hold the horn with bare hands; it becomes very cold", "খালি হাতে হর্ন ধরবেন না, এটি অত্যন্ত ঠান্ডা হয়ে যায়") },
      { name: t("Foam", "ফোম"), useFor: t("Flammable liquids (petrol, oil) and solid materials", "দাহ্য তরল (পেট্রোল, তেল) ও কঠিন বস্তু"), avoid: t("Live electrical equipment", "চালু বৈদ্যুতিক যন্ত্র") },
      { name: t("Fire blanket", "ফায়ার ব্ল্যাঙ্কেট"), useFor: t("Small pan or cooking-oil fires; smothering flames", "রান্নার প্যান বা তেলের ছোট আগুন চাপা দিতে"), avoid: t("Large, spreading fires", "বড় ও ছড়িয়ে পড়া আগুন") },
    ],
  },
  checklists: [
    {
      title: t("Home safety", "বাসার নিরাপত্তা"),
      items: [
        t("Check electrical wiring, overloaded sockets and old cords regularly", "বৈদ্যুতিক তার, অতিরিক্ত লোড দেওয়া সকেট ও পুরোনো কর্ড নিয়মিত পরীক্ষা করুন"),
        t("Keep LPG cylinders upright, away from heat, and check hoses for leaks", "এলপিজি সিলিন্ডার সোজা রাখুন, তাপ থেকে দূরে রাখুন এবং পাইপে লিক আছে কি না দেখুন"),
        t("Never leave cooking, candles or mosquito coils unattended", "রান্না, মোমবাতি বা মশার কয়েল জ্বলন্ত অবস্থায় ফেলে যাবেন না"),
        t("Keep a working fire extinguisher and learn how to use it", "কার্যকর অগ্নিনির্বাপক যন্ত্র রাখুন এবং ব্যবহার শিখে নিন"),
        t("Plan two ways out of every room and practise them", "প্রতিটি ঘর থেকে বের হওয়ার দুটি পথ ঠিক করুন এবং অনুশীলন করুন"),
        t("Keep exits, balconies and stairways free of belongings", "বের হওয়ার পথ, বারান্দা ও সিঁড়ি জিনিসপত্রমুক্ত রাখুন"),
        t("Install smoke alarms and test them every month", "স্মোক অ্যালার্ম লাগান এবং প্রতি মাসে পরীক্ষা করুন"),
      ],
    },
    {
      title: t("Workplace and factory", "কর্মস্থল ও কারখানা"),
      items: [
        t("Keep exits and stairs unlocked and unblocked at all times", "বের হওয়ার পথ ও সিঁড়ি সবসময় খোলা ও বাধাহীন রাখুন"),
        t("Hold fire drills regularly so everyone knows the way out", "নিয়মিত ফায়ার ড্রিল করুন যেন সবাই বের হওয়ার পথ জানে"),
        t("Know where the alarms, extinguishers and assembly points are", "অ্যালার্ম, অগ্নিনির্বাপক যন্ত্র ও জমায়েত স্থান কোথায় তা জানুন"),
        t("Store chemicals and flammable materials safely and apart", "রাসায়নিক ও দাহ্য পদার্থ নিরাপদে ও আলাদা করে রাখুন"),
        t("Train staff to use extinguishers", "কর্মীদের অগ্নিনির্বাপক যন্ত্র চালানোর প্রশিক্ষণ দিন"),
        t("Maintain electrical panels and avoid overloaded wiring", "বৈদ্যুতিক প্যানেল রক্ষণাবেক্ষণ করুন এবং অতিরিক্ত লোড এড়ান"),
      ],
    },
    {
      title: t("High-rise building", "বহুতল ভবন"),
      items: [
        t("Know the nearest stairway and never use lifts in a fire", "নিকটতম সিঁড়ি চিনে রাখুন এবং আগুনে কখনো লিফট ব্যবহার করবেন না"),
        t("Make sure fire doors are closed and never propped open", "ফায়ার ডোর বন্ধ আছে কি না দেখুন, কখনো খোলা রাখবেন না"),
        t("Keep a torch and a whistle ready", "টর্চলাইট ও হুইসেল প্রস্তুত রাখুন"),
        t("Learn the evacuation route for your floor", "আপনার ফ্লোরের নিরাপদ বের হওয়ার পথ জেনে রাখুন"),
      ],
    },
  ],
  numbers: [
    NUMBER_999,
    { name: t("Fire Service & Civil Defence hotline", "ফায়ার সার্ভিস ও সিভিল ডিফেন্স হটলাইন"), number: "102", note: t("Fire-related emergencies and information", "অগ্নিসংক্রান্ত জরুরি সেবা ও তথ্য") },
    { name: t("Fire Service central control room (landline)", "ফায়ার সার্ভিস কেন্দ্রীয় কন্ট্রোল রুম (ল্যান্ডলাইন)"), number: "02223355555", note: t("Dhaka", "ঢাকা") },
  ],
  faqs: [
    { q: t("Which number should I call for a fire?", "আগুন লাগলে কোন নম্বরে কল করব?"), a: t("Call 999 (national emergency) or the Fire Service hotline 102. Say your exact address, a nearby landmark and what is burning.", "৯৯৯ (জাতীয় জরুরি সেবা) অথবা ফায়ার সার্ভিসের হটলাইন ১০২-এ কল করুন। সঠিক ঠিকানা, কাছের পরিচিত স্থান এবং কী পুড়ছে তা জানান।") },
    { q: t("Can I use water on every fire?", "সব আগুনেই কি পানি ব্যবহার করা যায়?"), a: t("No. Never use water on electrical, oil or gas fires. Switch off the power if it is safe, use a suitable extinguisher, or cover a small pan fire with a lid.", "না। বৈদ্যুতিক, তেল বা গ্যাসের আগুনে কখনো পানি দেবেন না। নিরাপদ হলে বিদ্যুৎ বন্ধ করুন, উপযুক্ত অগ্নিনির্বাপক যন্ত্র ব্যবহার করুন, অথবা প্যানের ছোট আগুন ঢাকনা দিয়ে চাপা দিন।") },
    { q: t("There is smoke in the corridor. What should I do?", "করিডোরে ধোঁয়া। কী করব?"), a: t("Do not run through thick smoke. Stay low and cover your face with a wet cloth. Use another exit if there is one, or stay in a room, seal the door gaps and signal from the window.", "ঘন ধোঁয়ার ভেতর দিয়ে দৌড়াবেন না। নিচু হয়ে ভেজা কাপড়ে মুখ ঢাকুন। অন্য পথ থাকলে সেটি ব্যবহার করুন, নইলে ঘরে থেকে দরজার ফাঁক বন্ধ করে জানালা থেকে সংকেত দিন।") },
    { q: t("Can I take the lift to escape?", "পালাতে কি লিফট ব্যবহার করা যাবে?"), a: t("No. Lifts can stop and fill with smoke. Always use the stairs.", "না। লিফট থেমে যেতে পারে এবং ধোঁয়ায় ভরে যেতে পারে। সবসময় সিঁড়ি ব্যবহার করুন।") },
    { q: t("How do I report a fire through ResQBD?", "ResQBD-তে কীভাবে আগুনের খবর দেব?"), a: t("Tap the red Report Fire button on this page, allow your location, and press SEND SOS. ResQBD alerts nearby verified volunteers. If life is in danger, also call 999.", "এই পেজের লাল “আগুনের খবর দিন” বাটনে চাপ দিন, লোকেশন অনুমতি দিন এবং SEND SOS চাপুন। ResQBD কাছের যাচাইকৃত স্বেচ্ছাসেবকদের জানাবে। জীবন ঝুঁকিতে থাকলে ৯৯৯-এও কল করুন।") },
  ],
  show: { ...SHOW_ALL },
};

export const GUIDE_KEYS = Object.keys(LABELS).map((k) => k.toLowerCase());
export function getDefaultGuide(key) {
  const k = String(key).toLowerCase();
  if (k === "fire") return { ...FIRE, ...FIRE_EXTRAS };
  const label = LABELS[k.toUpperCase()];
  return label ? { ...base(label), ...BASE_EXTRAS } : null;
}