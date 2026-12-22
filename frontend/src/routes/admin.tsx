import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RoleGate } from "@/components/RoleGate";
import { ClientMap, levelColor } from "@/components/ClientMap";
import { LevelBadge, Panel, ScoreBreakdown, StatusBadge } from "@/components/Bits";
import { api, type Incident } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { Activity, AlertTriangle, CheckCircle2, RadioTower, ShieldCheck, Siren, UsersRound } from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";
import { SiteContentManager } from "@/components/SiteContentManager";
import { SafetyGuideEditor } from "@/components/SafetyGuideEditor";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Mission Control — ResQBD" },
      { name: "description", content: "Live map of incidents and volunteers, metrics, rematching and user management." },
      { property: "og:title", content: "Mission Control — ResQBD" },
      { property: "og:description", content: "Live incident map, metrics and dispatch controls." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <RoleGate role="ADMIN">
      <MissionControl />
    </RoleGate>
  ),
});

const OPEN = ["REPORTED", "PRIORITIZED", "MATCHING", "ASSIGNED", "ESCALATED", "ACCEPTED", "EN_ROUTE", "ON_SCENE"];

function MissionControl() {
  const { t } = useI18n();
  const [section, setSection] = useState("incidents");
  return (
    <DashboardShell role="admin" activeSection={section} onSectionChange={setSection}>
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 lg:px-6">
      <div><p className="text-xs font-semibold text-primary">National operations</p><h1 className="mt-1 font-display text-2xl font-semibold">Admin Dashboard</h1><p className="mt-1 text-sm text-muted-foreground">Monitor emergencies, responders, and dispatch performance in real time.</p></div>
      <Metrics />
      <Tabs value={section} onValueChange={setSection}>
        <TabsList className="max-w-full justify-start overflow-x-auto bg-card shadow-card">
          <TabsTrigger value="incidents">{t("incidents")}</TabsTrigger>
          <TabsTrigger value="volunteers">{t("volunteers")}</TabsTrigger>
          <TabsTrigger value="users">{t("users")}</TabsTrigger>
          <TabsTrigger value="scoring">{t("scoring")}</TabsTrigger>
          <TabsTrigger value="content">Site Content</TabsTrigger>
          <TabsTrigger value="safety">Safety Guides</TabsTrigger>
        </TabsList>
        <TabsContent value="incidents">
          <IncidentsBoard />
        </TabsContent>
        <TabsContent value="volunteers">
          <VolunteersTable />
        </TabsContent>
        <TabsContent value="users">
          <UsersTable />
        </TabsContent>
        <TabsContent value="scoring">
          <ScoringView />
        </TabsContent>
        <TabsContent value="content">
          <SiteContentManager />
        </TabsContent>
        <TabsContent value="safety">
          <SafetyGuideEditor />
        </TabsContent>
      </Tabs>
    </div>
    </DashboardShell>
  );
}

function Metrics() {
  const { t } = useI18n();
  const { data, error } = useQuery({
    queryKey: ["admin-dash"],
    queryFn: () => api<any>("/admin/dashboard"),
    refetchInterval: 30000,
  });
  if (error) return <p className="text-sm text-destructive">{(error as Error).message}</p>;
  const cards = [
    ["Total Incidents", data?.incidents.total ?? data?.incidents.openTotal, Activity, "bg-low-soft text-low"],
    ["Active Incidents", data?.incidents.openTotal, RadioTower, "bg-primary-soft text-primary"],
    ["Critical Incidents", data?.incidents.needsAttention, AlertTriangle, "bg-critical-soft text-critical"],
    ["Total Responders", data?.volunteers.total, UsersRound, "bg-success-soft text-success"],
  ] as const;
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {cards.map(([label, value, Icon, tone]) => (
        <div key={label} className="grid min-h-24 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg border border-border bg-card p-4 shadow-card">
          <div><p className="text-2xl font-bold">{value ?? "—"}</p><p className="mt-1 text-xs text-muted-foreground">{label}</p></div><span className={`grid h-10 w-10 place-items-center rounded-md ${tone}`}><Icon className="h-5 w-5" /></span>
        </div>
      ))}
    </div>
  );
}

