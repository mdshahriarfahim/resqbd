import { useState } from "react";

// Extinguisher chooser, PASS method, gas leak and burn first aid for the fire page.
type T = [en: string, bn: string];

const FIRES: { name: T; use: T; avoid: T }[] = [
  { name: ["Paper, wood, cloth", "কাগজ, কাঠ, কাপড়"], use: ["Water, foam or ABC dry powder", "পানি, ফোম বা ABC ড্রাই পাউডার"], avoid: ["Do not fight a fire that is spreading", "আগুন ছড়াতে থাকলে নেভাতে যাবেন না"] },
  { name: ["Petrol, diesel, paint", "পেট্রোল, ডিজেল, রং"], use: ["Foam, CO₂ or dry powder", "ফোম, CO₂ বা ড্রাই পাউডার"], avoid: ["Never use water", "কখনো পানি দেবেন না"] },
  { name: ["Cooking oil", "রান্নার তেল"], use: ["Turn off heat if safe, cover with a lid; or a wet chemical extinguisher", "নিরাপদ হলে চুলা বন্ধ করে ঢাকনা দিন; অথবা ওয়েট কেমিক্যাল"], avoid: ["Never use water", "কখনো পানি দেবেন না"] },
  { name: ["Electrical", "বৈদ্যুতিক"], use: ["Switch off power if safe, then CO₂ or dry powder", "নিরাপদ হলে বিদ্যুৎ বন্ধ করে CO₂ বা ড্রাই পাউডার"], avoid: ["No water or foam", "পানি বা ফোম নয়"] },
  { name: ["Gas", "গ্যাস"], use: ["Close the valve only if safe, leave and call 999", "নিরাপদ হলে ভালভ বন্ধ করুন, বেরিয়ে ৯৯৯-এ কল দিন"], avoid: ["Do not put out the flame while gas is still flowing", "গ্যাস বের হতে থাকলে শিখা নেভাবেন না"] },
];

const PASS: [string, T, T][] = [
  ["P", ["Pull", "পিন টানুন"], ["Pull out the safety pin.", "সেফটি পিন টেনে বের করুন।"]],
  ["A", ["Aim", "তাক করুন"], ["Point at the base of the fire.", "আগুনের গোড়ার দিকে ধরুন।"]],
  ["S", ["Squeeze", "চাপ দিন"], ["Squeeze the handle.", "হাতল চেপে ধরুন।"]],
  ["S", ["Sweep", "ছড়িয়ে দিন"], ["Move from side to side.", "ডানে-বামে ঘোরান।"]],
];

const CARDS: { title: T; items: T[] }[] = [
  { title: ["If you smell gas", "গ্যাসের গন্ধ পেলে"], items: [
    ["Do not light anything or touch electric switches.", "আগুন জ্বালাবেন না, বৈদ্যুতিক সুইচ ধরবেন না।"],
    ["Open doors and windows and close the gas valve, if safe.", "নিরাপদ হলে দরজা-জানালা খুলুন ও গ্যাসের ভালভ বন্ধ করুন।"],
    ["Get everyone out, then call 999 from outside.", "সবাইকে বের করে বাইরে থেকে ৯৯৯-এ কল দিন।"],
  ] },
  { title: ["First aid for burns", "পোড়ার প্রাথমিক চিকিৎসা"], items: [
    ["Cool under cool running water for 20 minutes.", "ঠান্ডা (বরফ নয়) প্রবাহমান পানিতে ২০ মিনিট রাখুন।"],
    ["Remove rings and clothing nearby, unless stuck to the skin.", "আশেপাশের আংটি-কাপড় খুলুন, চামড়ায় লেগে থাকলে টানবেন না।"],
    ["Cover loosely with cling film or a clean cloth.", "ক্লিং ফিল্ম বা পরিষ্কার কাপড়ে হালকা ঢেকে দিন।"],
    ["No ice, butter, toothpaste or cream. See a doctor for large or deep burns, or burns on a child or the face.", "বরফ, মাখন, টুথপেস্ট বা ক্রিম নয়। বড় বা গভীর পোড়া, শিশু বা মুখ পুড়লে ডাক্তার দেখান।"],
  ] },
];

export function FireExtras({ lang }: { lang: string }) {
  const [picked, setPicked] = useState(0);
  const x = ([en, bn]: T) => (lang === "bn" ? bn : en);
  const fire = FIRES[picked]!;
  return (
    <div className="border-y border-border bg-muted/40 print:bg-white">
      <section id="extinguisher" className="mx-auto max-w-6xl scroll-mt-28 px-4 py-12 lg:px-6">
        <h2 className="text-center font-display text-2xl font-semibold">{x(["What is burning?", "কী পুড়ছে?"])}</h2>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {FIRES.map((f, i) => (
            <button key={f.name[0]} type="button" aria-pressed={i === picked} onClick={() => setPicked(i)} className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${i === picked ? "border-critical bg-critical text-white" : "border-border bg-card hover:border-critical"}`}>{x(f.name)}</button>
          ))}
        </div>
        <div className="mt-5 grid gap-3 md:grid-cols-2" aria-live="polite">
          <div className="rounded-xl border-l-4 border-emerald-600 bg-card p-5 shadow-card"><p className="text-xs font-bold text-emerald-600">{x(["USE", "ব্যবহার করুন"])}</p><p className="mt-2 font-semibold">{x(fire.use)}</p></div>
          <div className="rounded-xl border-l-4 border-critical bg-card p-5 shadow-card"><p className="text-xs font-bold text-critical">{x(["CAUTION", "সাবধান"])}</p><p className="mt-2 font-semibold">{x(fire.avoid)}</p></div>
        </div>
        <h3 className="mt-10 text-center font-display text-xl font-semibold">{x(["PASS: using an extinguisher", "PASS: নির্বাপক চালানোর নিয়ম"])}</h3>
        <ol className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
          {PASS.map(([letter, title, note]) => (
            <li key={title[0]} className="rounded-xl bg-card p-5 text-center shadow-card">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-critical font-display text-xl font-bold text-white">{letter}</span>
              <p className="mt-3 font-semibold">{x(title)}</p>
              <p className="mt-1 text-xs text-muted-foreground">{x(note)}</p>
            </li>
          ))}
        </ol>
      </section>
      <div className="mx-auto grid max-w-6xl gap-4 px-4 pb-12 md:grid-cols-2 lg:px-6">
        {CARDS.map((card) => (
          <div key={card.title[0]} className="rounded-xl border-t-4 border-critical bg-card p-6 shadow-card">
            <h3 className="font-display text-lg font-semibold">{x(card.title)}</h3>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6">{card.items.map((item) => <li key={item[0]}>{x(item)}</li>)}</ul>
          </div>
        ))}
      </div>
    </div>
  );
}