import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Clock3, Navigation, RadioTower, Siren } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { RoleGate } from "@/components/RoleGate";
import { ClientMap, levelColor } from "@/components/ClientMap";
import { LevelBadge, Panel, ScoreBreakdown, StatusBadge } from "@/components/Bits";
import { api, type Assignment, type Incident } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { playSiren } from "@/lib/alerts";
import { DashboardShell } from "@/components/DashboardShell";

export const Route = createFileRoute("/volunteer")({
  head: () => ({
    meta: [
      { title: "Volunteer Dashboard — ResQBD" },
      { name: "description", content: "Go online, receive emergency offers, and update your response status in the field." },
      { property: "og:title", content: "Volunteer Dashboard — ResQBD" },
      { property: "og:description", content: "Receive emergency offers and update your response status." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <RoleGate role="VOLUNTEER">
      <VolunteerDash />
    </RoleGate>
  ),
});

const inc = (a: Assignment) => (typeof a.incident === "object" ? (a.incident as Incident) : null);

function VolunteerDash() {
  const { t } = useI18n();
  const qc = useQueryClient();

  const profile = useQuery({ queryKey: ["vol-me"], queryFn: () => api<{ profile: any }>("/volunteers/me") });
  const assignments = useQuery({
    queryKey: ["my-assignments"],
    queryFn: () => api<{ items: Assignment[] }>("/assignments/my?limit=30"),
    refetchInterval: 15000,
  });
  const p = profile.data?.profile;
  const items = assignments.data?.items ?? [];
  const offers = items.filter((a) => a.status === "OFFERED" && (!a.expiresAt || new Date(a.expiresAt) > new Date()));
  const active = items.find((a) => ["ACCEPTED", "EN_ROUTE", "ON_SCENE"].includes(a.status));
  const history = items.filter((a) => !["OFFERED", "ACCEPTED", "EN_ROUTE", "ON_SCENE"].includes(a.status));

  // audio alert on new offer
  const seen = useRef<Set<string>>(new Set());
  useEffect(() => {
    let fresh = false;
    offers.forEach((o) => {
      if (!seen.current.has(o._id)) {
        seen.current.add(o._id);
        fresh = true;
      }
    });
    if (fresh) playSiren();
  }, [offers]);

  const availability = useMutation({
    mutationFn: (isAvailable: boolean) => api("/volunteers/me/availability", { method: "PATCH", body: { isAvailable } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["vol-me"] }),
    onError: (e: any) => toast.error(e.message),
  });

  // background location updates while available
  const [lastSync, setLastSync] = useState<Date | null>(null);
  useEffect(() => {
    if (!p?.isAvailable && !active) return;
    if (!navigator.geolocation) return;
    let lastSent = 0;
    const id = navigator.geolocation.watchPosition(
      (pos) => {
        if (Date.now() - lastSent < 30000) return;
        lastSent = Date.now();
        api("/volunteers/me/location", {
          method: "PATCH",
          body: { latitude: pos.coords.latitude, longitude: pos.coords.longitude },
        })
          .then(() => setLastSync(new Date()))
          .catch(() => {});
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 15000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [p?.isAvailable, active]);

  return (
    <DashboardShell role="volunteer">
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 lg:px-6">
        <section className="grid gap-4 rounded-lg border border-border bg-card p-5 shadow-card md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
          <div><p className="text-xs font-semibold text-primary">Responder workspace</p><h1 className="mt-1 font-display text-2xl font-semibold">Welcome, {p?.user?.name ?? "Responder"}</h1><p className="mt-1 text-sm text-muted-foreground">Stay available and respond quickly to nearby emergencies.</p></div>
          <div className="flex items-center justify-between gap-5 rounded-lg border border-border bg-workspace p-3"><div><p className="text-sm font-semibold">{t("available")}</p><p className={p?.isAvailable ? "text-xs text-success" : "text-xs text-muted-foreground"}>{p?.isAvailable ? t("online") : t("offline")}</p></div><Switch checked={!!p?.isAvailable} disabled={!p || availability.isPending} onCheckedChange={(value) => availability.mutate(value)} /></div>
        </section>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[["New Alerts", offers.length, Siren, "text-critical bg-critical-soft"], ["On-Going", active ? 1 : 0, RadioTower, "text-high bg-high-soft"], ["Completed", p?.totalCompleted ?? 0, CheckCircle2, "text-success bg-success-soft"], ["Total Incidents", items.length, Clock3, "text-low bg-low-soft"]].map(([label, value, Icon, tone]) => <div key={String(label)} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg border border-border bg-card p-4 shadow-card"><div><p className="text-2xl font-bold">{value}</p><p className="text-xs text-muted-foreground">{label}</p></div><span className={`grid h-10 w-10 place-items-center rounded-md ${tone}`}><Icon className="h-5 w-5" /></span></div>)}
        </div>
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(280px,.6fr)]">
          <ActiveAssignment a={active} vol={p?.currentLocation} />
          <div className="space-y-5"><Panel title="Recent Emergency Alerts">{!offers.length && <p className="py-8 text-center text-xs text-muted-foreground">No new emergency offers.</p>}{offers.slice(0, 4).map((offer) => { const incident = inc(offer); return <div key={offer._id} className="border-b border-border py-3 last:border-0">{incident && <div className="flex items-center justify-between gap-2"><div className="min-w-0"><p className="truncate text-sm font-semibold">{t(incident.type)}</p><p className="truncate text-xs text-muted-foreground">{incident.location.address ?? incident.trackingId}</p></div><LevelBadge level={incident.priority?.level} /></div>}</div>; })}</Panel><Panel title={t("history")}><p className="mb-3 text-[10px] text-muted-foreground">{t("locationSync")}: {lastSync ? lastSync.toLocaleTimeString() : "—"}</p>{!history.length && <p className="text-xs text-muted-foreground">{t("none")}</p>}<div className="space-y-3">{history.slice(0, 8).map((assignment) => { const incident = inc(assignment); return <div key={assignment._id} className="flex items-center justify-between gap-2 text-xs"><span className="min-w-0 truncate">{incident ? `${incident.trackingId} · ${t(incident.type)}` : assignment._id.slice(-6)}</span><StatusBadge status={assignment.status} /></div>; })}</div></Panel></div>
        </div>
        {offers[0] && <OfferModal key={offers[0]._id} a={offers[0]} />}
      </div>
    </DashboardShell>
  );
}

function ActiveAssignment({ a, vol }: { a?: Assignment | undefined; vol?: { lat: number; lng: number } | undefined }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const m = useMutation({
    mutationFn: (status: string) => {
      if (!a) throw new Error("No active assignment");
      return api(`/assignments/${a._id}/status`, { method: "PATCH", body: { status } });
    },
    onSuccess: () => qc.invalidateQueries(),
    onError: (e: any) => toast.error(e.message),
  });
  if (!a) {
    return (
      <Panel title={t("activeAssignment")}>
        <p className="py-16 text-center text-sm text-muted-foreground">{t("noActive")}</p>
      </Panel>
    );
  }
  const i = inc(a);
  const next: Record<string, [string, string]> = {
    ACCEPTED: ["EN_ROUTE", t("markEnRoute")],
    EN_ROUTE: ["ON_SCENE", t("markOnScene")],
    ON_SCENE: ["COMPLETED", t("markCompleted")],
  };
  const n = next[a.status];
  const steps = ["ACCEPTED", "EN_ROUTE", "ON_SCENE", "COMPLETED"];
  return (
    <Panel title={t("activeAssignment")} right={<StatusBadge status={a.status} />}>
      {i && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs text-muted-foreground">{i.trackingId}</span>
            <span className="font-display text-xl font-bold">{t(i.type)}</span>
            <LevelBadge level={i.priority?.level} />
          </div>
          <p className="text-sm">{i.description}</p>
          <p className="text-xs text-muted-foreground">
            {i.location.address ?? `${i.location.lat}, ${i.location.lng}`}
            {i.reporter?.name && ` · ${i.reporter.name} ${i.reporter.phone ?? ""}`}
          </p>
          <div className="flex gap-1">
            {steps.map((s) => (
              <div
                key={s}
                className={`h-1.5 flex-1 rounded ${steps.indexOf(s) <= steps.indexOf(a.status) ? "bg-primary" : "bg-border"}`}
              />
            ))}
          </div>
          <ClientMap
            className="h-[min(24rem,46vh)] min-h-64"
            center={[i.location.lat, i.location.lng]}
            zoom={13}
            points={[
              { id: "inc", lat: i.location.lat, lng: i.location.lng, color: levelColor(i.priority?.level), label: t(i.type) },
              ...(vol ? [{ id: "me", lat: vol.lat, lng: vol.lng, color: "#22c55e", label: "You", kind: "volunteer" as const }] : []),
            ]}
          />
          <div className="flex flex-wrap gap-2">
            {n && (
              <Button size="lg" onClick={() => m.mutate(n[0])} disabled={m.isPending}>
                {n[1]}
              </Button>
            )}
            <Button size="lg" variant="outline" asChild>
              <a
                target="_blank"
                rel="noreferrer"
                href={`https://www.google.com/maps/dir/?api=1&destination=${i.location.lat},${i.location.lng}`}
              >
                <Navigation className="mr-2 h-4 w-4" /> {t("directions")}
              </a>
            </Button>
          </div>
        </div>
      )}
    </Panel>
  );
}

function OfferModal({ a }: { a: Assignment }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const i = inc(a);
  const total = a.expiresAt && a.offeredAt ? new Date(a.expiresAt).getTime() - new Date(a.offeredAt).getTime() : 300000;
  const [left, setLeft] = useState(() => (a.expiresAt ? new Date(a.expiresAt).getTime() - Date.now() : total));
  useEffect(() => {
    const id = setInterval(() => {
      const l = a.expiresAt ? new Date(a.expiresAt).getTime() - Date.now() : 0;
      setLeft(l);
      if (l <= 0) {
        clearInterval(id);
        qc.invalidateQueries({ queryKey: ["my-assignments"] });
      }
    }, 500);
    return () => clearInterval(id);
  }, [a.expiresAt, qc]);
  const act = useMutation({
    mutationFn: (kind: "accept" | "decline") =>
      api(`/assignments/${a._id}/${kind}`, { method: "POST", body: kind === "decline" ? {} : undefined }),
    onSuccess: (_d, kind) => {
      toast.success(kind === "accept" ? t("accept") : t("decline"));
      qc.invalidateQueries();
    },
    onError: (e: any) => toast.error(e.message),
  });
  const secs = Math.max(0, Math.floor(left / 1000));
  return (
    <Dialog open>
      <DialogContent className="z-[1200] border-primary [&>button]:hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-primary">
            <Siren className="h-5 w-5 animate-pulse" /> {t("newOffer")}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          {i && (
            <>
              <div className="flex items-center gap-2">
                <span className="font-display text-2xl font-bold">{t(i.type)}</span>
                <LevelBadge level={i.priority?.level} />
              </div>
              <p className="text-sm">{i.description}</p>
              <p className="text-xs text-muted-foreground">{i.location.address}</p>
            </>
          )}
          <div className="flex gap-4 text-sm">
            <span>
              {t("distance")}: <b className="font-mono">{a.distanceKm ?? "—"} km</b>
            </span>
            <span>
              {t("match")}: <b className="font-mono">{a.matchScore ?? "—"}</b>
            </span>
          </div>
          {a.matchBreakdown && (
            <ScoreBreakdown
              title={t("match")}
              score={a.matchScore}
              breakdown={{ distance: a.matchBreakdown.distance, skill: a.matchBreakdown.skill, workload: a.matchBreakdown.workload }}
            />
          )}
          <div>
            <div className="flex justify-between text-xs">
              <span>{t("expiresIn")}</span>
              <span className="font-mono font-bold text-primary">
                {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, "0")}
              </span>
            </div>
            <div className="mt-1 h-2 overflow-hidden rounded bg-border">
              <div className="h-full bg-primary transition-all" style={{ width: `${Math.max(0, (left / total) * 100)}%` }} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" size="lg" disabled={act.isPending} onClick={() => act.mutate("decline")}>
              {t("decline")}
            </Button>
            <Button size="lg" disabled={act.isPending || secs <= 0} onClick={() => act.mutate("accept")}>
              {t("accept")}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
