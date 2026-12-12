import Incident from "../models/Incident.js";
import Assignment, { ACTIVE_ASSIGNMENT } from "../models/Assignment.js";
import { INCIDENT_TYPES, SEVERITIES } from "../config/scoring.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendOk } from "../utils/response.js";
import { parsePage } from "../utils/pagination.js";
import { uniqueTrackingId } from "../utils/tracking.js";
import { computePriority } from "../services/priority.js";
import { dispatchIncident } from "../services/matching.js";
import { notifyAdmins, notifyUser } from "../services/notify.js";
import { emitToRole } from "../services/realtime.js";
import {
  OPEN_STATUSES, isOpen, setStatus, broadcastIncident, emitAssignment, adjustActiveCount,
} from "../services/incidentService.js";

const clean = (v) => (typeof v === "string" ? v.trim() : "");
const baseUrl = (req) => `${req.protocol}://${req.get("host")}`;

// Citizens may report without an account, so this route uses optionalAuth.
export const createIncident = asyncHandler(async (req, res) => {
  const b = req.body || {};
  const type = clean(b.type).toUpperCase();
  const severity = clean(b.severity).toUpperCase();
  const description = clean(b.description);
  const lat = Number(b.latitude ?? b.lat);
  const lng = Number(b.longitude ?? b.lng);

  if (!INCIDENT_TYPES.includes(type)) throw new ApiError(400, "Invalid emergency type");
  if (!SEVERITIES.includes(severity)) throw new ApiError(400, "Invalid severity");
  if (description.length < 5) throw new ApiError(400, "Please describe the emergency");
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    throw new ApiError(400, "A valid location is required");
  }

  const district = clean(b.district);
  const now = new Date();
  const priority = computePriority({ type, severity, district, createdAt: now });

  const incident = await Incident.create({
    trackingId: await uniqueTrackingId(),
    type,
    severity,
    description,
    location: { lat, lng, address: clean(b.address), district, upazila: clean(b.upazila) },
    reporter: req.user?._id,
    reporterName: clean(b.reporterName) || req.user?.name,
    reporterPhone: clean(b.reporterPhone) || req.user?.phone,
    photoUrl: req.file ? `${baseUrl(req)}/uploads/incidents/${req.file.filename}` : undefined,
    priority,
    status: "PRIORITIZED",
    statusHistory: [
      { status: "REPORTED", at: now, note: "Emergency report received" },
      { status: "PRIORITIZED", at: now, note: `Priority ${priority.score} (${priority.level})` },
    ],
  });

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
});

// Public: anyone with a tracking id can see the status (no personal data).
export const trackIncident = asyncHandler(async (req, res) => {
  const incident = await Incident.findOne({ trackingId: String(req.params.trackingId).toUpperCase() }).select(
    "trackingId type severity status statusHistory priority.level location.district location.address createdAt"
  );
  if (!incident) throw new ApiError(404, "No emergency found with this tracking ID");
  sendOk(res, { incident });
});

export const myIncidents = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePage(req.query, 20);
  const filter = { reporter: req.user._id };
  if (req.query.status) filter.status = String(req.query.status).toUpperCase();
  const [items, total] = await Promise.all([
    Incident.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Incident.countDocuments(filter),
  ]);
  sendOk(res, { items, total, page, limit });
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
  const isReporter = incident.reporter && String(incident.reporter._id) === String(req.user._id);
  const assignments = await Assignment.find({ incident: incident._id })
    .sort({ offeredAt: -1 })
    .populate("volunteer", "name phone");
  const isAssigned = assignments.some((a) => String(a.volunteer?._id) === String(req.user._id));
  if (!isAdmin && !isReporter && !isAssigned) throw new ApiError(403, "You cannot view this incident");

  sendOk(res, { incident, assignments: isAdmin || isReporter ? assignments : undefined });
});

// Free up every live assignment of an incident. `finalStatus` is what OFFERED/active ones become.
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
      notifyUser(a.volunteer, {
        title: "Emergency cancelled",
        message: `${incident.trackingId} was cancelled. ${reason}`,
        type: "updates",
      })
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
  setStatus(incident, "PRIORITIZED", "Re-matching requested by admin");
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