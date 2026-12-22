import fs from "fs";
import Incident from "../models/Incident.js";
import Assignment, { ACTIVE_ASSIGNMENT } from "../models/Assignment.js";
import User from "../models/User.js";
import ReporterStrike from "../models/ReporterStrike.js";
import {
  INCIDENT_TYPES, SEVERITIES, BANGLADESH_BOUNDS, REPORT_RULES, DUPLICATE_RULES,
} from "../config/scoring.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendOk } from "../utils/response.js";
import { parsePage } from "../utils/pagination.js";
import { uniqueTrackingId } from "../utils/tracking.js";
import { haversineKm } from "../utils/geo.js";
import { normalizeBdPhone } from "../utils/phone.js";
import { createLimiter } from "../middlewares/rateLimit.js";
import { computePriority } from "../services/priority.js";
import { dispatchIncident } from "../services/matching.js";
import { notifyAdmins, notifyUser } from "../services/notify.js";
import { emitToRole } from "../services/realtime.js";
import {
  OPEN_STATUSES, isOpen, setStatus, broadcastIncident, emitAssignment, adjustActiveCount,
} from "../services/incidentService.js";

const clean = (v) => (typeof v === "string" ? v.trim() : "");
const baseUrl = (req) => `${req.protocol}://${req.get("host")}`;
const mediaUrl = (req, file) => (file ? `${baseUrl(req)}/uploads/incidents/${file.filename}` : undefined);

// ---- anti-spam: max N reports per hour per IP (guest) or per account ----
export const reportLimiter = createLimiter({
  windowMs: 60 * 60 * 1000,
  max: REPORT_RULES.maxPerHour,
  message: "Too many reports from this device. If this is a real emergency please call 999.",
  keyFn: (req) => (req.user ? `u:${req.user._id}` : `ip:${req.ip}`),
});

const removeUploads = (files) => {
  Object.values(files || {}).flat().forEach((f) => fs.unlink(f.path, () => {}));
};

// What a different citizen may see about an incident (no personal details of others).
const publicIncident = (i) => ({
  _id: i._id,
  trackingId: i.trackingId,
  type: i.type,
  severity: i.severity,
  status: i.status,
  description: i.description,
  location: { lat: i.location.lat, lng: i.location.lng, address: i.location.address, district: i.location.district },
  priority: i.priority,
  reportCount: i.reportCount,
  statusHistory: i.statusHistory,
  createdAt: i.createdAt,
});

// Hide other reporters' contact details from a citizen who only joined as an extra reporter.
const forViewer = (incident, user) => {
  const o = incident.toObject ? incident.toObject() : incident;
  if (user.role === "ADMIN") return o;
  const isPrimary = o.reporter && String(o.reporter._id || o.reporter) === String(user._id);
  delete o.extraReports;
  if (!isPrimary && user.role !== "VOLUNTEER") {
    delete o.reporter;
    delete o.reporterName;
    delete o.reporterPhone;
  }
  return o;
};

