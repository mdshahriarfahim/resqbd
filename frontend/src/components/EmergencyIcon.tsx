import { Activity } from "lucide-react";
import { cn } from "@/lib/utils";

// Files live in public/icons/categories/. Replace a file there to change an icon everywhere.
const TYPES = ["FIRE", "FLOOD", "ROAD_ACCIDENT", "MEDICAL", "CYCLONE", "BUILDING_COLLAPSE", "MISSING_PERSON", "OTHER"];

export function EmergencyIcon({ type, className }: { type: string; className?: string }) {
  if (!TYPES.includes(type)) return <Activity className={cn("h-5 w-5", className)} aria-hidden="true" />;
  return <img src={`/icons/categories/${type.toLowerCase()}.svg`} alt="" aria-hidden="true" className={cn("h-10 w-10 shrink-0", className)} />;
}