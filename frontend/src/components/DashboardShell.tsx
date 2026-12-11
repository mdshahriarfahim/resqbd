import { useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  Map,
  Megaphone,
  Settings2,
  ShieldCheck,
  Siren,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type NavItem = {
  label: string;
  icon: typeof LayoutDashboard;
  to?: "/admin" | "/volunteer" | "/citizen" | "/map" | "/notifications";
  value?: string;
};

const commonItems: NavItem[] = [
  { label: "Live Map", icon: Map, to: "/map" },
  { label: "Notifications", icon: Bell, to: "/notifications" },
];

export function DashboardShell({
  role,
  activeSection,
  onSectionChange,
  children,
}: {
  role: "admin" | "volunteer";
  activeSection?: string;
  onSectionChange?: (section: string) => void;
  children: ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const home = role === "admin" ? "/admin" : "/volunteer";
  const items: NavItem[] =
    role === "admin"
      ? [
          { label: "Dashboard", icon: LayoutDashboard, to: "/admin" },
          { label: "Incidents", icon: Siren, value: "incidents" },
          { label: "Responders", icon: ShieldCheck, value: "volunteers" },
          { label: "Users", icon: Users, value: "users" },
          ...commonItems,
          { label: "Scoring", icon: Settings2, value: "scoring" },
          { label: "Site Content", icon: Megaphone, value: "content" },
        ]
      : [
          { label: "Dashboard", icon: LayoutDashboard, to: "/volunteer" },
          { label: "Assignments", icon: Siren, to: "/volunteer" },
          ...commonItems,
        ];

  return (
    <div className="min-h-[calc(100vh-3.75rem)] bg-workspace md:grid md:grid-cols-[auto_minmax(0,1fr)]">
      <aside
        className={cn(
          "hidden border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200 md:flex md:flex-col",
          collapsed ? "w-16" : "w-56",
        )}
      >
        <div className="flex min-h-16 items-center border-b border-sidebar-border px-3">
          <Link to={home} className="flex min-w-0 items-center gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
              <ShieldCheck className="h-5 w-5" />
            </span>
            {!collapsed && (
              <span className="min-w-0">
                <span className="block truncate text-sm font-bold">ResQBD</span>
                <span className="block truncate text-[10px] text-sidebar-foreground/60">
                  {role === "admin" ? "Mission Control" : "Responder Portal"}
                </span>
              </span>
            )}
          </Link>
        </div>
        <nav className="flex-1 space-y-1 p-2" aria-label="Dashboard navigation">
          {items.map((item) => {
            const Icon = item.icon;
            const active = item.to ? pathname === item.to : activeSection === item.value;
            const classes = cn(
              "flex h-10 w-full items-center gap-3 rounded-md px-3 text-sm transition-colors",
              active
                ? "bg-sidebar-primary text-sidebar-primary-foreground"
                : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
            );
            return item.to ? (
              <Link key={item.label} to={item.to} className={classes} title={collapsed ? item.label : undefined}>
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span>{item.label}</span>}
              </Link>
            ) : (
              <button
                key={item.label}
                type="button"
                onClick={() => item.value && onSectionChange?.(item.value)}
                className={classes}
                title={collapsed ? item.label : undefined}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span>{item.label}</span>}
              </button>
            );
          })}
        </nav>
        <div className="border-t border-sidebar-border p-2">
          <Button
            type="button"
            variant="ghost"
            size={collapsed ? "icon" : "default"}
            className="w-full justify-start text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            onClick={() => setCollapsed((value) => !value)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <ChevronRight /> : <ChevronLeft />}
            {!collapsed && <span>Collapse</span>}
          </Button>
        </div>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}