import fireImage from "@/assets/hero-fire.jpg";
import floodImage from "@/assets/hero-flood.jpg";
import medicalImage from "@/assets/hero-medical.jpg";
import searchImage from "@/assets/hero-search.jpg";

export type HeroMedia = {
  id: string;
  url: string;
  kind: "image" | "video";
  caption: string;
  active: boolean;
  order: number;
};

export type PublicPostType = "ALERT" | "WARNING" | "ADVISORY";

export type PublicPost = {
  id: string;
  title: string;
  body: string;
  type: PublicPostType;
  active: boolean;
  createdAt?: string;
  mediaUrl?: string;
  mediaKind?: "image" | "video";
};

export type SiteContent = {
  heroMedia: HeroMedia[];
  posts: PublicPost[];
};

export const SITE_CONTENT_QUERY_KEY = ["site-content"] as const;

export const DEFAULT_HERO_MEDIA: HeroMedia[] = [
  { id: "default-fire", url: fireImage, kind: "image", caption: "Fire and rescue", active: true, order: 0 },
  { id: "default-flood", url: floodImage, kind: "image", caption: "Flood rescue", active: true, order: 1 },
  { id: "default-medical", url: medicalImage, kind: "image", caption: "Emergency medical response", active: true, order: 2 },
  { id: "default-search", url: searchImage, kind: "image", caption: "Community search team", active: true, order: 3 },
];

export const DEFAULT_SITE_CONTENT: SiteContent = {
  heroMedia: DEFAULT_HERO_MEDIA,
  posts: [],
};

function parseHeroMedia(value: unknown, index: number): HeroMedia | null {
  if (typeof value !== "object" || value === null) return null;
  const row = value as Record<string, unknown>;
  const url = row["url"];
  if (typeof url !== "string" || !url.trim()) return null;
  const id = row["id"] ?? row["_id"];
  const kind = row["kind"];
  return {
    id: typeof id === "string" ? id : `hero-${index}`,
    url,
    kind: kind === "video" ? "video" : "image",
    caption: typeof row["caption"] === "string" ? row["caption"] : "ResQBD emergency response",
    active: typeof row["active"] === "boolean" ? row["active"] : true,
    order: typeof row["order"] === "number" ? row["order"] : index,
  };
}

function parsePost(value: unknown, index: number): PublicPost | null {
  if (typeof value !== "object" || value === null) return null;
  const row = value as Record<string, unknown>;
  const title = row["title"];
  const body = row["body"];
  if (typeof title !== "string" || typeof body !== "string") return null;
  const id = row["id"] ?? row["_id"];
  const type = row["type"];
  return {
    id: typeof id === "string" ? id : `post-${index}`,
    title,
    body,
    type: type === "ALERT" || type === "WARNING" ? type : "ADVISORY",
    active: typeof row["active"] === "boolean" ? row["active"] : true,
    ...(typeof row["mediaUrl"] === "string" && row["mediaUrl"] ? { mediaUrl: row["mediaUrl"], mediaKind: row["mediaKind"] === "video" ? ("video" as const) : ("image" as const) } : {}),
    ...(typeof row["createdAt"] === "string" ? { createdAt: row["createdAt"] } : {}),
  };
}

export function normalizeSiteContent(value: unknown): SiteContent {
  if (typeof value !== "object" || value === null) return DEFAULT_SITE_CONTENT;
  const row = value as Record<string, unknown>;
  const heroMedia = Array.isArray(row["heroMedia"])
    ? row["heroMedia"].map(parseHeroMedia).filter((item): item is HeroMedia => item !== null)
    : DEFAULT_HERO_MEDIA;
  const posts = Array.isArray(row["posts"])
    ? row["posts"].map(parsePost).filter((item): item is PublicPost => item !== null)
    : [];
  return {
    heroMedia: [...heroMedia].sort((a, b) => a.order - b.order),
    posts,
  };
}