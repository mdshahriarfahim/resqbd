import SafetyGuide from "../models/SafetyGuide.js";
import Station from "../models/Station.js";
import { BANGLADESH_BOUNDS } from "../config/scoring.js";
import { GUIDE_KEYS, getDefaultGuide } from "../data/safetyDefaults.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendOk } from "../utils/response.js";

const keyOf = (req) => {
  const key = String(req.params.key || "").toLowerCase();
  if (!GUIDE_KEYS.includes(key)) throw new ApiError(404, "Unknown emergency category");
  return key;
};

// ---------- sanitizing what the admin sends ----------
const str = (v, max = 300) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const bi = (v, max = 300) => ({ en: str(v?.en, max), bn: str(v?.bn, max) });
const filled = (x) => !!(x.en || x.bn);
const list = (v, fn, cap) => (Array.isArray(v) ? v.slice(0, cap).map(fn) : []);

export function sanitizeGuide(c = {}) {
  const video = c.video || {};
  const eq = c.equipment || {};
  const show = c.show || {};
  const flag = (k) => show[k] !== false;
  return {
    title: bi(c.title, 120),
    tagline: bi(c.tagline, 200),
    intro: bi(c.intro, 1200),
    heroImageUrl: str(c.heroImageUrl, 1000),
    video: {
      mode: ["none", "youtube", "upload"].includes(video.mode) ? video.mode : "none",
      url: str(video.url, 1000),
      title: bi(video.title, 160),
    },
    dos: list(c.dos, (x) => bi(x, 300), 30).filter(filled),
    donts: list(c.donts, (x) => bi(x, 300), 30).filter(filled),
    stepGroups: list(
      c.stepGroups,
      (g) => ({
        title: bi(g?.title, 120),
        intro: bi(g?.intro, 500),
        steps: list(g?.steps, (s) => ({ title: bi(s?.title, 120), body: bi(s?.body, 500) }), 20).filter((s) => filled(s.title) || filled(s.body)),
      }),
      10
    ).filter((g) => filled(g.title) || g.steps.length),
    equipment: {
      title: bi(eq.title, 120),
      intro: bi(eq.intro, 700),
      items: list(eq.items, (i) => ({ name: bi(i?.name, 120), useFor: bi(i?.useFor, 300), avoid: bi(i?.avoid, 300) }), 20).filter((i) => filled(i.name)),
    },
    checklists: list(
      c.checklists,
      (g) => ({ title: bi(g?.title, 120), items: list(g?.items, (x) => bi(x, 300), 30).filter(filled) }),
      10
    ).filter((g) => filled(g.title) || g.items.length),
    numbers: list(
      c.numbers,
      (n) => ({ name: bi(n?.name, 100), number: str(n?.number, 24).replace(/[^\d+\-\s()]/g, ""), note: bi(n?.note, 200) }),
      20
    ).filter((n) => n.number && filled(n.name)),
    faqs: list(c.faqs, (f) => ({ q: bi(f?.q, 300), a: bi(f?.a, 1200) }), 30).filter((f) => filled(f.q) && filled(f.a)),
    show: {
      video: flag("video"), dos: flag("dos"), steps: flag("steps"), equipment: flag("equipment"),
      checklists: flag("checklists"), numbers: flag("numbers"), stations: flag("stations"), faqs: flag("faqs"),
    },
  };
}

// saved content on top of the built-in default (so new fields never break old data)
const merged = (key, doc) => ({ ...getDefaultGuide(key), ...(doc?.content || {}) });

// ---------- public ----------
export const getGuide = asyncHandler(async (req, res) => {
  const key = keyOf(req);
  const doc = await SafetyGuide.findOne({ key });
  if (doc && !doc.published) throw new ApiError(404, "This guide is not available right now");
  sendOk(res, { guide: { key, published: true, content: merged(key, doc) } });
});

export const publicStations = asyncHandler(async (req, res) => {
  const key = keyOf(req);
  const items = await Station.find({ category: { $in: [key, "all"] }, active: true }).sort({ name: 1 }).limit(300);
  sendOk(res, { items });
});

// ---------- admin ----------
export const adminGetGuide = asyncHandler(async (req, res) => {
  const key = keyOf(req);
  const doc = await SafetyGuide.findOne({ key });
  sendOk(res, { guide: { key, published: doc ? doc.published : true, content: merged(key, doc) }, isDefault: !doc });
});

export const adminSaveGuide = asyncHandler(async (req, res) => {
  const key = keyOf(req);
  const content = sanitizeGuide(req.body?.content);
  if (!content.title.en && !content.title.bn) throw new ApiError(400, "A title is required");
  const doc = await SafetyGuide.findOneAndUpdate(
    { key },
    { $set: { content, published: req.body?.published !== false, updatedBy: req.user._id } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
  sendOk(res, { guide: { key, published: doc.published, content: doc.content }, isDefault: false }, "Guide saved");
});

export const adminResetGuide = asyncHandler(async (req, res) => {
  const key = keyOf(req);
  await SafetyGuide.deleteOne({ key });
  sendOk(res, { guide: { key, published: true, content: getDefaultGuide(key) }, isDefault: true }, "Restored the default guide");
});

const cleanStation = (b = {}) => {
  const lat = Number(b.lat);
  const lng = Number(b.lng);
  const B = BANGLADESH_BOUNDS;
  const category = str(b.category, 40).toLowerCase();
  if (category !== "all" && !GUIDE_KEYS.includes(category)) throw new ApiError(400, "Unknown category");
  if (!str(b.name, 120)) throw new ApiError(400, "Station name is required");
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < B.minLat || lat > B.maxLat || lng < B.minLng || lng > B.maxLng) {
    throw new ApiError(400, "Latitude/longitude must be a point inside Bangladesh");
  }
  return {
    category,
    name: str(b.name, 120),
    nameBn: str(b.nameBn, 120),
    phone: str(b.phone, 30).replace(/[^\d+\-\s()]/g, ""),
    address: str(b.address, 200),
    district: str(b.district, 60),
    lat,
    lng,
    active: b.active !== false,
  };
};

export const adminListStations = asyncHandler(async (req, res) => {
  const filter = req.query.category ? { category: String(req.query.category).toLowerCase() } : {};
  const items = await Station.find(filter).sort({ createdAt: -1 }).limit(500);
  sendOk(res, { items });
});

export const adminCreateStation = asyncHandler(async (req, res) => {
  const station = await Station.create(cleanStation(req.body));
  sendOk(res, { station }, "Station added", 201);
});

export const adminUpdateStation = asyncHandler(async (req, res) => {
  const station = await Station.findByIdAndUpdate(req.params.id, { $set: cleanStation(req.body) }, { new: true });
  if (!station) throw new ApiError(404, "Station not found");
  sendOk(res, { station }, "Station updated");
});

export const adminDeleteStation = asyncHandler(async (req, res) => {
  const station = await Station.findByIdAndDelete(req.params.id);
  if (!station) throw new ApiError(404, "Station not found");
  sendOk(res, {}, "Station deleted");
});