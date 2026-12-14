import { Check, CheckCircle2, Clock3, MapPin, Radio } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import type { Breakdown, Incident } from "@/lib/api";
import { cn } from "@/lib/utils";
import { EmergencyIcon } from "@/components/EmergencyIcon";

const STEPS = ["REPORTED", "PRIORITIZED", "MATCHING", "ASSIGNED", "EN_ROUTE", "ON_SCENE", "RESOLVED"];
const ALIAS: Record<string, string> = { ACCEPTED: "ASSIGNED", CLOSED: "RESOLVED", ESCALATED: "MATCHING" };

export function StatusStepper({ status }: { status: string }) {
  const { t } = useI18n();
  const idx = STEPS.indexOf(ALIAS[status] ?? status);
  const cancelled = status === "CANCELLED";
  return (
    <ol className="flex w-full min-w-[620px] items-start gap-1">
      {STEPS.map((s, i) => {
        const done = !cancelled && i < idx;
        const cur = !cancelled && i === idx;
        return (
          <li key={s} className="flex flex-1 flex-col items-center gap-1 text-center">
            <div className="flex w-full items-center">
              <div className={cn("h-0.5 flex-1", i === 0 ? "opacity-0" : done || cur ? "bg-primary" : "bg-border")} />
              <div
                className={cn(
                  "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 text-[10px] font-bold",
                  done && "border-primary bg-primary text-primary-foreground",
                   cur && "border-primary bg-background text-primary ring-4 ring-primary/15",
                  !done && !cur && "border-border text-muted-foreground",
                )}
              >
                {done ? <Check className="h-3 w-3" /> : i + 1}
              </div>
              <div className={cn("h-0.5 flex-1", i === STEPS.length - 1 ? "opacity-0" : done ? "bg-primary" : "bg-border")} />
            </div>
            <span className={cn("text-[10px] leading-tight", cur ? "font-semibold text-foreground" : "text-muted-foreground")}>
              {t(s)}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function LevelBadge({ level }: { level?: string | undefined }) {
  const { t } = useI18n();
  if (!level) return null;
  const cls: Record<string, string> = {
    CRITICAL: "bg-critical text-critical-foreground",
    HIGH: "bg-high text-high-foreground",
    MEDIUM: "bg-medium text-medium-foreground",
    LOW: "bg-low text-low-foreground",
  };
  return <span className={cn("rounded px-1.5 py-0.5 text-[10px] font-bold tracking-wider", cls[level])}>{t(level)}</span>;
}

export function StatusBadge({ status }: { status: string }) {
  const { t } = useI18n();
  const tone =
    status === "CANCELLED" || status === "ESCALATED" || status === "DECLINED" || status === "EXPIRED"
      ? "border-destructive/50 text-destructive"
      : status === "RESOLVED" || status === "CLOSED" || status === "COMPLETED"
        ? "border-success/50 text-success"
        : "border-primary/50 text-primary";
  return <span className={cn("rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase", tone)}>{t(status)}</span>;
}

export function ScoreBreakdown({ score, breakdown, title }: { score?: number | undefined; breakdown?: Breakdown | undefined; title?: string | undefined }) {
  if (!breakdown) return null;
  const entries = Object.entries(breakdown).filter(([, v]) => v && typeof v === "object" && "points" in v);
  return (
    <div className="space-y-2 rounded-md border border-border bg-muted/40 p-4">
      <div className="flex items-baseline justify-between">
        <span className="text-xs uppercase tracking-wider text-muted-foreground">{title ?? "Priority score"}</span>
        {score != null && <span className="font-mono text-lg font-bold">{score}/100</span>}
      </div>
      {entries.map(([k, v]) => (
        <div key={k} title={v.reason}>
          <div className="flex justify-between text-xs">
            <span className="text-muted-foreground">{k.replace(/([A-Z])/g, " $1").toLowerCase()}</span>
            <span className="font-mono">
              {v.points}/{v.maxPoints}
            </span>
          </div>
          <div className="mt-0.5 h-1.5 overflow-hidden rounded bg-border">
            <div className="h-full bg-primary" style={{ width: `${(v.points / v.maxPoints) * 100}%` }} />
          </div>
          {v.reason && <p className="mt-0.5 text-[10px] text-muted-foreground">{v.reason}</p>}
        </div>
      ))}
    </div>
  );
}

export function Panel({ title, children, className, right }: { title?: string; children: React.ReactNode; className?: string; right?: React.ReactNode }) {
  return (
    <section className={cn("rounded-lg border border-border bg-card p-4 shadow-card", className)}>
      {title && (
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-foreground">{title}</h2>
          {right}
        </div>
      )}
      {children}
    </section>
  );
}

export function MetricCard({
  label,
  value,
  icon: Icon,
  tone = "primary",
}: {
  label: string;
  value: React.ReactNode;
  icon: typeof Radio;
  tone?: "primary" | "critical" | "high" | "low";
}) {
  const tones = {
    primary: "bg-primary-soft text-primary",
    critical: "bg-critical-soft text-critical",
    high: "bg-high-soft text-high",
    low: "bg-low-soft text-low",
  };
  return (
    <div className="grid min-h-24 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg border border-border bg-card p-4 shadow-card">
      <div className="min-w-0">
        <p className="text-2xl font-bold text-foreground">{value ?? "—"}</p>
        <p className="truncate text-xs text-muted-foreground">{label}</p>
      </div>
      <span className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-md", tones[tone])}>
        <Icon className="h-5 w-5" />
      </span>
    </div>
  );
}

export function IncidentSummary({ incident }: { incident: Incident }) {
  const { t } = useI18n();
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-critical-soft text-critical">
        <EmergencyIcon type={incident.type} />
      </span>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate text-sm font-semibold">{t(incident.type)}</p>
          <LevelBadge level={incident.priority?.level ?? incident.severity} />
        </div>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">
          {incident.trackingId} · {incident.location.address ?? incident.location.district ?? "Bangladesh"}
        </p>
      </div>
      <StatusBadge status={incident.status} />
    </div>
  );
}

export function IncidentTimeline({ incident }: { incident: Incident }) {
  const { t, lang } = useI18n();
  const current = ALIAS[incident.status] ?? incident.status;
  const idx = Math.max(0, STEPS.indexOf(current));
  const created = new Date(incident.createdAt);
  return (
    <ol className="space-y-0" aria-label="Incident progress">
      {STEPS.slice(0, idx + 1).map((step, index) => {
        const time = new Date(created.getTime() + index * 4 * 60 * 1000);
        const complete = index < idx || incident.status === "RESOLVED" || incident.status === "CLOSED";
        return (
          <li key={step} className="grid grid-cols-[24px_minmax(0,1fr)_auto] gap-3">
            <div className="flex flex-col items-center">
              <span className={cn("grid h-6 w-6 place-items-center rounded-full", complete ? "bg-success-soft text-success" : "bg-primary-soft text-primary")}>
                {complete ? <CheckCircle2 className="h-4 w-4" /> : <Clock3 className="h-4 w-4" />}
              </span>
              {index < idx && <span className="h-10 w-px bg-success/30" />}
            </div>
            <div className="pb-5">
              <p className="text-sm font-semibold">{t(step)}</p>
              <p className="text-xs text-muted-foreground">
                {step === "REPORTED" ? "Emergency report received" : `${t(step)} status verified`}
              </p>
            </div>
            <time className="text-xs text-muted-foreground">
              {time.toLocaleTimeString(lang === "bn" ? "bn-BD" : "en-BD", { hour: "2-digit", minute: "2-digit" })}
            </time>
          </li>
        );
      })}
    </ol>
  );
}

export function IncidentDetails({ incident }: { incident: Incident }) {
  const { t, lang } = useI18n();
  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_150px]">
        <div className="rounded-lg border border-border bg-card p-4">
          <IncidentSummary incident={incident} />
          <p className="mt-4 text-sm leading-6 text-muted-foreground">{incident.description}</p>
          {(incident.photoUrl || incident.videoUrl) && <div className="mt-4 grid gap-3 sm:grid-cols-2">{incident.photoUrl && <img src={incident.photoUrl} alt="Live evidence" className="aspect-video w-full rounded-md object-cover" />}{incident.videoUrl && <video src={incident.videoUrl} controls playsInline className="aspect-video w-full rounded-md bg-black object-cover" />}</div>}
{(incident.reportCount ?? 1) > 1 && <p className="mt-3 text-xs font-semibold text-primary">{incident.reportCount} people reported this emergency</p>}
          <div className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
            <p className="flex items-center gap-2 text-muted-foreground"><MapPin className="h-4 w-4 text-primary" />{incident.location.address ?? `${incident.location.lat}, ${incident.location.lng}`}</p>
            <p className="flex items-center gap-2 text-muted-foreground"><Clock3 className="h-4 w-4 text-primary" />{new Date(incident.createdAt).toLocaleString(lang === "bn" ? "bn-BD" : "en-BD")}</p>
          </div>
        </div>
        <div className="grid place-items-center rounded-lg border border-critical/20 bg-critical-soft p-4 text-center">
          <p className="text-4xl font-bold text-critical">{incident.priority?.score ?? "—"}</p>
          <LevelBadge level={incident.priority?.level ?? incident.severity} />
          <p className="mt-2 text-[10px] uppercase text-muted-foreground">Priority score</p>
        </div>
      </div>
      <div className="overflow-x-auto pb-2"><StatusStepper status={incident.status} /></div>
      <Panel title="Tracking timeline"><IncidentTimeline incident={incident} /></Panel>
    </div>
  );
}
