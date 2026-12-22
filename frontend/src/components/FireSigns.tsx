// Fire safety signs and four first actions. Colours: green = way out, red = equipment or ban, yellow = warning.
// Icon files are in public/safety/fire/signs/. Replace a file there to change an icon.
const FILES = { exit: "exit", assembly: "assembly", extinguisher: "extinguisher", alarm: "alarm", lift: "no_lift", smoke: "no_smoking", flame: "flammable", electric: "electric" };

type Art = keyof typeof FILES;

function Sign({ art }: { art: Art }) {
  return <img src={`/safety/fire/signs/${FILES[art]}.svg`} alt="" className="mx-auto h-20 w-20 object-contain" />;
}

const SIGNS: [Art, string, string, string, string][] = [
  ["exit", "Fire exit", "বের হওয়ার পথ", "Follow this way out.", "এই পথে বের হন।"],
  ["assembly", "Assembly point", "জমায়েতের স্থান", "Gather here after leaving.", "বের হয়ে এখানে জড়ো হন।"],
  ["extinguisher", "Extinguisher", "অগ্নিনির্বাপক", "Use only on a small fire.", "শুধু ছোট আগুনে ব্যবহার করুন।"],
  ["alarm", "Fire alarm", "ফায়ার অ্যালার্ম", "Press it to warn everyone.", "সবাইকে সতর্ক করতে চাপ দিন।"],
  ["lift", "Do not use lift", "লিফট নয়", "Take the stairs.", "সিঁড়ি ব্যবহার করুন।"],
  ["smoke", "No smoking", "ধূমপান নিষেধ", "No smoking or open flame.", "ধূমপান বা খোলা আগুন নয়।"],
  ["flame", "Flammable", "দাহ্য পদার্থ", "Keep heat and sparks away.", "তাপ ও স্ফুলিঙ্গ দূরে রাখুন।"],
  ["electric", "Electric hazard", "বিদ্যুতের ঝুঁকি", "Never use water here.", "এখানে পানি দেবেন না।"],
];

const STEPS: [Art, string, string][] = [
  ["alarm", "Raise the alarm", "সবাইকে সতর্ক করুন"],
  ["exit", "Get out, stay low", "নিচু হয়ে বেরিয়ে যান"],
  ["flame", "Call 999 from outside", "বাইরে থেকে ৯৯৯-এ কল দিন"],
  ["assembly", "Wait at assembly point", "জমায়েতের স্থানে থাকুন"],
];

export function FireSigns({ lang }: { lang: string }) {
  const bn = lang === "bn";
  return (
    <section id="signs" className="mx-auto max-w-6xl scroll-mt-28 px-4 py-10 lg:px-6">
      <h2 className="font-display text-2xl font-semibold">{bn ? "আগুন লাগলে কী করবেন" : "What to do in a fire"}</h2>
      <ol className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map(([art, en, b], i) => (
          <li key={en} className="rounded-xl border-t-4 border-critical bg-card p-5 text-center shadow-card">
            <Sign art={art} />
            <p className="mt-3 text-sm font-semibold">{i + 1}. {bn ? b : en}</p>
          </li>
        ))}
      </ol>
      <h2 className="mt-10 font-display text-2xl font-semibold">{bn ? "নিরাপত্তা সংকেত চিনে রাখুন" : "Know the safety signs"}</h2>
      <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        {SIGNS.map(([art, en, b, noteEn, noteBn]) => (
          <div key={art} className="rounded-xl border border-border bg-card p-4 text-center shadow-card transition hover:-translate-y-1">
            <Sign art={art} />
            <p className="mt-3 text-sm font-semibold">{bn ? b : en}</p>
            <p className="mt-1 text-xs text-muted-foreground">{bn ? noteBn : noteEn}</p>
          </div>
        ))}
      </div>
    </section>
  );
}