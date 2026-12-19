// Types and helpers for the public "Safety guide" pages and their admin editor.

export type T = { en: string; bn: string };

export type SafetyContent = {
  title: T;
  tagline: T;
  intro: T;
  heroImageUrl: string;
  video: { mode: "none" | "youtube" | "upload"; url: string; title: T };
  dos: T[];
  donts: T[];
  stepGroups: { title: T; intro: T; steps: { title: T; body: T }[] }[];
  equipment: { title: T; intro: T; items: { name: T; useFor: T; avoid: T }[] };
  checklists: { title: T; items: T[] }[];
  numbers: { name: T; number: string; note: T }[];
  faqs: { q: T; a: T }[];
  show: Record<"video" | "dos" | "steps" | "equipment" | "checklists" | "numbers" | "stations" | "faqs", boolean>;
};

export type Station = {
  _id: string;
  category: string;
  name: string;
  nameBn?: string;
  phone?: string;
  address?: string;
  district?: string;
  lat: number;
  lng: number;
  active: boolean;
};

export const GUIDE_KEYS = [
  "fire", "flood", "road_accident", "medical", "cyclone", "building_collapse", "missing_person", "other",
] as const;

export const emptyT = (): T => ({ en: "", bn: "" });

// Show the text in the chosen language, fall back to the other one if it is empty.
export const tr = (value: T | undefined, lang: string): string =>
  !value ? "" : lang === "bn" ? value.bn || value.en : value.en || value.bn;

export function youtubeId(url: string): string | null {
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/);
  return match?.[1] ?? null;
}

export function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const a =
    Math.sin(rad(lat2 - lat1) / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(a));
}

export const telHref = (number: string) => `tel:${number.replace(/[^\d+]/g, "")}`;