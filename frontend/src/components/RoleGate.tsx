import { useEffect, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useAuth, homeFor } from "@/lib/auth";
import type { Role } from "@/lib/api";

export function RoleGate({ role, children }: { role: Role; children: ReactNode }) {
  const { user, ready } = useAuth();
  const nav = useNavigate();
  useEffect(() => {
    if (!ready) return;
    if (!user) nav({ to: "/", replace: true });
    else if (user.role !== role) nav({ to: homeFor(user.role), replace: true });
  }, [ready, user, role, nav]);
  if (!ready || !user || user.role !== role) {
    return <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">Loading…</div>;
  }
  return <>{children}</>;
}
