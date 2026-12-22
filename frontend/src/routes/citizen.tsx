import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Check, ChevronDown, ChevronUp, Copy, Crosshair, MapPin, Search, Siren } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { RoleGate } from "@/components/RoleGate";
import { ClientMap } from "@/components/ClientMap";
import { EmergencyIcon } from "@/components/EmergencyIcon";
import { IncidentDetails, IncidentSummary, Panel, ScoreBreakdown, StatusBadge } from "@/components/Bits";
import { api, INCIDENT_TYPES, SEVERITIES, type Incident } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { LiveCamera } from "@/components/LiveCamera";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/citizen")({
  head: () => ({ meta: [
    { title: "Report an Emergency — ResQBD" },
    { name: "description", content: "Report an emergency in four clear steps and track the response live." },
    { property: "og:title", content: "Report an Emergency — ResQBD" },
    { property: "og:description", content: "Send an emergency report with location and live tracking." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: CitizenPortal,
});

function CitizenPortal() {
  const [selected, setSelected] = useState<Incident | null>(null);
  const { user } = useAuth();
  return <div className="bg-workspace"><div className="mx-auto max-w-7xl px-4 py-6 lg:px-6"><div className="mb-6"><p className="text-xs font-semibold text-primary">Citizen Portal</p><h1 className="mt-1 font-display text-2xl font-semibold">Emergency Response</h1><p className="mt-1 text-sm text-muted-foreground">Report a new incident or follow an active response.</p></div>{selected ? <div><Button variant="ghost" className="mb-3" onClick={() => setSelected(null)}><ArrowLeft />Back to incidents</Button><IncidentDetails incident={selected} /></div> : <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(360px,.8fr)]"><SosWizard />{user ? <MyIncidents onSelect={setSelected} /> : <TrackById />}</div>}</div></div>;
}

function SosWizard() {
  const { t, lang } = useI18n();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [type, setType] = useState("");
  const [severity, setSeverity] = useState("HIGH");
  const [description, setDescription] = useState("");
  const [contact, setContact] = useState(user?.phone ?? "");
  const [address, setAddress] = useState("");
  const [district, setDistrict] = useState("");
  const [upazila, setUpazila] = useState("");
  const upazilaTouched = useRef(false);
  const [pin, setPin] = useState({ lat: 24.8465, lng: 89.3773 });
  const [located, setLocated] = useState(false);
  const [locating, setLocating] = useState(false);
  const [showMap, setShowMap] = useState(true);
  const [more, setMore] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  const [video, setVideo] = useState<File | null>(null);
  const [merged, setMerged] = useState(false);
  const [last, setLast] = useState<Incident | null>(null);
  const addressTouched = useRef(false);
  const pickedByHand = useRef(false);

  const gps = () => {
    pickedByHand.current = false;
    if (!navigator.geolocation) { toast.error("GPS not available. Tap the map to set the location."); setShowMap(true); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => { setPin({ lat: +position.coords.latitude.toFixed(6), lng: +position.coords.longitude.toFixed(6) }); setLocated(true); setLocating(false); },
      () => { setLocating(false); setShowMap(true); toast.error("Could not get your location. Tap the map to set it."); },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };
  useEffect(() => { gps(); }, []);
  // Live location: the pin follows the phone until the user picks a spot on the map.
  useEffect(() => {
    if (!navigator.geolocation) return;
    const id = navigator.geolocation.watchPosition(
      (position) => {
        if (pickedByHand.current) return;
        const lat = +position.coords.latitude.toFixed(6);
        const lng = +position.coords.longitude.toFixed(6);
        // ignore GPS jitter smaller than about 20 metres
        setPin((old) => (Math.abs(old.lat - lat) < 0.0002 && Math.abs(old.lng - lng) < 0.0002 ? old : { lat, lng }));
        setLocated(true);
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 10000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, []);
    // coming from a safety guide page: start with that emergency type already selected
  useEffect(() => {
    const chosen = sessionStorage.getItem("resq_preselect_type");
    if (chosen) { setType(chosen); sessionStorage.removeItem("resq_preselect_type"); }
  }, []);

  // Fill in district and address automatically from the pin (best effort, never blocks the report).
  useEffect(() => {
    if (!located) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=14&addressdetails=1&accept-language=en&lat=${pin.lat}&lon=${pin.lng}`, { signal: controller.signal });
        if (!response.ok) return;
        const data = await response.json();
        const found = data.address?.state_district || data.address?.county || data.address?.city || data.address?.state;
        if (found) setDistrict(String(found).replace(/\s+(District|Division|Zila|Zilla)$/i, ""));
        const sub = data.address?.county || data.address?.municipality;
        if (!upazilaTouched.current) setUpazila(sub ? String(sub).replace(/\s+(Upazila|Upazilla|Thana)$/i, "") : "");
        if (data.display_name && !addressTouched.current) setAddress(String(data.display_name).split(",").slice(0, 3).join(",").trim());
      } catch { /* ignore */ }
    }, 700);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [pin.lat, pin.lng, located]);

  const mutation = useMutation({
    mutationFn: () => {
      const form = new FormData();
      form.append("type", type); form.append("severity", severity);
      form.append("description", description);
      if (contact) form.append("reporterPhone", contact);
      form.append("latitude", String(pin.lat)); form.append("longitude", String(pin.lng));
      if (address) form.append("address", address); if (district) form.append("district", district);
      if (upazila) form.append("upazila", upazila);
      if (photo) form.append("photo", photo);
      if (video) form.append("video", video);
      return api<{ incident: Incident; merged?: boolean; alreadyReported?: boolean }>("/incidents", { method: "POST", form });
    },
    onSuccess: (data) => { toast.success(data.alreadyReported ? "You already reported this emergency" : `Emergency reported · ${data.incident.trackingId}`); setMerged(!!data.merged); setLast(data.incident); setDescription(""); setPhoto(null); setVideo(null); queryClient.invalidateQueries({ queryKey: ["my-incidents"] }); },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Unable to report emergency"),
  });

  const phoneOk = !!user || /^(\+?88)?01[3-9]\d{8}$/.test(contact.replace(/[\s-]/g, ""));
  const canSend = !!type && located && phoneOk;
  const hint = !type ? "Choose what happened." : !located ? "Waiting for your location…" : !phoneOk ? "Enter a valid phone number so responders can call you." : "Use only for real emergencies. False reports lead to a block. For immediate danger also call 999.";
  const templates = [
    ["People are trapped", "মানুষ আটকে আছে"], ["Someone is injured", "কেউ আহত হয়েছে"], ["Fire is spreading", "আগুন ছড়াচ্ছে"],
    ["Water level is rising", "পানি বাড়ছে"], ["Ambulance needed", "অ্যাম্বুলেন্স দরকার"], ["Road is blocked", "রাস্তা বন্ধ"],
  ] as const;

  if (last) return <TrackingCard incident={last} merged={merged} onAgain={() => { setLast(null); setMerged(false); setType(""); setMore(false); }} />;

  return (
    <Panel className="overflow-hidden p-0">
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <div><h2 className="font-display text-lg font-semibold">Report Emergency</h2><p className="mt-1 text-xs text-muted-foreground">One screen, one tap.</p></div>
        <span className="grid h-10 w-10 place-items-center rounded-md bg-critical-soft text-critical"><Siren /></span>
      </div>

      <div className="space-y-6 p-5">
        <section>
          <h3 className="text-sm font-semibold">1. What happened?</h3>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {INCIDENT_TYPES.map((item) => <Button key={item} type="button" variant="outline" onClick={() => setType(item)} className={cn("h-24 flex-col whitespace-normal p-3", type === item && "border-primary bg-primary-soft text-primary ring-1 ring-primary")}><EmergencyIcon type={item} /><span className="text-[11px]">{t(item)}</span></Button>)}
          </div>
          <label className="mt-4 block text-xs font-semibold">{t("severity")}</label>
          <div className="mt-2 grid grid-cols-4 gap-2">
            {SEVERITIES.map((item) => <Button key={item} type="button" variant="outline" size="sm" onClick={() => setSeverity(item)} className={cn(severity === item && item === "CRITICAL" && "border-critical bg-critical-soft text-critical", severity === item && item === "HIGH" && "border-high bg-high-soft text-high", severity === item && item === "MEDIUM" && "border-medium bg-medium-soft text-medium-foreground", severity === item && item === "LOW" && "border-low bg-low-soft text-low")}>{t(item)}</Button>)}
          </div>
        </section>

        <section>
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold">2. Where are you?</h3>
            <Button type="button" size="sm" variant="outline" onClick={gps} disabled={locating}><Crosshair />{locating ? "Locating…" : "Use my location"}</Button>
          </div>
          <p className="mt-2 flex items-start gap-1 text-xs text-muted-foreground">
            {located ? <><Check className="mt-0.5 h-3 w-3 shrink-0 text-primary" /><span>Location detected{upazila ? ` · ${upazila}` : ""}{district ? ` · ${district}` : ""}{address ? ` · ${address}` : ""}</span></> : <><MapPin className="mt-0.5 h-3 w-3 shrink-0" /><span>Waiting for your location. Allow location access, or set it on the map.</span></>}
          </p>
          <Button type="button" variant="link" className="h-auto p-0 text-xs" onClick={() => setShowMap((value) => !value)}>{showMap ? "Hide map" : "Change location on map"}</Button>
          {showMap && (
            <div className="mt-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <Input placeholder={t("address")} value={address} onChange={(event) => { addressTouched.current = true; setAddress(event.target.value); }} />
                <Input placeholder={t("district")} value={district} onChange={(event) => setDistrict(event.target.value)} />
                <Input placeholder={t("upazila")} value={upazila} onChange={(event) => { upazilaTouched.current = true; setUpazila(event.target.value); }} />
              </div>
              <ClientMap pin={pin} onPick={(lat, lng) => { pickedByHand.current = true; setPin({ lat: +lat.toFixed(6), lng: +lng.toFixed(6) }); setLocated(true); }} zoom={14} className="mt-3 h-64" />
              <p className="mt-2 flex items-center gap-1 text-[10px] text-muted-foreground"><MapPin className="h-3 w-3" />{pin.lat.toFixed(5)}, {pin.lng.toFixed(5)}</p>
            </div>
          )}
        </section>

        <section>
          <h3 className="text-sm font-semibold">3. Your phone number{!user && " *"}</h3>
          <Input className="mt-2" value={contact} onChange={(event) => setContact(event.target.value)} placeholder="01XXXXXXXXX" inputMode="tel" />
          {!user && !phoneOk && <p className="mt-1 text-[11px] text-destructive">Responders need this number to call you.</p>}
        </section>

        <section>
          <h3 className="text-sm font-semibold">4. Add details, photo or video</h3>
          <Textarea className="mt-2 min-h-28" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={950} placeholder="Hazards, injuries, how to reach you…" />
          <p className="mt-1 text-right text-[10px] text-muted-foreground">{description.length}/950</p>
          <div className="mt-2 flex flex-wrap gap-2">{templates.map(([en, bn]) => { const text = lang === "bn" ? bn : en; return <Button key={en} type="button" size="sm" variant="outline" className="h-7 rounded-full px-3 text-[11px]" onClick={() => setDescription((d) => d.includes(text) ? d : `${d ? `${d.trimEnd()}. ` : ""}${text}`)}>{text}</Button>; })}</div>
          <LiveCamera photo={photo} video={video} onPhoto={setPhoto} onVideo={setVideo} />
        </section>
      </div>

      <div className="border-t border-border px-5 py-4">
        <Button type="button" size="lg" variant="destructive" className="h-14 w-full text-base font-bold" disabled={!canSend || mutation.isPending} onClick={() => mutation.mutate()}>
          <Siren />{mutation.isPending ? t("sending") : "SEND SOS"}
        </Button>
        <p className={cn("mt-2 text-center text-[10px]", canSend ? "text-muted-foreground" : "text-destructive")}>{hint}</p>
      </div>
    </Panel>
  );
}

function MyIncidents({ onSelect }: { onSelect: (incident: Incident) => void }) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ["my-incidents"], queryFn: () => api<{ items: Incident[] }>("/incidents/my?limit=30"), refetchInterval: 30000 });
  const cancel = useMutation({ mutationFn: (id: string) => api(`/incidents/${id}/cancel`, { method: "PATCH", body: { reason: "Cancelled by citizen" } }), onSuccess: () => { toast.success("Incident cancelled"); queryClient.invalidateQueries({ queryKey: ["my-incidents"] }); }, onError: (error) => toast.error(error instanceof Error ? error.message : "Unable to cancel") });
  return <Panel title={t("myIncidents")}><div className="space-y-3">{query.isLoading && [1, 2, 3].map((item) => <div key={item} className="h-20 animate-pulse rounded-lg bg-muted" />)}{query.error && <p className="rounded-md bg-critical-soft p-3 text-sm text-critical">{(query.error as Error).message}</p>}{query.data && !query.data.items.length && <p className="py-12 text-center text-sm text-muted-foreground">{t("none")}</p>}{query.data?.items.map((incident) => { const canCancel = ["REPORTED", "PRIORITIZED", "MATCHING", "ASSIGNED", "ESCALATED", "ACCEPTED", "EN_ROUTE"].includes(incident.status); return <div key={incident._id} className="rounded-lg border border-border p-3 transition hover:border-primary"><button type="button" className="w-full text-left" onClick={() => onSelect(incident)}><IncidentSummary incident={incident} /></button><div className="mt-3 flex items-center justify-between border-t border-border pt-3"><span className="text-[10px] text-muted-foreground">{new Date(incident.createdAt).toLocaleString()}</span><div className="flex gap-1"><Button size="sm" variant="ghost" onClick={() => onSelect(incident)}>Track</Button>{canCancel && <Button size="sm" variant="ghost" className="text-destructive" disabled={cancel.isPending} onClick={() => confirm(t("cancelConfirm")) && cancel.mutate(incident._id)}>{t("cancel")}</Button>}</div></div></div>; })}</div></Panel>;
}
function TrackingCard({ incident, merged, onAgain }: { incident: Incident; merged: boolean; onAgain: () => void }) {
  const reports = (incident as any).reportCount ?? 1;
  const copy = () => {
    void navigator.clipboard?.writeText(incident.trackingId).then(() => toast.success("Tracking ID copied"), () => toast.error("Copy failed"));
  };
  return (
    <Panel className="text-center">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-primary-soft text-primary"><Check /></span>
      <h2 className="mt-3 font-display text-lg font-semibold">{merged ? "Your report was added" : "Help is being arranged"}</h2>
      <p className="mt-1 text-xs text-muted-foreground">
        {merged ? `A similar emergency was already reported nearby. ${reports} people have reported it, which raises its priority.` : "An admin will check your report before volunteers are notified. Keep your phone nearby."}
      </p>
      <p className="mt-5 text-[10px] uppercase text-muted-foreground">Your tracking ID</p>
      <p className="mt-1 select-all font-mono text-3xl font-bold tracking-wider text-primary">{incident.trackingId}</p>
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        <Button type="button" variant="outline" size="sm" onClick={copy}><Copy />Copy ID</Button>
        <Button type="button" size="sm" onClick={onAgain}>Report another</Button>
      </div>
      <p className="mt-4 text-[11px] text-muted-foreground">Save this ID. You can check the status with it any time. In a life-threatening situation please also call 999.</p>
      <div className="mt-4 text-left"><ScoreBreakdown score={incident.priority?.score} breakdown={incident.priority?.breakdown} title={`Priority · ${incident.trackingId}`} /></div>
    </Panel>
  );
}

// Guests have no "My incidents" list, so they can look up a report with its tracking ID.
function TrackById() {
  const [id, setId] = useState("");
  const [busy, setBusy] = useState(false);
  const [found, setFound] = useState<any>(null);
  const find = async () => {
    if (!id.trim()) return;
    setBusy(true);
    try {
      const data = await api<{ incident: any }>(`/incidents/track/${encodeURIComponent(id.trim().toUpperCase())}`);
      setFound(data.incident);
    } catch (error) {
      setFound(null);
      toast.error(error instanceof Error ? error.message : "Report not found");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Panel title="Track a report">
      <p className="text-xs text-muted-foreground">Reporting without an account? Enter your tracking ID to see the status. Sign in to keep a history of your reports.</p>
      <div className="mt-3 flex gap-2">
        <Input value={id} onChange={(event) => setId(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") void find(); }} placeholder="RQ-261213-XXXXX" />
        <Button type="button" onClick={find} disabled={busy}><Search />{busy ? "…" : "Find"}</Button>
      </div>
      {found && (
        <div className="mt-4 space-y-2 rounded-md border border-border p-3 text-xs">
          <div className="flex items-center justify-between"><span className="font-mono font-semibold">{found.trackingId}</span><StatusBadge status={found.status} /></div>
          <p className="text-muted-foreground">{String(found.type).replace(/_/g, " ")} · {found.location?.district ?? found.location?.address ?? "Bangladesh"}{found.reportCount > 1 ? ` · ${found.reportCount} reports` : ""}</p>
          <ul className="space-y-1">{(found.statusHistory ?? []).map((h: any, index: number) => <li key={index} className="flex justify-between gap-2"><span>{h.note || h.status}</span><span className="shrink-0 text-muted-foreground">{new Date(h.at).toLocaleTimeString()}</span></li>)}</ul>
        </div>
      )}
    </Panel>
  );
}