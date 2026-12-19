import { useEffect } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, CheckCircle2, HeartHandshake, RadioTower, ShieldCheck, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmergencyIcon } from "@/components/EmergencyIcon";
import { useAuth, homeFor } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { api, INCIDENT_TYPES } from "@/lib/api";
import { DEFAULT_SITE_CONTENT, SITE_CONTENT_QUERY_KEY, normalizeSiteContent } from "@/lib/site-content";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "ResQBD — Smart Emergency Response Platform" },
    { name: "description", content: "Report emergencies in Bangladesh and connect with verified responders in real time." },
    { property: "og:title", content: "ResQBD — Smart Emergency Response Platform" },
    { property: "og:description", content: "Fast emergency reporting, smart dispatch, and live incident tracking." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: Landing,
});

const process = [
  ["Report Emergency", "Share the incident and location", ShieldCheck],
  ["Analyze & Prioritize", "Smart scoring identifies urgency", RadioTower],
  ["Find Responders", "Nearby verified teams are matched", Users],
  ["Notify & Coordinate", "Responders receive live details", HeartHandshake],
  ["Track & Resolve", "Follow progress through resolution", CheckCircle2],
] as const;

function Landing() {
  const { user, ready } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const contentQuery = useQuery({
    queryKey: SITE_CONTENT_QUERY_KEY,
    queryFn: () => api<unknown>("/site-content"),
    retry: false,
    staleTime: 60_000,
  });
  const siteContent = normalizeSiteContent(contentQuery.data ?? DEFAULT_SITE_CONTENT);
  const heroMedia = siteContent.heroMedia.filter((item) => item.active);
  const publicPosts = siteContent.posts.filter((post) => post.active);
  useEffect(() => { if (ready && user) navigate({ to: homeFor(user.role), replace: true }); }, [ready, user, navigate]);
  return <div className="bg-background">
    <section className="relative isolate min-h-[34rem] overflow-hidden bg-sidebar text-sidebar-foreground">
      <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
        <div className="resq-marquee absolute inset-y-0 gap-3 py-3 opacity-50">
          {[...heroMedia, ...heroMedia].map((media, index) => (
            <div key={`${media.id}-${index}`} className="h-full w-[min(34vw,28rem)] min-w-[18rem] shrink-0 overflow-hidden rounded-lg border border-sidebar-border">
              {media.kind === "video"
                ? <video src={media.url} className="h-full w-full object-cover" muted autoPlay loop playsInline preload="metadata" />
                : <img src={media.url} alt="" className="h-full w-full object-cover" />}
            </div>
          ))}
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-sidebar via-sidebar/90 to-sidebar/55" />
        <div className="absolute inset-0 bg-sidebar/20" />
      </div>
      <div className="relative mx-auto flex min-h-[34rem] max-w-7xl items-center px-4 py-12 lg:px-6">
        <div className="max-w-3xl">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-sidebar-primary/35 bg-sidebar-primary/10 px-3 py-1.5 text-xs font-semibold text-sidebar-primary"><RadioTower className="h-4 w-4" />Nationwide emergency coordination</div>
          <h1 className="font-display text-4xl font-bold leading-tight sm:text-5xl lg:text-6xl">ResQBD <span className="text-sidebar-primary">Smart Emergency</span><br />Response Platform</h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-sidebar-foreground/65">Quick reporting. Faster response. Safer communities. Connect citizens, verified responders, and mission control when every second matters.</p>
          <div className="mt-7 flex flex-wrap gap-3"><Button asChild size="lg"><Link to="/citizen">Report Emergency<ArrowRight /></Link></Button><Button size="lg" variant="outline" className="border-sidebar-border bg-transparent text-sidebar-foreground hover:bg-sidebar-accent" onClick={() => document.getElementById("how")?.scrollIntoView({ behavior: "smooth" })}>Learn More</Button></div>
          <div className="mt-9 grid max-w-2xl gap-3 sm:grid-cols-3">{[["Faster Response", "Saves Lives"], ["Connected", "Communities"], ["A Safer", "Bangladesh"]].map(([top, bottom], index) => <div key={top} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-lg border border-sidebar-border bg-sidebar-accent/45 p-3"><span className="grid h-9 w-9 place-items-center rounded-md bg-sidebar-primary/15 text-sidebar-primary">{index === 0 ? <RadioTower /> : index === 1 ? <Users /> : <ShieldCheck />}</span><p className="text-xs leading-5"><b className="block text-sm">{top}</b>{bottom}</p></div>)}</div>
        </div>
      </div>
    </section>
    {publicPosts.length > 0 && <section aria-label="Public posts and notices" className="border-b border-border bg-card"><div className="mx-auto grid max-w-7xl gap-3 px-4 py-4 md:grid-cols-2 lg:px-6">{publicPosts.map((post) => <article key={post.id} className="border-l-4 border-primary px-4 py-2" data-post-type={post.type}><p className="text-xs font-semibold">{post.title}</p><p className="mt-1 text-xs leading-5 text-muted-foreground">{post.body}</p></article>)}</div></section>}
    <section className="mx-auto max-w-7xl px-4 py-14 lg:px-6"><div className="text-center"><p className="text-xs font-semibold uppercase text-primary">One platform, every emergency</p><h2 className="mt-2 font-display text-3xl font-semibold">Emergency Categories</h2><p className="mt-2 text-sm text-muted-foreground">Select the type of emergency you need to report.</p></div><div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-7">{INCIDENT_TYPES.map((type) => <Link key={type} to="/safety/$type" params={{ type: type.toLowerCase() }} className="group block rounded-lg border border-border bg-card p-4 text-center shadow-card transition hover:-translate-y-1 hover:border-primary"><span className="mx-auto grid h-12 w-12 place-items-center rounded-md bg-critical-soft text-critical transition group-hover:bg-primary-soft group-hover:text-primary"><EmergencyIcon type={type} /></span><p className="mt-3 text-xs font-semibold">{t(type)}</p></Link>)}</div></section>
    <section id="how" className="border-y border-border bg-workspace"><div className="mx-auto max-w-7xl px-4 py-14 lg:px-6"><div className="text-center"><p className="text-xs font-semibold uppercase text-primary">From alert to assistance</p><h2 className="mt-2 font-display text-3xl font-semibold">How ResQBD Works</h2></div><div className="relative mt-9 grid gap-4 md:grid-cols-5"><div className="absolute left-[10%] right-[10%] top-5 hidden h-px bg-border md:block" />{process.map(([title, text, Icon], index) => <div key={title} className="relative text-center"><span className="mx-auto grid h-10 w-10 place-items-center rounded-full border-4 border-workspace bg-primary text-sm font-bold text-primary-foreground">{index + 1}</span><Icon className="mx-auto mt-4 h-5 w-5 text-primary" /><h3 className="mt-2 text-sm font-semibold">{title}</h3><p className="mt-1 text-xs leading-5 text-muted-foreground">{text}</p></div>)}</div></div></section>
    <footer className="bg-sidebar text-sidebar-foreground"><div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 md:grid-cols-[1.2fr_.7fr_.7fr_1.2fr] lg:px-6"><div><p className="font-display text-lg font-bold">ResQ<span className="text-sidebar-primary">BD</span></p><p className="mt-3 max-w-xs text-xs leading-6 text-sidebar-foreground/55">Bangladesh’s connected emergency response network for faster, safer community support.</p></div><div><h3 className="text-xs font-semibold">Quick Links</h3><div className="mt-3 space-y-2 text-xs text-sidebar-foreground/55"><p>Report emergency</p><p>Live map</p><p>Track incident</p></div></div><div><h3 className="text-xs font-semibold">Support</h3><div className="mt-3 space-y-2 text-xs text-sidebar-foreground/55"><p>Help center</p><p>Safety guidance</p><p>Contact</p></div></div><div><h3 className="text-xs font-semibold">Stay informed</h3><p className="mt-2 text-xs text-sidebar-foreground/55">Receive safety and community updates.</p><div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] gap-2"><Input aria-label="Email address" placeholder="Email address" className="border-sidebar-border bg-sidebar-accent text-sidebar-foreground" /><Button size="sm">Subscribe</Button></div></div></div></footer>
  </div>;
}