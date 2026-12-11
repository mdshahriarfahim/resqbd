import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Filter, MapPin, Search, ShieldCheck, Siren } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ClientMap, levelColor } from "@/components/ClientMap";
import { IncidentSummary, Panel } from "@/components/Bits";
import { useAuth } from "@/lib/auth";
import { api, type Assignment, type Incident } from "@/lib/api";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/map")({ head: () => ({ meta: [{ title: "Live Emergency Map — ResQBD" }, { name: "description", content: "View live incidents and responder activity across Bangladesh." }, { property: "og:title", content: "Live Emergency Map — ResQBD" }, { property: "og:description", content: "Live emergency incidents and responder locations." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }), component: LiveMapPage });

function LiveMapPage() {
  const { user } = useAuth();
  const [filter, setFilter] = useState<"all" | "incidents" | "responders">("all");
  const [search, setSearch] = useState("");
  const incidents = useQuery({ queryKey: ["map-page-incidents", user?.role], enabled: !!user, queryFn: async () => {
    if (user?.role === "ADMIN") return api<{ items: Incident[] }>("/admin/map/incidents");
    if (user?.role === "CITIZEN") return api<{ items: Incident[] }>("/incidents/my?limit=100");
    const data = await api<{ items: Assignment[] }>("/assignments/my?limit=100");
    return { items: data.items.flatMap((assignment) => typeof assignment.incident === "object" ? [assignment.incident] : []) };
  }});
  const responders = useQuery({ queryKey: ["map-page-responders"], enabled: user?.role === "ADMIN", queryFn: () => api<{ items: any[] }>("/admin/map/volunteers") });
  const filtered = useMemo(() => (incidents.data?.items ?? []).filter((item) => `${item.trackingId} ${item.type} ${item.location.address ?? ""}`.toLowerCase().includes(search.toLowerCase())), [incidents.data, search]);
  const points = [...(filter !== "responders" ? filtered.map((item) => ({ id: item._id, lat: item.location.lat, lng: item.location.lng, color: levelColor(item.priority?.level), label: `${item.trackingId} · ${item.type}`, sub: item.status })) : []), ...(filter !== "incidents" ? (responders.data?.items ?? []).filter((item) => item.currentLocation).map((item) => ({ id: item._id, lat: item.currentLocation.lat, lng: item.currentLocation.lng, color: "#2563eb", label: item.user?.name ?? "Responder", kind: "volunteer" as const })) : [])];
  return <div className="relative h-[calc(100vh-3.75rem)] min-h-[640px] overflow-hidden bg-workspace"><ClientMap points={points} className="h-full rounded-none border-0" zoom={12} /><div className="absolute left-3 right-3 top-3 z-[500] mx-auto grid max-w-4xl gap-2 rounded-lg border border-border bg-card/95 p-3 shadow-card backdrop-blur md:grid-cols-[minmax(0,1fr)_auto]"><div className="relative"><Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search incident or location…" className="pl-9" /></div><div className="grid grid-cols-3 gap-1">{(["all", "incidents", "responders"] as const).map((item) => <Button key={item} size="sm" variant={filter === item ? "default" : "outline"} onClick={() => setFilter(item)}><Filter className="hidden sm:block" />{item}</Button>)}</div></div>{filtered[0] && <Panel className="absolute bottom-5 left-3 z-[500] w-[min(25rem,calc(100vw-1.5rem))]"><IncidentSummary incident={filtered[0]} /><p className="mt-3 line-clamp-2 text-xs text-muted-foreground">{filtered[0].description}</p></Panel>}<div className="absolute bottom-5 right-3 z-[500] hidden rounded-lg border border-border bg-card/95 p-3 text-[10px] shadow-card backdrop-blur sm:block"><p className="mb-2 font-semibold">Map legend</p><div className="space-y-1.5"><p className="flex items-center gap-2"><Siren className="h-3 w-3 text-critical" />Emergency incident</p><p className="flex items-center gap-2"><MapPin className="h-3 w-3 text-low" />Responder</p><p className="flex items-center gap-2"><ShieldCheck className="h-3 w-3 text-success" />Available team</p></div></div>{!user && <div className="absolute inset-0 z-[600] grid place-items-center bg-background/80 p-4 backdrop-blur-sm"><Panel className="max-w-md text-center"><ShieldCheck className="mx-auto h-8 w-8 text-primary" /><h1 className="mt-3 font-display text-xl font-semibold">Sign in to view live operations</h1><p className="mt-2 text-sm text-muted-foreground">Use the demo role switcher in the header to access the emergency map.</p></Panel></div>}</div>;
}