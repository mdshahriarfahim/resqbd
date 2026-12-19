import { useEffect, useRef, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, ExternalLink, MapPin, Plus, RotateCcw, Save, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { ClientMap } from "@/components/ClientMap";
import { Panel } from "@/components/Bits";
import { api } from "@/lib/api";
import { GUIDE_KEYS, emptyT, type SafetyContent, type Station, type T } from "@/lib/safety";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const errorText = (error: unknown) => (error instanceof Error ? error.message : "Something went wrong");

async function uploadFile(file: File): Promise<string> {
  const form = new FormData();
  form.append("file", file);
  const result = await api<{ url?: string }>("/admin/site-content/media", { method: "POST", form });
  if (!result.url) throw new Error("The upload did not return a link");
  return result.url;
}

function UploadButton({ accept, label, onUploaded }: { accept: string; label: string; onUploaded: (url: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  return (
    <>
      <input ref={ref} type="file" accept={accept} className="hidden" onChange={async (event) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file) return;
        setBusy(true);
        try { onUploaded(await uploadFile(file)); toast.success("Uploaded"); } catch (error) { toast.error(errorText(error)); } finally { setBusy(false); }
      }} />
      <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => ref.current?.click()}><Upload />{busy ? "Uploading…" : label}</Button>
    </>
  );
}

function BiField({ label, value, onChange, rows }: { label?: string; value: T; onChange: (value: T) => void; rows?: number }) {
  const side = (code: "en" | "bn", name: string) => (
    <div>
      <span className="text-[10px] uppercase text-muted-foreground">{name}</span>
      {rows ? (
        <Textarea rows={rows} value={value[code]} onChange={(e) => onChange({ ...value, [code]: e.target.value })} />
      ) : (
        <Input value={value[code]} onChange={(e) => onChange({ ...value, [code]: e.target.value })} />
      )}
    </div>
  );
  return (
    <div>
      {label && <p className="mb-1 text-xs font-semibold">{label}</p>}
      <div className="grid gap-2 md:grid-cols-2">{side("en", "English")}{side("bn", "বাংলা")}</div>
    </div>
  );
}

