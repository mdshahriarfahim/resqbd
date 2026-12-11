import { lazy, Suspense, useEffect, useState, type ComponentProps } from "react";
import type MapViewType from "./MapView";

const MapView = lazy(() => import("./MapView"));

export function ClientMap(props: ComponentProps<typeof MapViewType>) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const fallback = <div className={`animate-pulse rounded-lg bg-muted ${props.className ?? "h-80"}`} />;
  if (!mounted) return fallback;
  return (
    <Suspense fallback={fallback}>
      <MapView {...props} />
    </Suspense>
  );
}

export const levelColor = (level?: string) =>
  ({ CRITICAL: "#ef233c", HIGH: "#fb8500", MEDIUM: "#ffd60a", LOW: "#4cc9f0" })[level ?? ""] ?? "#94a3b8";
