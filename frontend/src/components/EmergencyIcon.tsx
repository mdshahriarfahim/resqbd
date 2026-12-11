import {
  Activity,
  AlertCircle,
  Building2,
  CarFront,
  CloudRainWind,
  Flame,
  HeartPulse,
  ShieldAlert,
  UserSearch,
  Waves,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

const icons: Record<string, LucideIcon> = {
  FIRE: Flame,
  FLOOD: Waves,
  ROAD_ACCIDENT: CarFront,
  MEDICAL: HeartPulse,
  CYCLONE: CloudRainWind,
  BUILDING_COLLAPSE: Building2,
  CRIME: ShieldAlert,
  MISSING_PERSON: UserSearch,
  OTHER: AlertCircle,
};

export function EmergencyIcon({ type, className }: { type: string; className?: string }) {
  const Icon = icons[type] ?? Activity;
  return <Icon className={cn("h-5 w-5", className)} aria-hidden="true" />;
}