import { FireExtras } from "@/components/FireExtras";
import { FireSigns } from "@/components/FireSigns";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { UiIcon } from "@/components/UiIcon";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ClientMap } from "@/components/ClientMap";
import { EmergencyIcon } from "@/components/EmergencyIcon";
import { api } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { distanceKm, telHref, tr, youtubeId, type SafetyContent, type Station } from "@/lib/safety";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/safety/$type")({
  head: () => ({ meta: [
    { title: "Emergency Safety Guide — ResQBD" },
    { name: "description", content: "What to do before, during and after an emergency: steps, do's and don'ts, emergency numbers and nearby help." },
    { property: "og:title", content: "Emergency Safety Guide — ResQBD" },
    { property: "og:type", content: "website" },
  ] }),
  component: SafetyPage,
});

function Section({ id, title, subtitle, children, className }: { id: string; title: string; subtitle?: string; children: ReactNode; className?: string }) {
  return (
    <section id={id} className={cn("scroll-mt-28 py-10 print:py-4", className)}>
      <div className="mx-auto max-w-6xl px-4 lg:px-6">
        <h2 className="font-display text-2xl font-semibold md:text-3xl">{title}</h2>
        {subtitle && <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">{subtitle}</p>}
        <div className="mt-6">{children}</div>
      </div>
    </section>
  );
}

function SafetyPage() {
  const { type } = Route.useParams();
  const key = type.toLowerCase();
  const { lang, setLang, t } = useI18n();
  const L = (en: string, bn: string) => (lang === "bn" ? bn : en);

  const guide = useQuery({ queryKey: ["safety", key], retry: false, queryFn: () => api<{ guide: { content: SafetyContent } }>(`/safety/${key}`) });
  const stationQuery = useQuery({ queryKey: ["safety-stations", key], retry: false, queryFn: () => api<{ items: Station[] }>(`/safety/${key}/stations`) });
  const c = guide.data?.guide.content;
  const title = tr(c?.title, lang);

  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [loadedChecks, setLoadedChecks] = useState(false);
  const [me, setMe] = useState<{ lat: number; lng: number } | null>(null);

  useEffect(() => { if (title) document.title = `${title} — ResQBD`; }, [title]);
  useEffect(() => {
    try { setChecked(JSON.parse(localStorage.getItem(`resq_checklist_${key}`) ?? "{}")); } catch { /* ignore */ }
    setLoadedChecks(true);
  }, [key]);
  useEffect(() => {
    if (loadedChecks) localStorage.setItem(`resq_checklist_${key}`, JSON.stringify(checked));
  }, [checked, loadedChecks, key]);

  const stations = useMemo(() => {
    const rows = (stationQuery.data?.items ?? []).map((s) => ({ ...s, km: me ? distanceKm(me.lat, me.lng, s.lat, s.lng) : null }));
    return me ? rows.sort((a, b) => (a.km ?? 0) - (b.km ?? 0)) : rows;
  }, [stationQuery.data, me]);

  const locate = () => {
    if (!navigator.geolocation) { toast.error(L("GPS is not available", "জিপিএস পাওয়া যাচ্ছে না")); return; }
    navigator.geolocation.getCurrentPosition(
      (p) => setMe({ lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6) }),
      () => toast.error(L("Could not get your location", "আপনার অবস্থান পাওয়া যায়নি")),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  if (guide.isLoading) {
    return <div className="mx-auto max-w-6xl space-y-4 px-4 py-10"><div className="h-64 animate-pulse rounded-xl bg-muted" /><div className="h-40 animate-pulse rounded-xl bg-muted" /></div>;
  }
  if (guide.error || !c) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <UiIcon name="warning" className="mx-auto h-10 w-10 text-muted-foreground" />
        <h1 className="mt-4 font-display text-xl font-semibold">{L("This guide is not available", "এই নির্দেশিকা এখন পাওয়া যাচ্ছে না")}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{(guide.error as Error | null)?.message}</p>
        <Button asChild className="mt-6"><Link to="/">{L("Back to home", "হোমে ফিরুন")}</Link></Button>
      </div>
    );
  }

  // an admin upload wins; the fire page has a bundled video to fall back on
  const heroVideo = c.heroVideoUrl || (key === "fire" ? "/safety/fire/hero.mp4" : "");
  const yt = c.video.mode === "youtube" ? youtubeId(c.video.url) : null;
  const hasVideo = c.show.video && !!c.video.url && (c.video.mode === "upload" || !!yt);
  const hasDos = c.show.dos && (c.dos.length > 0 || c.donts.length > 0);
  const hasSteps = c.show.steps && c.stepGroups.length > 0;
  const hasEquipment = c.show.equipment && c.equipment.items.length > 0;
  const hasLists = c.show.checklists && c.checklists.length > 0;
  const hasNumbers = c.show.numbers && c.numbers.length > 0;
  const hasStations = c.show.stations && stations.length > 0;
  const hasFaqs = c.show.faqs && c.faqs.length > 0;

  const nav = [
    hasVideo && ["video", L("Video", "ভিডিও")],
    hasDos && ["dos", L("Do & Don't", "করণীয় ও বর্জনীয়")],
    hasSteps && ["steps", L("Step by step", "ধাপে ধাপে")],
    hasEquipment && ["equipment", L("Equipment", "সরঞ্জাম")],
    hasLists && ["checklist", L("Checklist", "চেকলিস্ট")],
    hasNumbers && ["numbers", L("Emergency numbers", "জরুরি নম্বর")],
    hasStations && ["nearby", L("Nearby help", "কাছের সহায়তা")],
    hasFaqs && ["faq", L("FAQ", "প্রশ্ন-উত্তর")],
  ].filter(Boolean) as [string, string][];

  const firstStation = stations[0];
  const mapCenter = firstStation ? { center: [firstStation.lat, firstStation.lng] as [number, number] } : {};
  const preselect = () => sessionStorage.setItem("resq_preselect_type", key.toUpperCase());
  const reportLabel = L("Report this emergency", "এই জরুরি অবস্থার খবর দিন");
  const firstNumber = c.numbers[0];

  return (
    <div className="bg-background">
      <style>{`@media print { header, [data-sonner-toaster] { display: none !important; } body { background: #fff !important; } }`}</style>

      {/* Hero */}
      <section className="relative overflow-hidden bg-[#0b1426] text-white print:bg-white print:text-black">
        {c.heroImageUrl && <img src={c.heroImageUrl} alt="" className="absolute inset-0 h-full w-full object-cover opacity-30 print:hidden" />}
        {heroVideo && <video key={heroVideo} src={heroVideo} poster={c.heroImageUrl || undefined} autoPlay muted loop playsInline aria-hidden="true" className="absolute inset-0 h-full w-full object-cover motion-reduce:hidden print:hidden" />}
        <div className={cn("absolute inset-0 bg-gradient-to-br print:hidden", heroVideo ? "from-[#0b1426]/85 via-[#0b1426]/60 to-[#7a1020]/40" : "from-[#0b1426]/95 via-[#0b1426]/85 to-[#7a1020]/70")} />
        <div className="relative mx-auto max-w-6xl px-4 py-12 lg:px-6 lg:py-16">
          <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
            <nav className="flex items-center gap-2 text-xs text-white/70" aria-label="Breadcrumb">
              <Link to="/" className="hover:text-white">{L("Home", "হোম")}</Link><span>/</span><span>{L("Safety guides", "নিরাপত্তা নির্দেশিকা")}</span><span>/</span><span className="text-white">{t(key.toUpperCase())}</span>
            </nav>
            <div className="flex items-center gap-2">
              <div className="flex overflow-hidden rounded-md border border-white/25 text-xs font-semibold" role="group" aria-label="Language">
                <button type="button" onClick={() => setLang("en")} className={cn("px-3 py-1.5 transition", lang === "en" ? "bg-white text-[#0b1426]" : "text-white/80 hover:bg-white/10")}>EN</button>
                <button type="button" onClick={() => setLang("bn")} className={cn("px-3 py-1.5 transition", lang === "bn" ? "bg-white text-[#0b1426]" : "text-white/80 hover:bg-white/10")}>বাংলা</button>
              </div>
              <Button type="button" size="sm" variant="outline" className="border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white" onClick={() => window.print()}><UiIcon name="printer" />{L("Print poster", "পোস্টার প্রিন্ট")}</Button>
            </div>
          </div>

          <div className="mt-10 flex items-center gap-3">
            <span className="grid h-14 w-14 place-items-center rounded-xl bg-white/10 print:bg-transparent"><EmergencyIcon type={key.toUpperCase()} /></span>
            <span className="rounded-full border border-white/25 px-3 py-1 text-xs font-semibold uppercase tracking-wide print:border-black">{t(key.toUpperCase())}</span>
          </div>
          <h1 className="mt-5 max-w-3xl font-display text-4xl font-semibold leading-tight md:text-5xl">{title}</h1>
          <p className="mt-3 max-w-2xl text-lg text-white/85 print:text-black">{tr(c.tagline, lang)}</p>
          <p className="mt-5 max-w-3xl text-sm leading-7 text-white/70 print:text-black">{tr(c.intro, lang)}</p>

          <div className="mt-8 flex flex-wrap gap-3 print:hidden">
            <Button asChild size="lg" variant="destructive" className="h-12 px-6 font-bold">
              <Link to="/citizen" onClick={preselect}><UiIcon name="siren" />{reportLabel}</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-12 border-white/30 bg-transparent px-6 font-bold text-white hover:bg-white/10 hover:text-white">
              <a href="tel:999"><UiIcon name="phone" />{L("Call 999", "৯৯৯-এ কল করুন")}</a>
            </Button>
          </div>

          {hasNumbers && (
            <div className="mt-8 flex flex-wrap gap-2">
              {c.numbers.slice(0, 3).map((n, i) => (
                <a key={i} href={telHref(n.number)} className="flex items-center gap-2 rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-xs hover:bg-white/10 print:border-black">
                  <UiIcon name="phone" className="h-3.5 w-3.5" /><span className="font-mono text-sm font-bold">{n.number}</span><span className="text-white/70 print:text-black">{tr(n.name, lang)}</span>
                </a>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Section navigation */}
      {nav.length > 0 && (
        <nav className="sticky top-[3.75rem] z-30 border-b border-border bg-background/95 backdrop-blur print:hidden" aria-label="Sections">
          <div className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 lg:px-6">
            {nav.map(([id, label]) => <a key={id} href={`#${id}`} className="shrink-0 px-3 py-3 text-xs font-semibold text-muted-foreground transition hover:text-primary">{label}</a>)}
          </div>
        </nav>
      )}

      {key === "fire" && <FireSigns lang={lang} />}

      {hasVideo && (
        <Section id="video" title={tr(c.video.title, lang) || L("Watch and learn", "দেখে শিখুন")} className="print:hidden">
          <div className="aspect-video overflow-hidden rounded-xl border border-border bg-black shadow-card">
            {yt ? (
              <iframe className="h-full w-full" src={`https://www.youtube-nocookie.com/embed/${yt}`} title={tr(c.video.title, lang) || "Safety video"} allowFullScreen referrerPolicy="strict-origin-when-cross-origin" allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" />
            ) : (
              <video className="h-full w-full" src={c.video.url} controls playsInline preload="metadata" />
            )}
          </div>
        </Section>
      )}

      {hasDos && (
        <Section id="dos" title={L("Do and Don't", "করণীয় ও বর্জনীয়")} subtitle={L("Quick rules that save lives. Read them with your family.", "জীবন বাঁচানোর দ্রুত নিয়ম। পরিবারের সবার সঙ্গে পড়ুন।")} className="bg-muted/40 print:bg-transparent">
          <div className="grid gap-5 md:grid-cols-2">
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-5">
              <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-emerald-700"><UiIcon name="check" className="h-5 w-5" />{L("Do", "করুন")}</h3>
              <ul className="mt-4 space-y-3">{c.dos.map((item, i) => <li key={i} className="flex gap-3 text-sm leading-6"><span className="mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-600 text-white"><UiIcon name="check" className="h-3 w-3" /></span><span>{tr(item, lang)}</span></li>)}</ul>
            </div>
            <div className="rounded-xl border border-critical/30 bg-critical-soft/40 p-5">
              <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-critical"><UiIcon name="cross" className="h-5 w-5" />{L("Don't", "করবেন না")}</h3>
              <ul className="mt-4 space-y-3">{c.donts.map((item, i) => <li key={i} className="flex gap-3 text-sm leading-6"><span className="mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-critical text-white"><UiIcon name="cross" className="h-3 w-3" /></span><span>{tr(item, lang)}</span></li>)}</ul>
            </div>
          </div>
        </Section>
      )}

      {hasSteps && (
        <Section id="steps" title={L("Step by step", "ধাপে ধাপে করণীয়")}>
          <div className="space-y-10 print:space-y-4">
            {c.stepGroups.map((group, gi) => (
              <div key={gi} className="break-inside-avoid">
                <h3 className="font-display text-xl font-semibold">{tr(group.title, lang)}</h3>
                {group.intro && <p className="mt-1 text-sm text-muted-foreground">{tr(group.intro, lang)}</p>}
                <ol className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {group.steps.map((step, si) => (
                    <li key={si} className="rounded-xl border border-border bg-card p-4 shadow-card">
                      <span className="grid h-8 w-8 place-items-center rounded-full bg-primary text-sm font-bold text-primary-foreground">{si + 1}</span>
                      <p className="mt-3 text-sm font-semibold">{tr(step.title, lang)}</p>
                      <p className="mt-1 text-sm leading-6 text-muted-foreground">{tr(step.body, lang)}</p>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </Section>
      )}

      {hasEquipment && (
        <Section id="equipment" title={tr(c.equipment.title, lang) || L("Equipment guide", "সরঞ্জাম নির্দেশিকা")} className="bg-muted/40 print:bg-transparent">
          {c.equipment.intro && (
            <div className="mb-6 flex gap-3 rounded-xl border border-primary/30 bg-primary-soft p-4 text-sm leading-6">
              <UiIcon name="shield-check" className="mt-0.5 h-5 w-5 shrink-0 text-primary" /><p>{tr(c.equipment.intro, lang)}</p>
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {c.equipment.items.map((item, i) => (
              <div key={i} className="break-inside-avoid rounded-xl border border-border bg-card p-4 shadow-card">
                <p className="font-semibold">{tr(item.name, lang)}</p>
                {item.useFor.en || item.useFor.bn ? <p className="mt-3 text-xs"><span className="font-bold text-emerald-700">{L("Use on: ", "ব্যবহার করুন: ")}</span><span className="text-muted-foreground">{tr(item.useFor, lang)}</span></p> : null}
                {item.avoid.en || item.avoid.bn ? <p className="mt-2 text-xs"><span className="font-bold text-critical">{L("Avoid: ", "সতর্কতা: ")}</span><span className="text-muted-foreground">{tr(item.avoid, lang)}</span></p> : null}
              </div>
            ))}
          </div>
        </Section>
      )}

      {key === "fire" && <FireExtras lang={lang} />}

      {hasLists && (
        <Section id="checklist" title={L("Safety checklist", "নিরাপত্তা চেকলিস্ট")} subtitle={L("Tick what you have done. Your progress is saved on this device.", "যা করা হয়েছে তাতে টিক দিন। আপনার অগ্রগতি এই ডিভাইসে সংরক্ষিত থাকবে।")}>
          <div className="grid gap-5 lg:grid-cols-3">
            {c.checklists.map((group, gi) => {
              const done = group.items.filter((_, ii) => checked[`${gi}-${ii}`]).length;
              const pct = group.items.length ? Math.round((done / group.items.length) * 100) : 0;
              return (
                <div key={gi} className="break-inside-avoid rounded-xl border border-border bg-card p-5 shadow-card">
                  <div className="flex items-center justify-between gap-2"><h3 className="font-display text-lg font-semibold">{tr(group.title, lang)}</h3><span className="text-xs font-semibold text-primary">{done}/{group.items.length}</span></div>
                  <Progress value={pct} className="mt-3 h-1.5 print:hidden" />
                  <ul className="mt-4 space-y-3">
                    {group.items.map((item, ii) => (
                      <li key={ii}>
                        <label className="flex cursor-pointer items-start gap-3 text-sm leading-6">
                          <input type="checkbox" className="mt-1.5 h-4 w-4 shrink-0 accent-primary" checked={!!checked[`${gi}-${ii}`]} onChange={(e) => setChecked((cur) => ({ ...cur, [`${gi}-${ii}`]: e.target.checked }))} />
                          <span className={cn(checked[`${gi}-${ii}`] && "text-muted-foreground line-through")}>{tr(item, lang)}</span>
                        </label>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </Section>
      )}

      {hasNumbers && (
        <Section id="numbers" title={L("Emergency numbers", "জরুরি নম্বর")} subtitle={L("Tap a number to call from your phone.", "ফোন থেকে কল করতে নম্বরে চাপ দিন।")} className="bg-muted/40 print:bg-transparent">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {c.numbers.map((n, i) => (
              <div key={i} className="break-inside-avoid rounded-xl border border-border bg-card p-5 shadow-card">
                <p className="text-sm font-semibold leading-5">{tr(n.name, lang)}</p>
                <p className="mt-3 font-mono text-4xl font-bold tracking-wide text-critical">{n.number}</p>
                {(n.note.en || n.note.bn) && <p className="mt-2 text-xs text-muted-foreground">{tr(n.note, lang)}</p>}
                <Button asChild className="mt-4 w-full print:hidden"><a href={telHref(n.number)}><UiIcon name="phone" />{L("Call now", "এখনই কল করুন")}</a></Button>
              </div>
            ))}
          </div>
        </Section>
      )}

      {hasStations && (
        <Section id="nearby" title={L("Nearby help", "কাছের সহায়তা কেন্দ্র")} subtitle={L("Allow your location to see the closest stations first.", "সবচেয়ে কাছের কেন্দ্র আগে দেখতে লোকেশন অনুমতি দিন।")}>
          <Button type="button" variant="outline" size="sm" onClick={locate} className="mb-4 print:hidden"><UiIcon name="crosshair" />{L("Use my location", "আমার অবস্থান ব্যবহার করুন")}</Button>
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
            <ClientMap
              className="h-96 print:hidden"
              zoom={me ? 12 : 10}
              {...mapCenter}
              pin={me}
              points={stations.map((s) => ({ id: s._id, lat: s.lat, lng: s.lng, color: "#2563eb", radius: 9, label: lang === "bn" && s.nameBn ? s.nameBn : s.name, sub: s.phone || s.address || "" }))}
            />
            <ul className="max-h-96 space-y-3 overflow-y-auto print:max-h-none">
              {stations.map((s) => (
                <li key={s._id} className="break-inside-avoid rounded-xl border border-border bg-card p-4 shadow-card">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold">{lang === "bn" && s.nameBn ? s.nameBn : s.name}</p>
                      <p className="mt-1 flex items-start gap-1 text-xs text-muted-foreground"><UiIcon name="map-pin" className="mt-0.5 h-3 w-3 shrink-0" />{[s.address, s.district].filter(Boolean).join(", ") || `${s.lat.toFixed(4)}, ${s.lng.toFixed(4)}`}</p>
                    </div>
                    {s.km != null && <span className="shrink-0 rounded-full bg-primary-soft px-2 py-1 text-[11px] font-bold text-primary">{s.km.toFixed(1)} km</span>}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2 print:hidden">
                    {s.phone && <Button asChild size="sm"><a href={telHref(s.phone)}><UiIcon name="phone" />{L("Call", "কল")}</a></Button>}
                    <Button asChild size="sm" variant="outline"><a href={`https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}`} target="_blank" rel="noreferrer"><UiIcon name="navigation" />{L("Directions", "পথনির্দেশ")}</a></Button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </Section>
      )}

      {hasFaqs && (
        <Section id="faq" title={L("Frequently asked questions", "সাধারণ প্রশ্ন-উত্তর")} className="bg-muted/40 print:hidden">
          <Accordion type="single" collapsible className="max-w-3xl rounded-xl border border-border bg-card px-5 shadow-card">
            {c.faqs.map((f, i) => (
              <AccordionItem key={i} value={`faq-${i}`}>
                <AccordionTrigger className="text-left text-sm font-semibold">{tr(f.q, lang)}</AccordionTrigger>
                <AccordionContent className="text-sm leading-6 text-muted-foreground">{tr(f.a, lang)}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Section>
      )}

      {key === "fire" && (
        <div className="fixed inset-x-0 bottom-0 z-40 flex gap-2 border-t border-border bg-background/95 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] backdrop-blur md:hidden print:hidden">
          <Button asChild variant="outline" className="h-12 flex-1 font-bold"><a href="tel:999"><UiIcon name="phone" />{L("Call 999", "৯৯৯ কল")}</a></Button>
          <Button asChild variant="destructive" className="h-12 flex-1 font-bold"><Link to="/citizen" onClick={preselect}><UiIcon name="siren" />{reportLabel}</Link></Button>
        </div>
      )}

      {/* Closing call to action */}
      <section className="bg-[#0b1426] py-12 text-white print:hidden">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-4 text-center lg:px-6">
          <UiIcon name="siren" className="h-8 w-8 text-critical" />
          <h2 className="font-display text-2xl font-semibold md:text-3xl">{L("In an emergency, every minute matters", "জরুরি অবস্থায় প্রতিটি মিনিট গুরুত্বপূর্ণ")}</h2>
          <p className="max-w-xl text-sm text-white/70">{L("Report it on ResQBD so nearby verified volunteers are alerted, and call 999 if life is in danger.", "ResQBD-তে জানান যেন কাছের যাচাইকৃত স্বেচ্ছাসেবকরা সতর্ক হন, আর জীবন ঝুঁকিতে থাকলে ৯৯৯-এ কল করুন।")}</p>
          <div className="mt-2 flex flex-wrap justify-center gap-3">
            <Button asChild size="lg" variant="destructive" className="h-12 px-6 font-bold"><Link to="/citizen" onClick={preselect}><UiIcon name="siren" />{reportLabel}</Link></Button>
            {firstNumber && <Button asChild size="lg" variant="outline" className="h-12 border-white/30 bg-transparent px-6 font-bold text-white hover:bg-white/10 hover:text-white"><a href={telHref(firstNumber.number)}><UiIcon name="phone" />{firstNumber.number}</a></Button>}
          </div>
        </div>
      </section>

      <p className="mx-auto max-w-6xl px-4 pb-28 pt-6 md:pb-6 text-center text-[11px] text-muted-foreground lg:px-6">
        {L("This guide is general safety information. It does not replace professional training or emergency services.", "এই নির্দেশিকা সাধারণ নিরাপত্তা তথ্য। এটি পেশাদার প্রশিক্ষণ বা জরুরি সেবার বিকল্প নয়।")}
      </p>
    </div>
  );
}