import { useI18n } from "@/lib/i18n";

// Questions and answers for the home page. Edit the text here.
const ITEMS: { q: [string, string]; a: [string, string] }[] = [
  { q: ["Can I report without an account?", "অ্যাকাউন্ট ছাড়া কি রিপোর্ট করা যায়?"], a: ["Yes. Add your phone number so responders can reach you.", "হ্যাঁ। সাড়াদানকারী যেন যোগাযোগ করতে পারেন, তাই ফোন নম্বর দিন।"] },
  { q: ["What happens after I send a report?", "রিপোর্ট পাঠানোর পর কী হয়?"], a: ["An admin checks it. Then verified volunteers are notified, starting with your upazila and then your district.", "অ্যাডমিন যাচাই করেন। এরপর যাচাইকৃত স্বেচ্ছাসেবকেরা খবর পান, প্রথমে আপনার উপজেলার, পরে জেলার।"] },
  { q: ["How do I follow my report?", "রিপোর্টের অবস্থা কীভাবে দেখব?"], a: ["Keep the tracking ID you get and enter it in the report section.", "পাওয়া ট্র্যাকিং আইডিটি রাখুন এবং রিপোর্ট অংশে লিখুন।"] },
  { q: ["How can I become a volunteer?", "কীভাবে স্বেচ্ছাসেবক হব?"], a: ["Register your team. You can sign in after an admin verifies it.", "আপনার টিম নিবন্ধন করুন। অ্যাডমিন যাচাই করার পর লগইন করতে পারবেন।"] },
  { q: ["Why does the site ask for my location?", "সাইটটি কেন লোকেশন চায়?"], a: ["So that nearby responders can find the right place. You can also set it on the map.", "যাতে কাছের সাড়াদানকারী সঠিক জায়গায় পৌঁছাতে পারেন। ম্যাপে ক্লিক করেও দেওয়া যায়।"] },
];

export function HomeFaq() {
  const { lang } = useI18n();
  const i = lang === "bn" ? 1 : 0;
  return (
    <section id="faq" className="mx-auto max-w-3xl px-4 py-16">
      <h2 className="text-center font-display text-3xl font-semibold">{["Frequently Asked Questions", "সচরাচর জিজ্ঞাসা"][i]}</h2>
      <p className="mt-2 text-center text-sm text-muted-foreground">{["Quick answers about ResQBD.", "ResQBD সম্পর্কে দ্রুত উত্তর।"][i]}</p>
      <div className="mt-8 space-y-3">
        {ITEMS.map((item) => (
          <details key={item.q[0]} name="home-faq" className="group rounded-xl border border-transparent bg-card px-5 shadow-card open:border-primary">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-sm font-semibold [&::-webkit-details-marker]:hidden">
              {item.q[i]}
              <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-border text-lg transition group-open:rotate-90 group-open:border-primary group-open:text-primary">›</span>
            </summary>
            <p className="pb-4 text-sm leading-6 text-muted-foreground">{item.a[i]}</p>
          </details>
        ))}
      </div>
    </section>
  );
}