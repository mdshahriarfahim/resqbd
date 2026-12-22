const DEFAULT_BASE = "http://localhost:5000/api";

export function getApiBase(): string {
  if (typeof window === "undefined") return DEFAULT_BASE;
  return localStorage.getItem("resq_api_base") || DEFAULT_BASE;
}
export function setApiBase(v: string) {
  localStorage.setItem("resq_api_base", v.replace(/\/$/, ""));
}
export function getSocketUrl(): string {
  return getApiBase().replace(/\/api\/?$/, "");
}
export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("resq_token");
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function api<T = any>(
  path: string,
  opts: { method?: string; body?: unknown; form?: FormData; token?: string | null } = {},
): Promise<T> {
  const token = opts.token !== undefined ? opts.token : getToken();
  const headers: Record<string, string> = {};
  if (token) headers["Authorization"] = `Bearer ${token}`;
  let body: BodyInit | null = null;
  if (opts.form) body = opts.form;
  else if (opts.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(opts.body);
  }
  let res: Response;
  try {
    res = await fetch(`${getApiBase()}${path}`, { method: opts.method ?? "GET", headers, body });
  } catch {
    throw new ApiError(
      `Cannot reach the ResQBD server at ${getApiBase()}. Is it running and does CLIENT_URL allow this site?`,
      0,
    );
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.success === false) {
    throw new ApiError(json.message || `Request failed (${res.status})`, res.status);
  }
  return json.data as T;
}

export type Role = "CITIZEN" | "VOLUNTEER" | "ADMIN";
export type User = { _id: string; name: string; phone: string; role: Role; isActive: boolean };

export type Breakdown = Record<string, { input?: unknown; points: number; maxPoints: number; reason?: string }>;
export type Incident = {
  _id: string;
  trackingId: string;
  type: string;
  severity: string;
  description: string;
  status: string;
  location: { lat: number; lng: number; address?: string; district?: string };
  priority?: { score: number; level: string; breakdown?: Breakdown; explanation?: string };
  reporter?: any;
    reporterName?: string;
  reporterPhone?: string;
  photoUrl?: string;
  videoUrl?: string;
  reportCount?: number;
  falseReport?: boolean;
  dispatchApproved?: boolean;
  createdAt: string;
};
export type Assignment = {
  _id: string;
  status: string;
  incident: Incident | string;
  volunteer: any;
  distanceKm?: number;
  matchScore?: number;
  matchBreakdown?: any;
  offeredAt?: string;
  expiresAt?: string;
};

export const INCIDENT_TYPES = ["FIRE", "FLOOD", "ROAD_ACCIDENT", "MEDICAL", "CYCLONE", "BUILDING_COLLAPSE", "MISSING_PERSON", "OTHER"];
export const SEVERITIES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];

export const DEMO_ACCOUNTS: { role: Role; identifier: string; password: string }[] = [
  { role: "ADMIN", identifier: "01700000000", password: "Admin@12345" },
  { role: "CITIZEN", identifier: "01810000001", password: "Citizen@123" },
  { role: "VOLUNTEER", identifier: "01710000001", password: "Volunteer@123" },
];