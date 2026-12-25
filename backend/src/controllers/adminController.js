import Incident from "../models/Incident.js";
import Assignment from "../models/Assignment.js";
import User from "../models/User.js";
import VolunteerProfile from "../models/VolunteerProfile.js";
import SiteContent from "../models/SiteContent.js";
import { SCORING } from "../config/scoring.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendOk } from "../utils/response.js";
import { OPEN_STATUSES } from "../services/incidentService.js";

const toObj = (rows) => Object.fromEntries(rows.map((r) => [r._id ?? "UNKNOWN", r.count]));

export const dashboard = asyncHandler(async (req, res) => {
  const [total, openTotal, needsAttention, byStatus, byType, byLevel, volTotal, volVerified, volAvailable, volBusy, users, resolved] =
    await Promise.all([
      Incident.countDocuments(),
      Incident.countDocuments({ status: { $in: OPEN_STATUSES } }),
      Incident.countDocuments({ status: { $in: OPEN_STATUSES }, "priority.level": "CRITICAL" }),
      Incident.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      Incident.aggregate([{ $group: { _id: "$type", count: { $sum: 1 } } }]),
      Incident.aggregate([
        { $match: { status: { $in: OPEN_STATUSES } } },
        { $group: { _id: "$priority.level", count: { $sum: 1 } } },
      ]),
      VolunteerProfile.countDocuments(),
      VolunteerProfile.countDocuments({ isVerified: true }),
      VolunteerProfile.countDocuments({ isVerified: true, isAvailable: true }),
      VolunteerProfile.countDocuments({ activeAssignmentCount: { $gt: 0 } }),
      User.countDocuments(),
      Incident.find({ status: "RESOLVED", resolvedAt: { $exists: true } }).select("createdAt resolvedAt").limit(500),
    ]);

  const accepted = await Assignment.find({ acceptedAt: { $exists: true } }).select("offeredAt acceptedAt").limit(500);
  const avg = (arr) => (arr.length ? Math.round((arr.reduce((s, n) => s + n, 0) / arr.length / 60000) * 10) / 10 : null);

  sendOk(res, {
    incidents: { total, openTotal, needsAttention, byStatus: toObj(byStatus), byType: toObj(byType), openByLevel: toObj(byLevel) },
    volunteers: { total: volTotal, verified: volVerified, available: volAvailable, busy: volBusy },
    users: { total: users },
    performance: {
      avgAcceptMinutes: avg(accepted.map((a) => a.acceptedAt - a.offeredAt)),
      avgResolveMinutes: avg(resolved.map((i) => i.resolvedAt - i.createdAt)),
    },
  });
});

export const mapIncidents = asyncHandler(async (req, res) => {
  const items = await Incident.find({ status: { $in: OPEN_STATUSES } })
    .sort({ "priority.score": -1 })
    .limit(500);
  sendOk(res, { items });
});

export const mapVolunteers = asyncHandler(async (req, res) => {
  const items = await VolunteerProfile.find({ isVerified: true })
    .limit(500)
    .populate("user", "name phone isActive");
  sendOk(res, { items });
});

export const scoringConfig = asyncHandler(async (req, res) => sendOk(res, SCORING));

// ---------- homepage content (hero media + public alerts) ----------
const cleanStr = (v, max = 500) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export const getSiteContent = asyncHandler(async (req, res) => {
  const doc = await SiteContent.findOne({ key: "main" });
  // when nothing was saved yet, leave heroMedia out so the frontend shows its bundled photos
  if (!doc) return sendOk(res, { posts: [] });
  sendOk(res, { heroMedia: doc.heroMedia, posts: doc.posts });
});

export const saveSiteContent = asyncHandler(async (req, res) => {
  const body = req.body || {};
  if (!Array.isArray(body.heroMedia) || !Array.isArray(body.posts)) {
    throw new ApiError(400, "heroMedia and posts must be arrays");
  }
  const heroMedia = body.heroMedia.slice(0, 20).flatMap((m, i) => {
    const url = cleanStr(m?.url, 1000);
    if (!url) return [];
    return [{
      id: cleanStr(m.id, 80) || newId(),
      url,
      kind: m.kind === "video" ? "video" : "image",
      caption: cleanStr(m.caption, 200),
      active: m.active !== false,
      order: Number.isFinite(Number(m.order)) ? Number(m.order) : i,
    }];
  });
  const posts = body.posts.slice(0, 50).flatMap((p) => {
    const title = cleanStr(p?.title, 200);
    const text = cleanStr(p?.body, 2000);
    if (!title || !text) return [];
    return [{
      id: cleanStr(p.id, 80) || newId(),
      title,
      body: text,
      type: ["ALERT", "WARNING", "ADVISORY"].includes(p.type) ? p.type : "ADVISORY",
      active: p.active !== false,
      createdAt: cleanStr(p.createdAt, 40) || new Date().toISOString(),
      mediaUrl: cleanStr(p.mediaUrl, 1000),
      mediaKind: p.mediaKind === "video" ? "video" : "image",
    }];
  });

  const doc = await SiteContent.findOneAndUpdate(
    { key: "main" },
    { $set: { heroMedia, posts } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
  sendOk(res, { heroMedia: doc.heroMedia, posts: doc.posts }, "Site content saved");
});

export const uploadSiteMedia = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, "Choose a file to upload");
  const url = `${req.protocol}://${req.get("host")}/uploads/site/${req.file.filename}`;
  sendOk(res, { url, kind: req.file.mimetype.startsWith("video/") ? "video" : "image" }, "Uploaded", 201);
});