function IncidentsBoard() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [sel, setSel] = useState<string | null>(null);
  const [filter, setFilter] = useState<"open" | "all">("open");
  const mapInc = useQuery({ queryKey: ["map-inc"], queryFn: () => api<{ items: Incident[] }>("/admin/map/incidents") });
  const mapVol = useQuery({ queryKey: ["map-vol"], queryFn: () => api<{ items: any[] }>("/admin/map/volunteers") });
  const list = useQuery({
    queryKey: ["admin-incidents"],
    queryFn: () => api<{ items: Incident[] }>("/incidents?sort=priority&limit=50"),
  });
  const act = useMutation({
    mutationFn: ({ id, kind }: { id: string; kind: "rematch" | "close" | "cancel" | "false-report" }) =>
      kind === "cancel"
        ? api(`/incidents/${id}/cancel`, { method: "PATCH", body: { reason: "Cancelled by admin" } })
        : api(`/incidents/${id}/${kind}`, { method: "POST", body: {} }),
    onSuccess: () => {
      toast.success("Done");
      qc.invalidateQueries();
    },
    onError: (e: any) => toast.error(e.message),
  });

  const points = [
    ...(mapInc.data?.items ?? []).map((i) => ({
      id: i._id,
      lat: i.location.lat,
      lng: i.location.lng,
      color: levelColor(i.priority?.level),
      radius: 8 + (i.priority?.score ?? 0) / 10,
      label: `${i.trackingId} · ${i.type}`,
      sub: `${i.status} · ${i.priority?.score ?? "-"}`,
    })),
    ...(mapVol.data?.items ?? [])
      .filter((v) => v.currentLocation)
      .map((v) => ({
        id: v._id,
        kind: "volunteer" as const,
        lat: v.currentLocation.lat,
        lng: v.currentLocation.lng,
        color: v.activeAssignmentCount ? "#fb8500" : v.isAvailable ? "#22c55e" : "#64748b",
        label: v.user?.name ?? "Volunteer",
        sub: v.skills?.join(", "),
      })),
  ];
  const items = (list.data?.items ?? []).filter((i) => filter === "all" || OPEN.includes(i.status));

  return (
    <div className="space-y-4"><div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
      <Panel
        title={t("liveMap")}
        right={
          <div className="flex gap-3 text-[10px] text-muted-foreground">
            {["CRITICAL", "HIGH", "MEDIUM", "LOW"].map((l) => (
              <span key={l} className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full" style={{ background: levelColor(l) }} /> {t(l)}
              </span>
            ))}
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full border border-foreground bg-success" /> {t("volunteers")}
            </span>
          </div>
        }
      >
        <ClientMap points={points} className="h-[min(34rem,62vh)] min-h-80" />
      </Panel>
      <Panel
        title={t("incidents")}
        right={
          <div className="flex gap-1 text-xs">
            {(["open", "all"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`rounded px-2 py-0.5 ${filter === f ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
              >
                {f}
              </button>
            ))}
          </div>
        }
      >
        {list.error && <p className="text-sm text-destructive">{(list.error as Error).message}</p>}
        <div className="max-h-[min(34rem,62vh)] space-y-2 overflow-auto pr-1">
          {!items.length && <p className="text-sm text-muted-foreground">{t("none")}</p>}
          {items.map((i) => (
            <div key={i._id} className="rounded-lg border border-border p-3">
              <button className="w-full text-left" onClick={() => setSel(sel === i._id ? null : i._id)}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-lg font-bold" style={{ color: levelColor(i.priority?.level) }}>
                    {i.priority?.score ?? "—"}
                  </span>
                  <span className="font-semibold">{t(i.type)}</span>
                  <LevelBadge level={i.priority?.level} />
                  <StatusBadge status={i.status} />
                </div>
                <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                  {i.trackingId} · {i.location.address ?? i.location.district} · {new Date(i.createdAt).toLocaleTimeString()}
                </p>
              </button>
              {sel === i._id && (
                <div className="mt-3 space-y-2">
                  <p className="text-sm">{i.description}</p>
                                    <p className="text-xs text-muted-foreground">
                    Reporter: {i.reporterName ?? i.reporter?.name ?? "Guest"} · {i.reporterPhone ?? i.reporter?.phone ?? "—"}
                    {(i.reportCount ?? 1) > 1 ? ` · ${i.reportCount} reports` : ""}
                  </p>
                  {(i.photoUrl || i.videoUrl) && (
                    <div className="grid gap-2 sm:grid-cols-2">
                      {i.photoUrl && <img src={i.photoUrl} alt="Live evidence" className="aspect-video w-full rounded-md object-cover" />}
                      {i.videoUrl && <video src={i.videoUrl} controls playsInline className="aspect-video w-full rounded-md bg-black object-cover" />}
                    </div>
                  )}
                  <ScoreBreakdown score={i.priority?.score} breakdown={i.priority?.breakdown} />
                  <div className="flex flex-wrap gap-2">
                    {OPEN.includes(i.status) && (
                      <Button size="sm" variant={i.dispatchApproved ? "outline" : "default"} onClick={() => act.mutate({ id: i._id, kind: "rematch" })}>
                        {i.dispatchApproved ? t("rematch") : "Approve & send to volunteers"}
                      </Button>
                    )}
                    {i.status === "RESOLVED" && (
                      <Button size="sm" onClick={() => act.mutate({ id: i._id, kind: "close" })}>
                        {t("close")}
                      </Button>
                    )}
                    {OPEN.includes(i.status) && i.status !== "ON_SCENE" && (
                      <Button size="sm" variant="ghost" className="text-destructive" onClick={() => act.mutate({ id: i._id, kind: "cancel" })}>
                        {t("cancel")}
                      </Button>
                    )}
                    {!i.falseReport && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-destructive"
                        onClick={() => {
                          if (window.confirm("Mark this as a false report? The reporter gets a strike and is blocked after 3 strikes.")) {
                            act.mutate({ id: i._id, kind: "false-report" });
                          }
                        }}
                      >
                        False report
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </Panel>
    </div><div className="grid gap-4 lg:grid-cols-[.8fr_1.2fr]"><EmergencyTypeChart items={list.data?.items ?? []} /><Panel title="Responder Status"><div className="grid grid-cols-3 gap-3 text-center"><div className="rounded-md bg-success-soft p-3"><ShieldCheck className="mx-auto h-5 w-5 text-success" /><p className="mt-2 text-xl font-bold">{(mapVol.data?.items ?? []).filter((item) => item.isAvailable).length}</p><p className="text-[10px] text-muted-foreground">Available</p></div><div className="rounded-md bg-high-soft p-3"><Siren className="mx-auto h-5 w-5 text-high" /><p className="mt-2 text-xl font-bold">{(mapVol.data?.items ?? []).filter((item) => item.activeAssignmentCount).length}</p><p className="text-[10px] text-muted-foreground">On Duty</p></div><div className="rounded-md bg-muted p-3"><CheckCircle2 className="mx-auto h-5 w-5 text-muted-foreground" /><p className="mt-2 text-xl font-bold">{(mapVol.data?.items ?? []).filter((item) => !item.isAvailable).length}</p><p className="text-[10px] text-muted-foreground">Offline</p></div></div></Panel></div></div>
  );
}

function EmergencyTypeChart({ items }: { items: Incident[] }) {
  const counts = items.reduce<Record<string, number>>((result, item) => ({ ...result, [item.type]: (result[item.type] ?? 0) + 1 }), {});
  const total = Math.max(1, items.length);
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5);
  return <Panel title="Emergency Type Statistics"><div className="grid grid-cols-[110px_minmax(0,1fr)] items-center gap-5"><div className="relative grid aspect-square place-items-center rounded-full bg-[conic-gradient(var(--primary)_0_36%,var(--critical)_36%_61%,var(--high)_61%_78%,var(--low)_78%_100%)]"><span className="grid h-16 w-16 place-items-center rounded-full bg-card text-center"><b className="text-xl">{items.length}</b></span></div><div className="space-y-2">{top.map(([type, count]) => <div key={type} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 text-xs"><span className="truncate text-muted-foreground">{type.replaceAll("_", " ")}</span><b>{Math.round(count / total * 100)}%</b></div>)}</div></div></Panel>;
}

function VolunteersTable() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const { data, error } = useQuery({ queryKey: ["admin-vols"], queryFn: () => api<{ items: any[] }>("/volunteers?limit=100") });
  const upd = useMutation({
    mutationFn: ({ userId, isVerified }: { userId: string; isVerified: boolean }) =>
      api(`/volunteers/${userId}`, { method: "PATCH", body: { isVerified } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-vols"] }),
    onError: (e: any) => toast.error(e.message),
  });
  return (
    <Panel>
      {error && <p className="text-sm text-destructive">{(error as Error).message}</p>}
      <table className="w-full text-sm">
        <thead className="text-left text-[11px] uppercase text-muted-foreground">
          <tr>
            <th className="py-2">Name</th>
            <th>Skills</th>
            <th>{t("online")}</th>
            <th>{t("active")}</th>
            <th>{t("COMPLETED")}</th>
            <th>{t("verified")}</th>
          </tr>
        </thead>
        <tbody>
          {data?.items.map((v) => (
            <tr key={v._id} className="border-t border-border">
              <td className="py-2">
                {v.user?.name}
                <div className="font-mono text-[10px] text-muted-foreground">{v.user?.phone}</div>
              </td>
              <td className="text-xs">{v.skills?.join(", ")}</td>
              <td>{v.isAvailable ? <span className="text-success">●</span> : <span className="text-muted-foreground">○</span>}</td>
              <td className="font-mono">
                {v.activeAssignmentCount}/{v.maxActiveAssignments}
              </td>
              <td className="font-mono">{v.totalCompleted}</td>
              <td>
                <Switch checked={v.isVerified} onCheckedChange={(x) => upd.mutate({ userId: v.user._id, isVerified: x })} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  );
}

function UsersTable() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const { data, error } = useQuery({ queryKey: ["admin-users"], queryFn: () => api<{ items: any[] }>("/users?limit=100") });
  const upd = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      api(`/users/${id}/status`, { method: "PATCH", body: { isActive } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-users"] }),
    onError: (e: any) => toast.error(e.message),
  });
  return (
    <Panel>
      {error && <p className="text-sm text-destructive">{(error as Error).message}</p>}
      <table className="w-full text-sm">
        <thead className="text-left text-[11px] uppercase text-muted-foreground">
          <tr>
            <th className="py-2">Name</th>
            <th>{t("phone")}</th>
            <th>Role</th>
            <th>Joined</th>
            <th>{t("active")}</th>
          </tr>
        </thead>
        <tbody>
          {data?.items.map((u) => (
            <tr key={u._id} className="border-t border-border">
              <td className="py-2">{u.name}</td>
              <td className="font-mono text-xs">{u.phone}</td>
              <td>
                <StatusBadge status={u.role} />
              </td>
              <td className="text-xs text-muted-foreground">{new Date(u.createdAt).toLocaleDateString()}</td>
              <td>
                <Switch
                  checked={u.isActive}
                  disabled={u.role === "ADMIN"}
                  onCheckedChange={(x) => upd.mutate({ id: u._id, isActive: x })}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  );
}

function ScoringView() {
  const { data, error } = useQuery({ queryKey: ["scoring"], queryFn: () => api<any>("/admin/config/scoring") });
  if (error) return <p className="text-sm text-destructive">{(error as Error).message}</p>;
  if (!data) return null;
  const pr = data.priority;
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {pr?.incidentType && <PointsTable title={`Incident type (max ${pr.incidentType.max})`} rows={pr.incidentType.points} />}
      {pr?.severity && <PointsTable title={`Severity (max ${pr.severity.max})`} rows={pr.severity.points} />}
      {pr?.elapsedTime && (
        <Panel title={`Elapsed time (max ${pr.elapsedTime.max})`}>
          <p className="font-mono text-sm">{pr.elapsedTime.pointsPerMinute} pts / minute waiting</p>
        </Panel>
      )}
      {pr?.populationDensity && (
        <PointsTable
          title={`Population density (max ${pr.populationDensity.max})`}
          rows={Object.fromEntries(pr.populationDensity.bands.map((b: any) => [`≥ ${b.minDensity}/km²`, b.points]))}
        />
      )}
      {Object.entries(data)
        .filter(([k]) => k !== "priority")
        .map(([k, v]) => (
          <Panel key={k} title={k} className="md:col-span-2">
            <pre className="overflow-auto text-xs text-muted-foreground">{JSON.stringify(v, null, 2)}</pre>
          </Panel>
        ))}
    </div>
  );
}

function PointsTable({ title, rows }: { title: string; rows: Record<string, number> }) {
  const max = Math.max(...Object.values(rows));
  return (
    <Panel title={title}>
      <div className="space-y-1.5">
        {Object.entries(rows).map(([k, v]) => (
          <div key={k} className="flex items-center gap-2 text-xs">
            <span className="w-36 shrink-0 text-muted-foreground">{k}</span>
            <div className="h-2 flex-1 rounded bg-border">
              <div className="h-full rounded bg-primary" style={{ width: `${(v / max) * 100}%` }} />
            </div>
            <span className="w-6 text-right font-mono">{v}</span>
          </div>
        ))}
      </div>
    </Panel>
  );
}