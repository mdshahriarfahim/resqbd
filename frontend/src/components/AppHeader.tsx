import { useState } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, ChevronDown, LogIn, Menu, Radio, Settings, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { AuthDialog } from "@/components/AuthDialog";
import { useAuth, homeFor } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { api, DEMO_ACCOUNTS, getApiBase, setApiBase } from "@/lib/api";
import { unlockAudio } from "@/lib/alerts";
import { cn } from "@/lib/utils";

const navItems = [
  { label: "Home", to: "/" as const },
  { label: "Report", to: "/citizen" as const },
  { label: "Map", to: "/map" as const },
  { label: "Notifications", to: "/notifications" as const },
];

export function AppHeader() {
  const { user, connected, login, logout } = useAuth();
  const { t, lang, setLang } = useI18n();
  const nav = useNavigate();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [busy, setBusy] = useState<string | null>(null);
  const switchTo = async (index: number) => {
    const account = DEMO_ACCOUNTS[index];
    if (!account) return;
    unlockAudio();
    setBusy(account.role);
    try {
      const nextUser = await login(account.identifier, account.password);
      nav({ to: homeFor(nextUser.role) });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to switch role");
    } finally {
      setBusy(null);
    }
  };
  const signOut = () => {
    logout();
    nav({ to: "/", replace: true });
  };
  return (
    <header className="sticky top-0 z-[1000] h-[3.75rem] border-b border-sidebar-border bg-sidebar text-sidebar-foreground shadow-sm">
      <div className="mx-auto grid h-full max-w-[1600px] grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-6">
          <Link to="/" className="flex shrink-0 items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground"><ShieldCheck className="h-5 w-5" /></span>
            <span className="font-display text-base font-bold">ResQ<span className="text-sidebar-primary">BD</span></span>
          </Link>
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary navigation">
            {navItems.map((item) => (
              <Link key={item.to} to={item.to} className={cn("rounded-md px-3 py-2 text-xs font-medium text-sidebar-foreground/65 transition hover:text-sidebar-foreground", pathname === item.to && "bg-sidebar-accent text-sidebar-accent-foreground")}>{item.label}</Link>
            ))}
            {user && <Link to={homeFor(user.role)} className="rounded-md px-3 py-2 text-xs font-medium text-sidebar-foreground/65 transition hover:text-sidebar-foreground">Dashboard</Link>}
          </nav>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {user && <span className={cn("hidden items-center gap-1 text-[10px] sm:flex", connected ? "text-sidebar-primary" : "text-sidebar-foreground/45")}><Radio className={cn("h-3 w-3", connected && "animate-pulse")} />{connected ? t("live") : t("disconnected")}</span>}
          {user ? (
            <Popover>
              <PopoverTrigger asChild><Button size="sm" variant="ghost" className="hidden text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground sm:flex">{busy ? "…" : t(user.role)}<ChevronDown /></Button></PopoverTrigger>
              <PopoverContent align="end" className="z-[1100] w-48 p-1">
                <p className="px-2 py-1.5 text-[10px] uppercase text-muted-foreground">{t("switchRole")}</p>
                {DEMO_ACCOUNTS.map((account, index) => <Button key={account.role} type="button" variant="ghost" size="sm" className="w-full justify-start" onClick={() => switchTo(index)}>{t(account.role)}{user.role === account.role && <span className="ml-auto text-primary">●</span>}</Button>)}
                <Button type="button" variant="ghost" size="sm" className="w-full justify-start text-destructive" onClick={signOut}>{t("logout")}</Button>
              </PopoverContent>
            </Popover>
          ) : (
            <AuthDialog><Button size="sm" className="inline-flex px-2 sm:px-3" aria-label={t("signIn")} title={t("signIn")}><LogIn /><span className="hidden sm:inline">{t("signIn")}</span></Button></AuthDialog>
          )}
          <Button size="sm" variant="ghost" className="text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground" onClick={() => setLang(lang === "en" ? "bn" : "en")}>{lang === "en" ? "বাংলা" : "EN"}</Button>
          {user && <NotificationBell />}
          <ServerSettings />
          <Sheet>
            <SheetTrigger asChild><Button size="icon" variant="ghost" className="text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground lg:hidden" aria-label="Open menu"><Menu /></Button></SheetTrigger>
            <SheetContent side="right" className="z-[1200] w-[86%] bg-sidebar text-sidebar-foreground">
              <SheetHeader><SheetTitle className="text-sidebar-foreground">ResQBD</SheetTitle></SheetHeader>
              <nav className="mt-8 space-y-2">{navItems.map((item) => <Link key={item.to} to={item.to} className="block rounded-md px-3 py-3 text-sm hover:bg-sidebar-accent">{item.label}</Link>)}{user && <Link to={homeFor(user.role)} className="block rounded-md px-3 py-3 text-sm hover:bg-sidebar-accent">Dashboard</Link>}</nav>
              <div className="mt-6 grid gap-2">
                {user
                  ? <>{DEMO_ACCOUNTS.map((account, index) => <Button key={account.role} variant={user.role === account.role ? "default" : "outline"} onClick={() => switchTo(index)}>{t(account.role)}</Button>)}<Button variant="ghost" className="text-destructive" onClick={signOut}>{t("logout")}</Button></>
                  : <AuthDialog><Button><LogIn />{t("signIn")}</Button></AuthDialog>}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}

function NotificationBell() {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const { data } = useQuery({ queryKey: ["notifications"], queryFn: () => api<{ items: any[] }>("/notifications?limit=15") });
  const unread = data?.items.filter((item) => !item.isRead).length ?? 0;
  return <Popover><PopoverTrigger asChild><Button size="icon" variant="ghost" className="relative text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground" aria-label={t("notifications")}><Bell />{unread > 0 && <span className="absolute right-1 top-1 grid min-h-3 min-w-3 place-items-center rounded-full bg-critical px-0.5 text-[8px] font-bold text-critical-foreground">{unread}</span>}</Button></PopoverTrigger><PopoverContent className="z-[1100] w-[min(22rem,calc(100vw-1rem))] p-0" align="end"><div className="flex items-center justify-between border-b border-border px-4 py-3"><span className="text-sm font-semibold">{t("notifications")}</span><Button size="sm" variant="ghost" onClick={async () => { await api("/notifications/read-all", { method: "PATCH" }).catch(() => undefined); queryClient.invalidateQueries({ queryKey: ["notifications"] }); }}>{t("markAllRead")}</Button></div><div className="max-h-80 overflow-auto">{!data?.items.length && <p className="p-4 text-xs text-muted-foreground">{t("none")}</p>}{data?.items.map((item) => <div key={item._id} className={cn("border-b border-border px-4 py-3", !item.isRead && "bg-primary-soft")}><p className="text-xs font-semibold">{item.title}</p><p className="mt-1 text-xs text-muted-foreground">{item.message}</p><p className="mt-1 text-[10px] text-muted-foreground">{new Date(item.createdAt).toLocaleString()}</p></div>)}</div><div className="p-2"><Button asChild variant="ghost" size="sm" className="w-full"><Link to="/notifications">View notification center</Link></Button></div></PopoverContent></Popover>;
}

function ServerSettings() {
  const { t } = useI18n();
  const [value, setValue] = useState("");
  return <Popover onOpenChange={(open) => open && setValue(getApiBase())}><PopoverTrigger asChild><Button size="icon" variant="ghost" className="hidden text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground sm:inline-flex" aria-label={t("serverUrl")}><Settings /></Button></PopoverTrigger><PopoverContent className="z-[1100] w-80 space-y-3" align="end"><label className="text-xs font-semibold">{t("serverUrl")}</label><Input value={value} onChange={(event) => setValue(event.target.value)} /><Button size="sm" onClick={() => { setApiBase(value); location.reload(); }}>{t("save")}</Button></PopoverContent></Popover>;
}