function ListEditor<I extends object>({ items, onChange, render, make, addLabel }: {
  items: I[]; onChange: (items: I[]) => void; render: (item: I, set: (item: I) => void) => ReactNode; make: () => I; addLabel: string;
}) {
  const move = (index: number, delta: number) => {
    const next = [...items];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    const a = next[index];
    const b = next[target];
    if (a === undefined || b === undefined) return;
    next[index] = b;
    next[target] = a;
    onChange(next);
  };
  return (
    <div className="space-y-3">
      {items.map((item, index) => (
        <div key={index} className="rounded-md border border-border p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[10px] font-semibold text-muted-foreground">#{index + 1}</span>
            <div className="flex gap-1">
              <Button type="button" size="icon" variant="ghost" className="h-7 w-7" disabled={index === 0} onClick={() => move(index, -1)} aria-label="Move up"><ArrowUp /></Button>
              <Button type="button" size="icon" variant="ghost" className="h-7 w-7" disabled={index === items.length - 1} onClick={() => move(index, 1)} aria-label="Move down"><ArrowDown /></Button>
              <Button type="button" size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => onChange(items.filter((_, i) => i !== index))} aria-label="Delete"><Trash2 /></Button>
            </div>
          </div>
          {render(item, (updated) => onChange(items.map((old, i) => (i === index ? updated : old))))}
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" onClick={() => onChange([...items, make()])}><Plus />{addLabel}</Button>
    </div>
  );
}

function Block({ title, hint, children, open }: { title: string; hint?: string; children: ReactNode; open?: boolean }) {
  return (
    <details open={open} className="group rounded-lg border border-border bg-card shadow-card">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3">
        <span><span className="text-sm font-semibold">{title}</span>{hint && <span className="ml-2 text-xs text-muted-foreground">{hint}</span>}</span>
        <span className="text-xs text-primary group-open:hidden">Edit</span><span className="hidden text-xs text-primary group-open:inline">Close</span>
      </summary>
      <div className="space-y-4 border-t border-border p-4">{children}</div>
    </details>
  );
}

const SECTION_LABELS: [keyof SafetyContent["show"], string][] = [
  ["video", "Video"], ["dos", "Do & Don't"], ["steps", "Step by step"], ["equipment", "Equipment guide"],
  ["checklists", "Checklists"], ["numbers", "Emergency numbers"], ["stations", "Nearby stations map"], ["faqs", "FAQ"],
];

export function SafetyGuideEditor() {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const [key, setKey] = useState<string>("fire");
  const [draft, setDraft] = useState<SafetyContent | null>(null);
  const [published, setPublished] = useState(true);

  const query = useQuery({
    queryKey: ["admin-safety", key],
    queryFn: () => api<{ guide: { published: boolean; content: SafetyContent }; isDefault: boolean }>(`/admin/safety/${key}`),
  });
  useEffect(() => {
    if (query.data) {
      setDraft(JSON.parse(JSON.stringify(query.data.guide.content)));
      setPublished(query.data.guide.published);
    }
  }, [query.data]);

  const save = useMutation({
    mutationFn: () => api(`/admin/safety/${key}`, { method: "PUT", body: { published, content: draft } }),
    onSuccess: () => { toast.success("Guide saved"); queryClient.invalidateQueries({ queryKey: ["admin-safety", key] }); queryClient.invalidateQueries({ queryKey: ["safety", key] }); },
    onError: (error) => toast.error(errorText(error)),
  });
  const reset = useMutation({
    mutationFn: () => api(`/admin/safety/${key}`, { method: "DELETE" }),
    onSuccess: () => { toast.success("Default guide restored"); queryClient.invalidateQueries({ queryKey: ["admin-safety", key] }); queryClient.invalidateQueries({ queryKey: ["safety", key] }); },
    onError: (error) => toast.error(errorText(error)),
  });

  const update = (patch: Partial<SafetyContent>) => setDraft((cur) => (cur ? { ...cur, ...patch } : cur));
  const pick = (next: string) => { setKey(next); setDraft(null); };

  return (
    <div className="space-y-4">
      <Panel title="Safety guides" right={<a className="inline-flex items-center gap-1 text-xs font-semibold text-primary" href={`/safety/${key}`} target="_blank" rel="noreferrer">Open page <ExternalLink className="h-3 w-3" /></a>}>
        <p className="text-xs text-muted-foreground">Each emergency category has its own public page (the buttons on the home page open them). Edit the text in English and Bangla, add a video, numbers and checklists, then press Save.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {GUIDE_KEYS.map((k) => (
            <Button key={k} type="button" size="sm" variant="outline" onClick={() => pick(k)} className={cn(key === k && "border-primary bg-primary-soft text-primary")}>{t(k.toUpperCase())}</Button>
          ))}
        </div>
      </Panel>

      {query.isLoading || !draft ? (
        <div className="h-40 animate-pulse rounded-lg bg-muted" />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card p-3 shadow-card">
            <label className="flex items-center gap-2 text-sm font-semibold"><Switch checked={published} onCheckedChange={setPublished} />Published</label>
            <span className="text-xs text-muted-foreground">{query.data?.isDefault ? "Showing the built-in default. Save to customise it." : "Customised"}</span>
            <div className="flex gap-2">
              <Button type="button" variant="outline" size="sm" disabled={reset.isPending} onClick={() => confirm("Replace this guide with the built-in default? Your changes will be lost.") && reset.mutate()}><RotateCcw />Restore default</Button>
              <Button type="button" size="sm" disabled={save.isPending} onClick={() => save.mutate()}><Save />{save.isPending ? "Saving…" : "Save guide"}</Button>
            </div>
          </div>

          <Block title="Page heading" hint="title, tagline, intro, background image" open>
            <BiField label="Title" value={draft.title} onChange={(v) => update({ title: v })} />
            <BiField label="Tagline (one short line)" value={draft.tagline} onChange={(v) => update({ tagline: v })} />
            <BiField label="Introduction" value={draft.intro} rows={4} onChange={(v) => update({ intro: v })} />
            <div>
              <p className="mb-1 text-xs font-semibold">Hero background image (optional)</p>
              <div className="flex flex-wrap items-center gap-2">
                <Input className="max-w-md" placeholder="https://… or upload" value={draft.heroImageUrl} onChange={(e) => update({ heroImageUrl: e.target.value })} />
                <UploadButton accept="image/*" label="Upload image" onUploaded={(url) => update({ heroImageUrl: url })} />
              </div>
            </div>
          </Block>

          <Block title="Video" hint="YouTube link or an uploaded file">
            <div className="flex flex-wrap items-center gap-2">
              <select className="h-9 rounded-md border border-input bg-background px-3 text-sm" value={draft.video.mode} onChange={(e) => update({ video: { ...draft.video, mode: e.target.value as SafetyContent["video"]["mode"] } })}>
                <option value="none">No video</option>
                <option value="youtube">YouTube link</option>
                <option value="upload">Upload a video file</option>
              </select>
              {draft.video.mode !== "none" && <Input className="max-w-md" placeholder={draft.video.mode === "youtube" ? "https://www.youtube.com/watch?v=…" : "Video file link"} value={draft.video.url} onChange={(e) => update({ video: { ...draft.video, url: e.target.value } })} />}
              {draft.video.mode === "upload" && <UploadButton accept="video/*" label="Upload video" onUploaded={(url) => update({ video: { ...draft.video, url } })} />}
            </div>
            <BiField label="Video heading" value={draft.video.title} onChange={(v) => update({ video: { ...draft.video, title: v } })} />
          </Block>

          <Block title="Which sections to show" hint="empty sections are hidden automatically">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {SECTION_LABELS.map(([name, label]) => (
                <label key={name} className="flex items-center gap-2 text-sm"><Switch checked={draft.show[name]} onCheckedChange={(on) => update({ show: { ...draft.show, [name]: on } })} />{label}</label>
              ))}
            </div>
          </Block>

          <Block title="Do list" hint={`${draft.dos.length} items`}>
            <ListEditor items={draft.dos} onChange={(dos) => update({ dos })} make={emptyT} addLabel="Add a “Do”" render={(item, set) => <BiField value={item} onChange={set} />} />
          </Block>
          <Block title="Don't list" hint={`${draft.donts.length} items`}>
            <ListEditor items={draft.donts} onChange={(donts) => update({ donts })} make={emptyT} addLabel="Add a “Don't”" render={(item, set) => <BiField value={item} onChange={set} />} />
          </Block>

          <Block title="Step by step groups" hint="e.g. RACE, Stop-Drop-Roll">
            <ListEditor
              items={draft.stepGroups}
              onChange={(stepGroups) => update({ stepGroups })}
              make={() => ({ title: emptyT(), intro: emptyT(), steps: [] })}
              addLabel="Add a group"
              render={(group, setGroup) => (
                <div className="space-y-3">
                  <BiField label="Group title" value={group.title} onChange={(title) => setGroup({ ...group, title })} />
                  <BiField label="Short intro" value={group.intro} onChange={(intro) => setGroup({ ...group, intro })} />
                  <p className="text-xs font-semibold">Steps</p>
                  <ListEditor
                    items={group.steps}
                    onChange={(steps) => setGroup({ ...group, steps })}
                    make={() => ({ title: emptyT(), body: emptyT() })}
                    addLabel="Add a step"
                    render={(step, setStep) => (
                      <div className="space-y-2">
                        <BiField label="Step title" value={step.title} onChange={(title) => setStep({ ...step, title })} />
                        <BiField label="Step text" value={step.body} onChange={(body) => setStep({ ...step, body })} />
                      </div>
                    )}
                  />
                </div>
              )}
            />
          </Block>

          <Block title="Equipment guide" hint="e.g. fire extinguishers">
            <BiField label="Heading" value={draft.equipment.title} onChange={(title) => update({ equipment: { ...draft.equipment, title } })} />
            <BiField label="Introduction (e.g. the PASS method)" value={draft.equipment.intro} rows={3} onChange={(intro) => update({ equipment: { ...draft.equipment, intro } })} />
            <ListEditor
              items={draft.equipment.items}
              onChange={(items) => update({ equipment: { ...draft.equipment, items } })}
              make={() => ({ name: emptyT(), useFor: emptyT(), avoid: emptyT() })}
              addLabel="Add equipment"
              render={(item, set) => (
                <div className="space-y-2">
                  <BiField label="Name" value={item.name} onChange={(name) => set({ ...item, name })} />
                  <BiField label="Use on" value={item.useFor} onChange={(useFor) => set({ ...item, useFor })} />
                  <BiField label="Avoid / warning" value={item.avoid} onChange={(avoid) => set({ ...item, avoid })} />
                </div>
              )}
            />
          </Block>

          <Block title="Checklists" hint={`${draft.checklists.length} lists`}>
            <ListEditor
              items={draft.checklists}
              onChange={(checklists) => update({ checklists })}
              make={() => ({ title: emptyT(), items: [] })}
              addLabel="Add a checklist"
              render={(group, setGroup) => (
                <div className="space-y-3">
                  <BiField label="Checklist title" value={group.title} onChange={(title) => setGroup({ ...group, title })} />
                  <ListEditor items={group.items} onChange={(items) => setGroup({ ...group, items })} make={emptyT} addLabel="Add an item" render={(item, set) => <BiField value={item} onChange={set} />} />
                </div>
              )}
            />
          </Block>

          <Block title="Emergency numbers" hint="shown with a Call button">
            <ListEditor
              items={draft.numbers}
              onChange={(numbers) => update({ numbers })}
              make={() => ({ name: emptyT(), number: "", note: emptyT() })}
              addLabel="Add a number"
              render={(n, set) => (
                <div className="space-y-2">
                  <BiField label="Name" value={n.name} onChange={(name) => set({ ...n, name })} />
                  <div><p className="mb-1 text-xs font-semibold">Phone number</p><Input className="max-w-xs" inputMode="tel" value={n.number} onChange={(e) => set({ ...n, number: e.target.value })} /></div>
                  <BiField label="Note (optional)" value={n.note} onChange={(note) => set({ ...n, note })} />
                </div>
              )}
            />
          </Block>

          <Block title="FAQ" hint={`${draft.faqs.length} questions`}>
            <ListEditor
              items={draft.faqs}
              onChange={(faqs) => update({ faqs })}
              make={() => ({ q: emptyT(), a: emptyT() })}
              addLabel="Add a question"
              render={(f, set) => (
                <div className="space-y-2">
                  <BiField label="Question" value={f.q} onChange={(q) => set({ ...f, q })} />
                  <BiField label="Answer" value={f.a} rows={3} onChange={(a) => set({ ...f, a })} />
                </div>
              )}
            />
          </Block>

          <Block title="Nearby stations" hint="shown on the map of this guide">
            <StationsManager category={key} />
          </Block>

          <div className="flex justify-end"><Button type="button" disabled={save.isPending} onClick={() => save.mutate()}><Save />{save.isPending ? "Saving…" : "Save guide"}</Button></div>
        </>
      )}
    </div>
  );
}

type StationForm = { name: string; nameBn: string; phone: string; address: string; district: string; lat: string; lng: string };
const emptyStation: StationForm = { name: "", nameBn: "", phone: "", address: "", district: "", lat: "", lng: "" };

function StationsManager({ category }: { category: string }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<StationForm>(emptyStation);
  const list = useQuery({ queryKey: ["admin-stations", category], queryFn: () => api<{ items: Station[] }>(`/admin/stations?category=${category}`) });
  const refresh = () => { queryClient.invalidateQueries({ queryKey: ["admin-stations", category] }); queryClient.invalidateQueries({ queryKey: ["safety-stations", category] }); };

  const add = useMutation({
    mutationFn: () => api("/admin/stations", { method: "POST", body: { ...form, category, lat: Number(form.lat), lng: Number(form.lng) } }),
    onSuccess: () => { toast.success("Station added"); setForm(emptyStation); refresh(); },
    onError: (error) => toast.error(errorText(error)),
  });
  const toggle = useMutation({
    mutationFn: (s: Station) => api(`/admin/stations/${s._id}`, { method: "PUT", body: { ...s, active: !s.active } }),
    onSuccess: refresh,
    onError: (error) => toast.error(errorText(error)),
  });
  const remove = useMutation({
    mutationFn: (id: string) => api(`/admin/stations/${id}`, { method: "DELETE" }),
    onSuccess: () => { toast.success("Station deleted"); refresh(); },
    onError: (error) => toast.error(errorText(error)),
  });

  const set = (patch: Partial<StationForm>) => setForm((cur) => ({ ...cur, ...patch }));
  const lat = Number(form.lat);
  const lng = Number(form.lng);
  const hasPin = form.lat !== "" && form.lng !== "" && Number.isFinite(lat) && Number.isFinite(lng);

  return (
    <div className="space-y-4">
      <div className="rounded-md border border-border p-3">
        <p className="text-xs font-semibold">Add a station</p>
        <div className="mt-2 grid gap-2 md:grid-cols-2">
          <Input placeholder="Name (English) *" value={form.name} onChange={(e) => set({ name: e.target.value })} />
          <Input placeholder="নাম (বাংলা)" value={form.nameBn} onChange={(e) => set({ nameBn: e.target.value })} />
          <Input placeholder="Phone" inputMode="tel" value={form.phone} onChange={(e) => set({ phone: e.target.value })} />
          <Input placeholder="District" value={form.district} onChange={(e) => set({ district: e.target.value })} />
          <Input className="md:col-span-2" placeholder="Address" value={form.address} onChange={(e) => set({ address: e.target.value })} />
        </div>
        <p className="mt-3 flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="h-3 w-3" />Click on the map to set the location{hasPin ? `: ${lat.toFixed(5)}, ${lng.toFixed(5)}` : ""}</p>
        <ClientMap className="mt-2 h-64" zoom={7} center={[23.8, 90.4]} pin={hasPin ? { lat, lng } : null} onPick={(la, ln) => set({ lat: la.toFixed(6), lng: ln.toFixed(6) })} />
        <Button type="button" size="sm" className="mt-3" disabled={add.isPending || !form.name.trim() || !hasPin} onClick={() => add.mutate()}><Plus />{add.isPending ? "Adding…" : "Add station"}</Button>
      </div>

      {list.isLoading && <div className="h-16 animate-pulse rounded-md bg-muted" />}
      {list.data && !list.data.items.length && <p className="text-xs text-muted-foreground">No stations yet. Add the first one above and it will appear on the public page.</p>}
      <ul className="space-y-2">
        {list.data?.items.map((s) => (
          <li key={s._id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold">{s.name}{s.nameBn ? ` · ${s.nameBn}` : ""}</p>
              <p className="text-xs text-muted-foreground">{[s.phone, s.address, s.district].filter(Boolean).join(" · ") || `${s.lat.toFixed(4)}, ${s.lng.toFixed(4)}`}</p>
            </div>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 text-xs"><Switch checked={s.active} onCheckedChange={() => toggle.mutate(s)} />Visible</label>
              <Button type="button" size="icon" variant="ghost" className="h-8 w-8 text-destructive" onClick={() => confirm("Delete this station?") && remove.mutate(s._id)} aria-label="Delete station"><Trash2 /></Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}