// Extra default content (risk check, quiz, empty gallery/advisories) for the safety guides.
const t = (en, bn) => ({ en, bn });
const q = (qEn, qBn, tipEn, tipBn) => ({ q: t(qEn, qBn), tip: t(tipEn, tipBn) });
const quiz = (qEn, qBn, options, answer, exEn, exBn) => ({
  q: t(qEn, qBn),
  options: options.map(([en, bn]) => t(en, bn)),
  answer,
  explanation: t(exEn, exBn),
});

export const BASE_EXTRAS = {
  gallery: [],
  advisories: [],
  posterPdfUrl: "",
  riskCheck: [],
  quiz: [],
};

export const FIRE_EXTRAS = {
  gallery: [],
  advisories: [],
  posterPdfUrl: "",
  // "Yes" means safe. A "No" answer shows the tip.
  riskCheck: [
    q("Do you have a working fire extinguisher at home or at work?", "আপনার বাসা বা কর্মস্থলে কি কার্যকর অগ্নিনির্বাপক যন্ত্র আছে?", "Get a suitable extinguisher, keep it near an exit and learn the PASS method.", "উপযুক্ত অগ্নিনির্বাপক যন্ত্র কিনে বের হওয়ার পথের কাছে রাখুন এবং PASS পদ্ধতি শিখে নিন।"),
    q("Is there a smoke alarm that you test every month?", "এমন কোনো স্মোক অ্যালার্ম আছে কি, যা আপনি প্রতি মাসে পরীক্ষা করেন?", "Install smoke alarms and test them monthly.", "স্মোক অ্যালার্ম লাগান এবং প্রতি মাসে পরীক্ষা করুন।"),
    q("Can everyone leave through at least two different exits?", "সবাই কি অন্তত দুটি আলাদা পথ দিয়ে বের হতে পারবেন?", "Plan a second way out and keep it unlocked.", "বের হওয়ার দ্বিতীয় একটি পথ ঠিক করুন এবং সেটি তালাবদ্ধ রাখবেন না।"),
    q("Are exits, stairs and balconies free of stored items?", "বের হওয়ার পথ, সিঁড়ি ও বারান্দা কি জিনিসপত্রমুক্ত?", "Clear stairs and exits. Blocked exits cost lives.", "সিঁড়ি ও বের হওয়ার পথ পরিষ্কার রাখুন। বন্ধ পথে প্রাণহানি ঘটে।"),
    q("Is your LPG cylinder and hose checked for leaks and kept away from heat?", "আপনার এলপিজি সিলিন্ডার ও পাইপে লিক আছে কি না দেখা হয় এবং তা কি তাপ থেকে দূরে রাখা হয়?", "Check the hose with soapy water, keep the cylinder upright and away from heat.", "সাবানের পানি দিয়ে পাইপ পরীক্ষা করুন; সিলিন্ডার সোজা ও তাপ থেকে দূরে রাখুন।"),
    q("Is your electrical wiring in good condition, without overloaded sockets or tangled extension cords?", "আপনার বৈদ্যুতিক তার কি ভালো অবস্থায় আছে, অতিরিক্ত লোড বা জট পাকানো এক্সটেনশন কর্ড ছাড়া?", "Ask an electrician to check the wiring and avoid overloading sockets.", "ইলেকট্রিশিয়ান দিয়ে তার পরীক্ষা করান এবং সকেটে অতিরিক্ত লোড দেবেন না।"),
    q("Do you switch off the stove, candles and mosquito coils before sleeping or leaving?", "ঘুমানোর আগে বা বাইরে যাওয়ার আগে কি চুলা, মোমবাতি ও মশার কয়েল বন্ধ করেন?", "Never leave flames or coils burning when nobody is watching.", "কেউ না থাকলে আগুন বা কয়েল জ্বলতে রেখে যাবেন না।"),
    q("Does everyone in your home or workplace know the emergency numbers 999 and 102?", "আপনার বাসা বা কর্মস্থলের সবাই কি জরুরি নম্বর ৯৯৯ ও ১০২ জানে?", "Write the numbers near the phone and teach everyone.", "ফোনের কাছে নম্বরগুলো লিখে রাখুন এবং সবাইকে শেখান।"),
    q("Has your family or team practised a fire escape drill in the last year?", "গত এক বছরে আপনার পরিবার বা দল কি আগুন থেকে বের হওয়ার মহড়া দিয়েছে?", "Practise an escape drill at least once a year.", "বছরে অন্তত একবার বের হওয়ার মহড়া করুন।"),
    q("Are petrol, spirit, paint and other flammables stored safely, away from heat?", "পেট্রোল, স্পিরিট, রঙ ও অন্যান্য দাহ্য পদার্থ কি তাপ থেকে দূরে নিরাপদে রাখা হয়?", "Store flammables in closed containers, away from flames and heat.", "দাহ্য পদার্থ বন্ধ পাত্রে, আগুন ও তাপ থেকে দূরে রাখুন।"),
  ],
  quiz: [
    quiz("Which numbers can you call for a fire in Bangladesh?", "বাংলাদেশে আগুন লাগলে কোন নম্বরে কল করা যায়?", [["999 or 102", "৯৯৯ বা ১০২"], ["Wait and see if the fire grows", "আগুন বাড়ে কি না দেখার জন্য অপেক্ষা"], ["Call a friend first", "আগে বন্ধুকে ফোন"]], 0, "999 (national emergency) and the Fire Service hotline 102 are the right numbers.", "৯৯৯ (জাতীয় জরুরি সেবা) এবং ফায়ার সার্ভিসের হটলাইন ১০২ সঠিক নম্বর।"),
    quiz("Your clothes catch fire. What should you do?", "আপনার পোশাকে আগুন ধরেছে। কী করবেন?", [["Run to get help", "সাহায্যের জন্য দৌড়ানো"], ["Stop, drop and roll", "থামা, শুয়ে পড়া ও গড়াগড়ি দেওয়া"], ["Fan the flames", "বাতাস করা"]], 1, "Running feeds the flames. Stop, drop and roll puts them out.", "দৌড়ালে আগুন বাড়ে। থামুন, শুয়ে পড়ুন ও গড়াগড়ি দিন।"),
    quiz("Which is safer in a building fire?", "ভবনে আগুন লাগলে কোনটি নিরাপদ?", [["The lift", "লিফট"], ["The stairs", "সিঁড়ি"], ["Hiding in a cupboard", "আলমারিতে লুকানো"]], 1, "Lifts can stop and fill with smoke. Always use the stairs.", "লিফট থেমে গিয়ে ধোঁয়ায় ভরে যেতে পারে। সবসময় সিঁড়ি ব্যবহার করুন।"),
    quiz("Can you throw water on an electrical fire?", "বৈদ্যুতিক আগুনে কি পানি ঢালা যায়?", [["Yes, always", "হ্যাঁ, সবসময়"], ["No, never", "না, কখনো না"], ["Only a little", "অল্প একটু"]], 1, "Water conducts electricity. Switch off the power if safe and use a suitable extinguisher.", "পানি বিদ্যুৎ পরিবহন করে। নিরাপদ হলে বিদ্যুৎ বন্ধ করুন এবং উপযুক্ত যন্ত্র ব্যবহার করুন।"),
    quiz("What does PASS stand for?", "PASS-এর পূর্ণরূপ কী?", [["Pull, Aim, Squeeze, Sweep", "পিন টানুন, তাক করুন, চাপ দিন, ছিটান"], ["Push, Alert, Shout, Stop", "ধাক্কা, সতর্ক, চিৎকার, থামা"], ["Pray, Act, Sit, Stay", "প্রার্থনা, কাজ, বসা, থাকা"]], 0, "PASS is the four-step way to use an extinguisher: Pull, Aim, Squeeze, Sweep.", "PASS হলো অগ্নিনির্বাপক যন্ত্র চালানোর চার ধাপ: Pull, Aim, Squeeze, Sweep।"),
    quiz("The door is hot to the touch. What do you do?", "দরজা ছুঁলে গরম লাগছে। কী করবেন?", [["Open it quickly", "দ্রুত খুলে ফেলা"], ["Keep it closed and use another exit", "বন্ধ রেখে অন্য পথ ব্যবহার করা"], ["Break it down", "ভেঙে ফেলা"]], 1, "A hot door means fire on the other side. Keep it closed and find another way out.", "গরম দরজার অর্থ ওপাশে আগুন। দরজা বন্ধ রেখে অন্য পথ খুঁজুন।"),
    quiz("You smell gas. What is the first thing to do?", "গ্যাসের গন্ধ পাচ্ছেন। প্রথমে কী করবেন?", [["Turn on the light to check", "আলো জ্বালিয়ে দেখা"], ["Do not touch switches, open windows and leave", "সুইচ না ছুঁয়ে জানালা খুলে বেরিয়ে যাওয়া"], ["Light a match to find the leak", "লিক খুঁজতে দেশলাই জ্বালানো"]], 1, "Any spark can ignite the gas. Ventilate, leave and call 999 or 102 from outside.", "যেকোনো স্ফুলিঙ্গ গ্যাসে আগুন ধরাতে পারে। বাতাস চলাচল করান, বেরিয়ে গিয়ে ৯৯৯ বা ১০২-এ কল করুন।"),
  ],
};