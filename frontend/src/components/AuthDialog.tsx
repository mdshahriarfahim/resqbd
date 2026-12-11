import { useState, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Eye, EyeOff, HeartHandshake, ShieldCheck, Siren } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useAuth, homeFor } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { api, DEMO_ACCOUNTS } from "@/lib/api";
import { unlockAudio } from "@/lib/alerts";
import { cn } from "@/lib/utils";

const ADMIN = DEMO_ACCOUNTS.find((account) => account.role === "ADMIN");

const TEAM_SIZES = ["5-10", "10-20", "20-50", "50+"];
const SERVICES = ["First aid", "Fire & rescue", "Boat / flood rescue", "Ambulance support", "Search & missing person"];

export function AuthDialog({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"login" | "signup">("login");
  const { t } = useI18n();
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="z-[1200] max-h-[90vh] gap-0 overflow-y-auto p-0 sm:max-w-md">
        <div className="bg-sidebar px-6 py-5 text-sidebar-foreground">
          <span className="grid h-10 w-10 place-items-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
            {mode === "login" ? <ShieldCheck className="h-5 w-5" /> : <HeartHandshake className="h-5 w-5" />}
          </span>
          <DialogTitle className="mt-3 font-display text-xl">
            {mode === "login" ? t("signIn") : t("teamSignUp")}
          </DialogTitle>
          <DialogDescription className="mt-1 text-xs text-sidebar-foreground/60">
            {mode === "login"
              ? "Access your responder or mission control portal."
              : "Register your rescue team so nearby emergencies reach you first."}
          </DialogDescription>
        </div>
        <div className="p-6">
          {mode === "login" ? (
            <LoginForm onDone={() => setOpen(false)} onSwitch={() => setMode("signup")} />
          ) : (
            <SignUpForm onDone={() => setOpen(false)} onSwitch={() => setMode("login")} />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function LoginForm({ onDone, onSwitch }: { onDone: () => void; onSwitch: () => void }) {
  const { t } = useI18n();
  const { login } = useAuth();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (id: string, pass: string) => {
    if (!id || !pass) { toast.error("Enter your email/phone and password"); return; }
    unlockAudio();
    setBusy(true);
    try {
      const user = await login(id, pass);
      onDone();
      navigate({ to: homeFor(user.role) });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Login failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => { event.preventDefault(); submit(identifier.trim(), password); }}
    >
      <div>
        <label className="mb-1.5 block text-xs font-medium">{t("emailOrPhone")}</label>
        <Input value={identifier} onChange={(event) => setIdentifier(event.target.value)} placeholder="name@example.com / 01XXXXXXXXX" autoComplete="username" />
      </div>
      <div>
        <label className="mb-1.5 block text-xs font-medium">{t("password")}</label>
        <div className="relative">
          <Input type={show ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} className="pr-10" autoComplete="current-password" />
          <Button type="button" size="icon" variant="ghost" className="absolute right-0 top-0" onClick={() => setShow((value) => !value)} aria-label="Toggle password visibility">
            {show ? <EyeOff /> : <Eye />}
          </Button>
        </div>
      </div>
      <Button className="w-full" disabled={busy}>{busy ? "Signing in…" : t("signIn")}</Button>
      <Button type="button" variant="outline" className="w-full" disabled={busy || !ADMIN} onClick={() => { if (!ADMIN) return; setIdentifier(ADMIN.identifier); setPassword(ADMIN.password); void submit(ADMIN.identifier, ADMIN.password); }}>
        <ShieldCheck />{t("adminDefault")}
      </Button>
      <Button type="button" variant="ghost" className="h-auto w-full whitespace-normal py-2 text-xs text-primary" onClick={() => { onDone(); navigate({ to: "/citizen" }); }}>
        <Siren />{t("citizenNoLogin")}
      </Button>
      <div className="flex items-center justify-center gap-2 border-t border-border pt-4 text-xs text-muted-foreground">
        {t("noAccount")}
        <Button type="button" variant="link" size="sm" className="px-0" onClick={onSwitch}>{t("signUp")}</Button>
      </div>
    </form>
  );
}

function SignUpForm({ onDone, onSwitch }: { onDone: () => void; onSwitch: () => void }) {
  const { t } = useI18n();
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    orgName: "", coordinator: "", phone: "", email: "",
    district: "", upazila: "", union: "", teamSize: TEAM_SIZES[0] ?? "5-10",
    password: "", confirm: "",
  });
  const [services, setServices] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const set = (key: keyof typeof form) => (value: string) => setForm((prev) => ({ ...prev, [key]: value }));

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (form.orgName.trim().length < 3) { toast.error("Enter your organization or team name"); return; }
    if (!/^01\d{9}$/.test(form.phone.trim())) { toast.error("Enter a valid WhatsApp number (01XXXXXXXXX)"); return; }
    if (!form.district.trim() || !form.upazila.trim()) { toast.error("District and upazila are required for dispatch"); return; }
    if (form.password.length < 6) { toast.error("Password must be at least 6 characters"); return; }
    if (form.password !== form.confirm) { toast.error("Passwords do not match"); return; }
    setBusy(true);
    try {
      await api("/auth/register", {
        method: "POST",
        token: null,
        body: {
          name: form.orgName.trim(),
          phone: form.phone.trim(),
          email: form.email.trim() || undefined,
          password: form.password,
          role: "VOLUNTEER",
          organizationName: form.orgName.trim(),
          coordinatorName: form.coordinator.trim(),
          district: form.district.trim(),
          upazila: form.upazila.trim(),
          union: form.union.trim(),
          teamSize: form.teamSize,
          skills: services,
        },
      });
      const user = await login(form.phone.trim(), form.password);
      toast.success("Your team is registered. Welcome to ResQBD.");
      onDone();
      navigate({ to: homeFor(user.role) });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Registration failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="space-y-3" onSubmit={submit}>
      <Field label={t("orgName")}><Input value={form.orgName} onChange={(event) => set("orgName")(event.target.value)} placeholder="e.g. Savar Youth Rescue Team" /></Field>
      <Field label={t("coordinator")}><Input value={form.coordinator} onChange={(event) => set("coordinator")(event.target.value)} /></Field>
      <Field label={t("whatsapp")}><Input value={form.phone} onChange={(event) => set("phone")(event.target.value)} placeholder="01XXXXXXXXX" inputMode="tel" /></Field>
      <Field label="Email (optional)"><Input type="email" value={form.email} onChange={(event) => set("email")(event.target.value)} /></Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t("district")}><Input value={form.district} onChange={(event) => set("district")(event.target.value)} placeholder="Dhaka" /></Field>
        <Field label={t("upazila")}><Input value={form.upazila} onChange={(event) => set("upazila")(event.target.value)} placeholder="Savar" /></Field>
      </div>
      <Field label={t("union")}><Input value={form.union} onChange={(event) => set("union")(event.target.value)} /></Field>
      <Field label={t("teamSize")}>
        <div className="grid grid-cols-4 gap-2">
          {TEAM_SIZES.map((size) => (
            <Button key={size} type="button" size="sm" variant="outline" className={cn(form.teamSize === size && "border-primary bg-primary-soft text-primary")} onClick={() => set("teamSize")(size)}>{size}</Button>
          ))}
        </div>
      </Field>
      <Field label={t("services")}>
        <div className="flex flex-wrap gap-2">
          {SERVICES.map((service) => {
            const on = services.includes(service);
            return (
              <Button key={service} type="button" size="sm" variant="outline" className={cn("text-[11px]", on && "border-primary bg-primary-soft text-primary")} onClick={() => setServices((prev) => on ? prev.filter((item) => item !== service) : [...prev, service])}>{service}</Button>
            );
          })}
        </div>
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t("password")}><Input type="password" value={form.password} onChange={(event) => set("password")(event.target.value)} autoComplete="new-password" /></Field>
        <Field label={t("confirmPassword")}><Input type="password" value={form.confirm} onChange={(event) => set("confirm")(event.target.value)} autoComplete="new-password" /></Field>
      </div>
      <Button className="w-full" disabled={busy}>{busy ? "Creating…" : t("signUp")}</Button>
      <div className="flex items-center justify-center gap-2 border-t border-border pt-4 text-xs text-muted-foreground">
        {t("haveAccount")}
        <Button type="button" variant="link" size="sm" className="px-0" onClick={onSwitch}>{t("signIn")}</Button>
      </div>
    </form>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <div><label className="mb-1.5 block text-xs font-medium">{label}</label>{children}</div>;
}