// Citizens may report without an account, so this route uses optionalAuth.
export const createIncident = asyncHandler(async (req, res) => {
  try {
    const b = req.body || {};
    const type = clean(b.type).toUpperCase();
    const severity = clean(b.severity).toUpperCase();
        // details are optional: a one-tap SOS still works
    const description = clean(b.description) || `${type.replace(/_/g, " ")} emergency (no details given)`;
    const lat = Number(b.latitude ?? b.lat);
    const lng = Number(b.longitude ?? b.lng);

    if (!INCIDENT_TYPES.includes(type)) throw new ApiError(400, "Invalid emergency type");
    if (!SEVERITIES.includes(severity)) throw new ApiError(400, "Invalid severity");

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) throw new ApiError(400, "A valid location is required");
        if (description.length < 5) throw new ApiError(400, "Please describe the emergency");
    // Bangladesh-only
    const B = BANGLADESH_BOUNDS;
    if (lat < B.minLat || lat > B.maxLat || lng < B.minLng || lng > B.maxLng) {
      throw new ApiError(400, "The location must be inside Bangladesh. Move the map pin or use your current location.");
    }

    // Phone: guests must give a valid Bangladeshi number so responders can call back
    const phone = normalizeBdPhone(b.reporterPhone) || normalizeBdPhone(req.user?.phone);
    if (!req.user && !phone) {
      throw new ApiError(400, "A valid Bangladeshi phone number (01XXXXXXXXX) is required so responders can contact you");
    }

    // Blocked after repeated false reports
    if (phone && (await ReporterStrike.exists({ phone, blocked: true }))) {
      throw new ApiError(403, "Reports from this phone number are blocked because of repeated false reports. Please contact support.");
    }

    const district = clean(b.district);
    const photo = req.files?.photo?.[0];
    const video = req.files?.video?.[0];
    const name = clean(b.reporterName) || req.user?.name;
    const now = new Date();

    // ---- duplicate detection: same type, close by, recent ----
    const D = DUPLICATE_RULES;
    const dLat = D.radiusMeters / 111320;
    const dLng = D.radiusMeters / (111320 * Math.cos((lat * Math.PI) / 180));
    const nearby = await Incident.find({
      type,
      status: { $in: OPEN_STATUSES },
      createdAt: { $gte: new Date(now.getTime() - D.windowMinutes * 60000) },
      "location.lat": { $gte: lat - dLat, $lte: lat + dLat },
      "location.lng": { $gte: lng - dLng, $lte: lng + dLng },
    });
    const master = nearby.find((c) => haversineKm(lat, lng, c.location.lat, c.location.lng) * 1000 <= D.radiusMeters);

    if (master) {
      const same = (r) =>
        (req.user && r.reporter && String(r.reporter) === String(req.user._id)) ||
        (phone && r.reporterPhone && r.reporterPhone === phone);
      const already = same(master) || master.extraReports.some(same);

      if (already) {
        removeUploads(req.files);
        return sendOk(res, { incident: publicIncident(master), merged: true, alreadyReported: true }, "You already reported this emergency");
      }

      master.extraReports.push({
        reporter: req.user?._id, reporterName: name, reporterPhone: phone, description,
        photoUrl: mediaUrl(req, photo), videoUrl: mediaUrl(req, video), at: now,
      });
      master.reportCount = (master.reportCount || 1) + 1;
      master.priority = computePriority({
        type: master.type, severity: master.severity, district: master.location?.district,
        createdAt: master.createdAt, reportCount: master.reportCount,
      });
      master.statusHistory.push({ status: master.status, at: now, note: `Another person reported this (${master.reportCount} reports)` });
      await master.save();
      reportLimiter.record(req);

      await notifyAdmins({
        title: "Another report of the same emergency",
        message: `${master.trackingId} now has ${master.reportCount} reports (priority ${master.priority.score})`,
        type: "alerts",
        priority: master.priority.level,
        data: { incidentId: master._id },
      });
      await broadcastIncident(master);
      return sendOk(res, { incident: publicIncident(master), merged: true }, "A similar emergency was already reported nearby. Your report was added to it.");
    }

    // ---- new emergency ----
    const priority = computePriority({ type, severity, district, createdAt: now });
    const incident = await Incident.create({
      trackingId: await uniqueTrackingId(),
      type,
      severity,
      description,
      location: { lat, lng, address: clean(b.address), district, upazila: clean(b.upazila) },
      reporter: req.user?._id,
      reporterName: name,
      reporterPhone: phone,
      photoUrl: mediaUrl(req, photo),
      videoUrl: mediaUrl(req, video),
      priority,
      status: "PRIORITIZED",
      statusHistory: [
        { status: "REPORTED", at: now, note: "Emergency report received" },
        { status: "PRIORITIZED", at: now, note: `Priority ${priority.score} (${priority.level})` },
      ],
    });
    reportLimiter.record(req);

    emitToRole("ADMIN", "incident:created", { incident });
    await notifyAdmins({
      title: `New ${priority.level} emergency`,
      message: `${incident.trackingId} · ${type.replace(/_/g, " ")} · ${incident.location.address || district || "Bangladesh"}`,
      type: "alerts",
      priority: priority.level,
      data: { incidentId: incident._id },
    });

    // start finding responders in the background; the citizen gets the answer immediately
    dispatchIncident(incident._id).catch((err) => console.error("dispatch failed:", err.message));

    sendOk(res, { incident }, "Emergency reported", 201);
  } catch (err) {
    removeUploads(req.files); // do not keep files of a rejected report
    throw err;
  }
});

