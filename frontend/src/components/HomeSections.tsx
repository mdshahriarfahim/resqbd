import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { AuthDialog } from "@/components/AuthDialog";
import { ClientMap } from "@/components/ClientMap";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import type { PublicPost } from "@/lib/site-content";
import volunteerPhoto from "@/assets/hero-search.jpg";

const usePick = () => {
  const { lang } = useI18n();
  return (en: string, bn: string) => (lang === "bn" ? bn : en);
};

// Notices come from the admin panel (site content). Nothing shows when there are none.
export function HomeAlerts({ posts }: { posts: PublicPost[] }) {
  const x = usePick();
  if (!posts.length) return null;
  return (
    <section className="border-b border-border bg-card">
      <div className="mx-auto max-w-5xl px-4 py-8">
        <h2 className="font-display text-xl font-semibold">{x("Recent alerts", "সাম্প্রতিক সতর্কতা")}</h2>
        <ul className="mt-3 divide-y divide-border">
          {posts.map((post) => (
            <li key={post.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:gap-5">
              <span className={`w-24 shrink-0 text-xs font-bold ${post.type === "ADVISORY" ? "text-primary" : "text-critical"}`}>{post.type}</span>
              <div className="flex-1">
                <p className="text-sm font-semibold">{post.title}</p>
                <p className="text-sm text-muted-foreground">{post.body}</p>
                {post.mediaUrl && (post.mediaKind === "video"
                  ? <video src={post.mediaUrl} controls playsInline preload="metadata" className="mt-3 aspect-video w-full max-w-xl rounded-xl bg-black" />
                  : <img src={post.mediaUrl} alt={post.title} className="mt-3 max-h-80 w-full max-w-xl rounded-xl object-cover" />)}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function HomeHighlights() {
  const x = usePick();
  const stats = useQuery({ queryKey: ["public-stats"], queryFn: () => api<{ reports: number; resolved: number; volunteers: number }>("/stats"), retry: false });
  const s = stats.data;
  const numbers: [number, string][] = s ? [[s.reports, x("Reports received", "প্রাপ্ত রিপোর্ট")], [s.resolved, x("Resolved", "সমাধান হয়েছে")], [s.volunteers, x("Verified volunteers", "যাচাইকৃত স্বেচ্ছাসেবক")]] : [];
  return (
    <>
      {s && (
        <section className="mx-auto grid max-w-5xl gap-8 px-4 py-14 text-center sm:grid-cols-3">
          {numbers.map(([value, label]) => (
            <div key={label}><p className="font-display text-5xl font-bold text-primary">{value}</p><p className="mt-2 text-sm text-muted-foreground">{label}</p></div>
          ))}
        </section>
      )}
      <section className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-10 md:grid-cols-[1fr_2fr] lg:px-6">
        <div>
          <h2 className="font-display text-3xl font-semibold">{x("Live map of Bogura", "বগুড়ার লাইভ ম্যাপ")}</h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">{x("Find your area. Sign in to see incidents and responders.", "আপনার এলাকা দেখুন। ঘটনা ও সাড়াদানকারী দেখতে লগইন করুন।")}</p>
          <Button asChild className="mt-5"><Link to="/map">{x("Open full map", "পুরো ম্যাপ খুলুন")}</Link></Button>
        </div>
        <div className="relative z-0 isolate h-96 overflow-hidden rounded-2xl shadow-card"><ClientMap zoom={11} className="h-96" /></div>
      </section>
      <section className="relative isolate mt-8">
        <img src={volunteerPhoto} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-sidebar/80" />
        <div className="mx-auto max-w-3xl px-4 py-24 text-center text-sidebar-foreground">
          <h2 className="font-display text-3xl font-bold sm:text-4xl">{x("Your neighbours may need you. Join as a volunteer.", "প্রতিবেশীর পাশে দাঁড়ান। স্বেচ্ছাসেবক হন।")}</h2>
          <AuthDialog><Button size="lg" className="mt-7">{x("Join as volunteer", "স্বেচ্ছাসেবক হোন")}</Button></AuthDialog>
        </div>
      </section>
    </>
  );
}