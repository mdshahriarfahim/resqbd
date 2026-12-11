import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Camera, Check, Crosshair, FileImage, MapPin, Siren, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { RoleGate } from "@/components/RoleGate";
import { ClientMap } from "@/components/ClientMap";
import { EmergencyIcon } from "@/components/EmergencyIcon";
import { IncidentDetails, IncidentSummary, Panel, ScoreBreakdown } from "@/components/Bits";
import { api, INCIDENT_TYPES, SEVERITIES, type Incident } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/citizen")({
  head: () => ({ meta: [
    { title: "Report an Emergency — ResQBD" },
    { name: "description", content: "Report an emergency in four clear steps and track the response live." },
    { property: "og:title", content: "Report an Emergency — ResQBD" },
    { property: "og:description", content: "Send an emergency report with location and live tracking." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <RoleGate role="CITIZEN"><CitizenPortal /></RoleGate>,
});

const steps = ["Incident", "Location", "Details", "Review"];

function CitizenPortal() {
  const [selected, setSelected] = useState<Incident | null>(null);
  return <div className="bg-workspace"><div className="mx-auto max-w-7xl px-4 py-6 lg:px-6"><div className="mb-6"><p className="text-xs font-semibold text-primary">Citizen Portal</p><h1 className="mt-1 font-display text-2xl font-semibold">Emergency Response</h1><p className="mt-1 text-sm text-muted-foreground">Report a new incident or follow an active response.</p></div>{selected ? <div><Button variant="ghost" className="mb-3" onClick={() => setSelected(null)}><ArrowLeft />Back to incidents</Button><IncidentDetails incident={selected} /></div> : <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(360px,.8fr)]"><SosWizard /><MyIncidents onSelect={setSelected} /></div>}</div></div>;
}

function SosWizard() {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const [step, setStep] = useState(0);
  const [type, setType] = useState("ROAD_ACCIDENT");
  const [severity, setSeverity] = useState("HIGH");
  const [description, setDescription] = useState("");
  const [contact, setContact] = useState("");
  const [address, setAddress] = useState("");
  const [district, setDistrict] = useState("Dhaka");
  const [pin, setPin] = useState({ lat: 23.7461, lng: 90.3742 });
  const [photo, setPhoto] = useState<File | null>(null);
  const [last, setLast] = useState<Incident | null>(null);
  const gps = () => {
    if (!navigator.geolocation) { toast.error("GPS not available"); return; }
    navigator.geolocation.getCurrentPosition((position) => setPin({ lat: +position.coords.latitude.toFixed(6), lng: +position.coords.longitude.toFixed(6) }), (error) => toast.error(error.message), { enableHighAccuracy: true, timeout: 10000 });
  };
  useEffect(() => { gps(); }, []);
  const mutation = useMutation({
    mutationFn: () => {
      const form = new FormData();
      form.append("type", type); form.append("severity", severity);
      form.append("description", contact ? `${description}\nContact: ${contact}` : description);
      form.append("latitude", String(pin.lat)); form.append("longitude", String(pin.lng));
      if (address) form.append("address", address); if (district) form.append("district", district);
      if (photo) form.append("photo", photo);
      return api<{ incident: Incident }>("/incidents", { method: "POST", form });
    },
    onSuccess: (data) => { toast.success(`Emergency reported · ${data.incident.trackingId}`); setLast(data.incident); setDescription(""); setPhoto(null); queryClient.invalidateQueries({ queryKey: ["my-incidents"] }); },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Unable to report emergency"),
  });
  const canContinue = step === 0 || step === 1 || (step === 2 && description.trim().length >= 10);
  return <Panel className="overflow-hidden p-0"><div className="border-b border-border px-5 py-4"><div className="flex items-center justify-between"><div><h2 className="font-display text-lg font-semibold">Report Emergency</h2><p className="mt-1 text-xs text-muted-foreground">Your quick report helps responders act immediately.</p></div><span className="grid h-10 w-10 place-items-center rounded-md bg-critical-soft text-critical"><Siren /></span></div><ol className="mt-5 grid grid-cols-4 gap-1">{steps.map((label, index) => <li key={label} className="min-w-0"><div className="flex items-center"><span className={cn("grid h-6 w-6 shrink-0 place-items-center rounded-full text-[10px] font-bold", index <= step ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>{index < step ? <Check className="h-3 w-3" /> : index + 1}</span>{index < 3 && <span className={cn("h-px flex-1", index < step ? "bg-primary" : "bg-border")} />}</div><p className={cn("mt-1 truncate text-[10px]", index === step ? "font-semibold text-primary" : "text-muted-foreground")}>{label}</p></li>)}</ol></div>
    <div className="min-h-[31rem] p-5">
      {step === 0 && <div><h3 className="text-sm font-semibold">What type of emergency is this?</h3><p className="mt-1 text-xs text-muted-foreground">Choose the closest category and severity.</p><div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">{INCIDENT_TYPES.map((item) => <Button key={item} type="button" variant="outline" onClick={() => setType(item)} className={cn("h-24 flex-col whitespace-normal p-3", type === item && "border-primary bg-primary-soft text-primary ring-1 ring-primary")}><EmergencyIcon type={item} /><span className="text-[11px]">{t(item)}</span></Button>)}</div><div className="mt-6"><label className="text-xs font-semibold">{t("severity")}</label><div className="mt-2 grid grid-cols-4 gap-2">{SEVERITIES.map((item) => <Button key={item} type="button" variant="outline" size="sm" onClick={() => setSeverity(item)} className={cn(severity === item && item === "CRITICAL" && "border-critical bg-critical-soft text-critical", severity === item && item === "HIGH" && "border-high bg-high-soft text-high", severity === item && item === "MEDIUM" && "border-medium bg-medium-soft text-medium-foreground", severity === item && item === "LOW" && "border-low bg-low-soft text-low")}>{t(item)}</Button>)}</div></div></div>}
      {step === 1 && <div><div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3"><div><h3 className="text-sm font-semibold">Where is the emergency?</h3><p className="mt-1 text-xs text-muted-foreground">Move the map pin or use your current location.</p></div><Button type="button" size="sm" variant="outline" onClick={gps}><Crosshair />Use Current Location</Button></div><div className="mt-4 grid gap-3 sm:grid-cols-2"><Input placeholder={t("address")} value={address} onChange={(event) => setAddress(event.target.value)} /><Input placeholder={t("district")} value={district} onChange={(event) => setDistrict(event.target.value)} /></div><ClientMap pin={pin} onPick={(lat, lng) => setPin({ lat: +lat.toFixed(6), lng: +lng.toFixed(6) })} zoom={14} className="mt-4 h-80" /><p className="mt-2 flex items-center gap-1 text-[10px] text-muted-foreground"><MapPin className="h-3 w-3" />{pin.lat.toFixed(5)}, {pin.lng.toFixed(5)}</p></div>}
      {step === 2 && <div><h3 className="text-sm font-semibold">Add details</h3><p className="mt-1 text-xs text-muted-foreground">Describe what responders should know before arrival.</p><label className="mt-5 block text-xs font-semibold">{t("description")}</label><Textarea className="mt-2 min-h-32" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={950} placeholder="Describe hazards, injuries, and access information…" /><p className="mt-1 text-right text-[10px] text-muted-foreground">{description.length}/950</p><label className="mt-4 block text-xs font-semibold">{t("contact")}</label><Input className="mt-2" value={contact} onChange={(event) => setContact(event.target.value)} placeholder="01XXXXXXXXX" /><label className="mt-4 flex min-h-32 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-input bg-muted/40 p-5 text-center"><Camera className="h-7 w-7 text-primary" /><span className="mt-2 text-sm font-semibold">Add photo or evidence</span><span className="mt-1 text-xs text-muted-foreground">Tap to select an image</span><input type="file" accept="image/*" className="sr-only" onChange={(event) => setPhoto(event.target.files?.[0] ?? null)} /></label>{photo && <div className="mt-2 flex items-center gap-2 rounded-md bg-primary-soft p-2 text-xs text-primary"><FileImage className="h-4 w-4" /><span className="min-w-0 flex-1 truncate">{photo.name}</span><Button type="button" size="icon" variant="ghost" onClick={() => setPhoto(null)}><X /></Button></div>}</div>}
      {step === 3 && <div><h3 className="text-sm font-semibold">Review your report</h3><p className="mt-1 text-xs text-muted-foreground">Confirm the details below before alerting responders.</p><div className="mt-5 grid gap-3 sm:grid-cols-2"><div className="rounded-lg border border-border p-4"><p className="text-[10px] uppercase text-muted-foreground">Emergency</p><div className="mt-2 flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-md bg-critical-soft text-critical"><EmergencyIcon type={type} /></span><div><p className="text-sm font-semibold">{t(type)}</p><p className="text-xs text-muted-foreground">{t(severity)} severity</p></div></div></div><div className="rounded-lg border border-border p-4"><p className="text-[10px] uppercase text-muted-foreground">Location</p><p className="mt-2 text-sm font-semibold">{address || "Pinned location"}</p><p className="text-xs text-muted-foreground">{district} · {pin.lat.toFixed(4)}, {pin.lng.toFixed(4)}</p></div></div><div className="mt-3 rounded-lg border border-border p-4"><p className="text-[10px] uppercase text-muted-foreground">Details</p><p className="mt-2 text-sm leading-6">{description}</p>{photo && <p className="mt-2 flex items-center gap-2 text-xs text-primary"><FileImage className="h-4 w-4" />{photo.name}</p>}</div>{last && <div className="mt-4"><ScoreBreakdown score={last.priority?.score} breakdown={last.priority?.breakdown} title={`${t("priority")} · ${last.trackingId}`} /></div>}</div>}
    </div>
    <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-t border-border px-5 py-4"><Button type="button" variant="outline" disabled={step === 0 || mutation.isPending} onClick={() => setStep((value) => Math.max(0, value - 1))}><ArrowLeft />Back</Button><span className="text-center text-[10px] text-muted-foreground">Step {step + 1} of 4</span>{step < 3 ? <Button type="button" disabled={!canContinue} onClick={() => { if (step === 2 && description.trim().length < 10) { toast.error("Description must be at least 10 characters"); return; } setStep((value) => Math.min(3, value + 1)); }}>Continue<ArrowRight /></Button> : <Button type="button" disabled={mutation.isPending} onClick={() => mutation.mutate()}><Siren />{mutation.isPending ? t("sending") : "Submit Emergency"}</Button>}</div>
  </Panel>;
}

function MyIncidents({ onSelect }: { onSelect: (incident: Incident) => void }) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ["my-incidents"], queryFn: () => api<{ items: Incident[] }>("/incidents/my?limit=30"), refetchInterval: 30000 });
  const cancel = useMutation({ mutationFn: (id: string) => api(`/incidents/${id}/cancel`, { method: "PATCH", body: { reason: "Cancelled by citizen" } }), onSuccess: () => { toast.success("Incident cancelled"); queryClient.invalidateQueries({ queryKey: ["my-incidents"] }); }, onError: (error) => toast.error(error instanceof Error ? error.message : "Unable to cancel") });
  return <Panel title={t("myIncidents")}><div className="space-y-3">{query.isLoading && [1, 2, 3].map((item) => <div key={item} className="h-20 animate-pulse rounded-lg bg-muted" />)}{query.error && <p className="rounded-md bg-critical-soft p-3 text-sm text-critical">{(query.error as Error).message}</p>}{query.data && !query.data.items.length && <p className="py-12 text-center text-sm text-muted-foreground">{t("none")}</p>}{query.data?.items.map((incident) => { const canCancel = ["REPORTED", "PRIORITIZED", "MATCHING", "ASSIGNED", "ESCALATED", "ACCEPTED", "EN_ROUTE"].includes(incident.status); return <div key={incident._id} className="rounded-lg border border-border p-3 transition hover:border-primary"><button type="button" className="w-full text-left" onClick={() => onSelect(incident)}><IncidentSummary incident={incident} /></button><div className="mt-3 flex items-center justify-between border-t border-border pt-3"><span className="text-[10px] text-muted-foreground">{new Date(incident.createdAt).toLocaleString()}</span><div className="flex gap-1"><Button size="sm" variant="ghost" onClick={() => onSelect(incident)}>Track</Button>{canCancel && <Button size="sm" variant="ghost" className="text-destructive" disabled={cancel.isPending} onClick={() => confirm(t("cancelConfirm")) && cancel.mutate(incident._id)}>{t("cancel")}</Button>}</div></div></div>; })}</div></Panel>;
}