// Public: anyone with a tracking id can see the status (no personal data).
export const trackIncident = asyncHandler(async (req, res) => {
  const incident = await Incident.findOne({ trackingId: String(req.params.trackingId).toUpperCase() }).select(
    "trackingId type severity status statusHistory priority.level reportCount location.district location.address createdAt"
  );
  if (!incident) throw new ApiError(404, "No emergency found with this tracking ID");
  sendOk(res, { incident });
});

export const myIncidents = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePage(req.query, 20);
  const filter = { $or: [{ reporter: req.user._id }, { "extraReports.reporter": req.user._id }] };
  if (req.query.status) filter.status = String(req.query.status).toUpperCase();
  const [rows, total] = await Promise.all([
    Incident.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Incident.countDocuments(filter),
  ]);
  sendOk(res, { items: rows.map((r) => forViewer(r, req.user)), total, page, limit });
});

// Admin list. ?sort=priority  ?status=OPEN|<STATUS>  ?type=  ?severity=
export const listIncidents = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePage(req.query, 20);
  const filter = {};
  const status = String(req.query.status || "").toUpperCase();
  if (status === "OPEN") filter.status = { $in: OPEN_STATUSES };
  else if (status) filter.status = status;
  if (req.query.type) filter.type = String(req.query.type).toUpperCase();
  if (req.query.severity) filter.severity = String(req.query.severity).toUpperCase();

  const sort = req.query.sort === "priority" ? { "priority.score": -1, createdAt: -1 } : { createdAt: -1 };
  const [items, total] = await Promise.all([
    Incident.find(filter).sort(sort).skip(skip).limit(limit).populate("reporter", "name phone"),
    Incident.countDocuments(filter),
  ]);
  sendOk(res, { items, total, page, limit });
});

export const getIncident = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id).populate("reporter", "name phone");
  if (!incident) throw new ApiError(404, "Incident not found");

  const isAdmin = req.user.role === "ADMIN";
  const isReporter =
    (incident.reporter && String(incident.reporter._id) === String(req.user._id)) ||
    incident.extraReports.some((r) => r.reporter && String(r.reporter) === String(req.user._id));
  const assignments = await Assignment.find({ incident: incident._id })
    .sort({ offeredAt: -1 })
    .populate("volunteer", "name phone");
  const isAssigned = assignments.some((a) => String(a.volunteer?._id) === String(req.user._id));
  if (!isAdmin && !isReporter && !isAssigned) throw new ApiError(403, "You cannot view this incident");

  sendOk(res, {
    incident: forViewer(incident, req.user),
    assignments: isAdmin || isReporter ? assignments : undefined,
  });
});

// Free up every live assignment of an incident.
async function releaseAssignments(incidentId, { offeredTo = "CANCELLED", activeTo = "CANCELLED", countCompleted = false }) {
  const live = await Assignment.find({ incident: incidentId, status: { $in: ["OFFERED", ...ACTIVE_ASSIGNMENT] } });
  for (const a of live) {
    const wasActive = ACTIVE_ASSIGNMENT.includes(a.status);
    a.status = wasActive ? activeTo : offeredTo;
    if (a.status === "COMPLETED") a.completedAt = new Date();
    await a.save();
    if (wasActive) await adjustActiveCount(a.volunteer, -1, countCompleted && a.status === "COMPLETED");
    emitAssignment(a);
  }
  return live;
}

export const cancelIncident = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) throw new ApiError(404, "Incident not found");

  const isAdmin = req.user.role === "ADMIN";
  const isReporter = incident.reporter && String(incident.reporter) === String(req.user._id);
  if (!isAdmin && !isReporter) throw new ApiError(403, "You cannot cancel this incident");
  if (!isOpen(incident)) throw new ApiError(400, `This incident is already ${incident.status.toLowerCase()}`);

  const reason = clean(req.body?.reason) || "Cancelled";
  const released = await releaseAssignments(incident._id, {});
  incident.cancelReason = reason;
  setStatus(incident, "CANCELLED", reason);
  await incident.save();

  await Promise.all(
    released.map((a) =>
      notifyUser(a.volunteer, { title: "Emergency cancelled", message: `${incident.trackingId} was cancelled. ${reason}`, type: "updates" })
    )
  );
  if (!isAdmin) {
    await notifyAdmins({ title: "Incident cancelled by citizen", message: incident.trackingId, type: "updates" });
  } else if (incident.reporter) {
    await notifyUser(incident.reporter, { title: "Your emergency was cancelled", message: `${incident.trackingId}: ${reason}`, type: "updates" });
  }

  await broadcastIncident(incident);
  sendOk(res, { incident }, "Incident cancelled");
});

// Admin: remove the current responders and search again.
export const rematchIncident = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) throw new ApiError(404, "Incident not found");
  if (!isOpen(incident)) throw new ApiError(400, "Only open incidents can be re-matched");

  const released = await releaseAssignments(incident._id, { offeredTo: "CANCELLED", activeTo: "REASSIGNED" });
  setStatus(incident, "PRIORITIZED", incident.dispatchApproved ? "Re-matching requested by admin" : "Approved by admin");
  incident.dispatchApproved = true;
  incident.dispatchAttempts = 0;
  await incident.save();

  await Promise.all(
    released.map((a) =>
      notifyUser(a.volunteer, { title: "Assignment changed", message: `${incident.trackingId} was re-assigned by admin.`, type: "updates" })
    )
  );
  const result = await dispatchIncident(incident._id);
  const fresh = await Incident.findById(incident._id);
  sendOk(res, { incident: fresh, offered: result.offered }, "Re-matching started");
});

// Admin: close the incident as resolved.
export const closeIncident = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) throw new ApiError(404, "Incident not found");
  if (!isOpen(incident)) throw new ApiError(400, "Incident is already closed");

  await releaseAssignments(incident._id, { offeredTo: "CANCELLED", activeTo: "COMPLETED", countCompleted: true });
  incident.resolvedAt = new Date();
  setStatus(incident, "RESOLVED", "Closed by admin");
  await incident.save();

  if (incident.reporter) {
    await notifyUser(incident.reporter, { title: "Emergency resolved", message: `${incident.trackingId} has been closed.`, type: "updates" });
  }
  await broadcastIncident(incident);
  sendOk(res, { incident }, "Incident closed");
});

// Admin: mark a report as false. The incident is cancelled and the reporter gets a strike;
// after REPORT_RULES.maxFalseReports strikes the phone number (and account) is blocked.
export const markFalseReport = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) throw new ApiError(404, "Incident not found");
  if (incident.falseReport) throw new ApiError(400, "This report is already marked as false");

  const wasOpen = isOpen(incident);
  const released = wasOpen ? await releaseAssignments(incident._id, {}) : [];

  incident.falseReport = true;
  incident.markedFalseAt = new Date();
  incident.markedFalseBy = req.user._id;
  incident.cancelReason = "False report";
  if (wasOpen) setStatus(incident, "CANCELLED", "Marked as a false report by admin");
  await incident.save();

  let strikes = 0;
  let blocked = false;
  const phone = normalizeBdPhone(incident.reporterPhone);
  if (phone) {
    const rec = await ReporterStrike.findOneAndUpdate(
      { phone },
      { $inc: { strikes: 1 }, $set: { lastAt: new Date() } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    strikes = rec.strikes;
    if (strikes >= REPORT_RULES.maxFalseReports) {
      rec.blocked = true;
      await rec.save();
      blocked = true;
      await User.updateOne({ phone }, { $set: { isActive: false } });
    }
  }

  if (incident.reporter) {
    await notifyUser(incident.reporter, {
      title: "Your report was marked as false",
      message: blocked
        ? `${incident.trackingId} was a false report. Your account has been blocked after ${strikes} false reports.`
        : `${incident.trackingId} was a false report (${strikes}/${REPORT_RULES.maxFalseReports}). Repeated false reports lead to a block.`,
      type: "system",
    });
  }
  await Promise.all(
    released.map((a) =>
      notifyUser(a.volunteer, { title: "Emergency cancelled", message: `${incident.trackingId} was marked as a false report.`, type: "updates" })
    )
  );

  await broadcastIncident(incident);
  sendOk(res, { incident, strikes, blocked }, blocked ? "Marked as false. The reporter is now blocked." : "Marked as false report");
});