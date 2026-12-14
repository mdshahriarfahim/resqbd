import Assignment, { ACTIVE_ASSIGNMENT } from "../models/Assignment.js";
import Incident from "../models/Incident.js";
import VolunteerProfile from "../models/VolunteerProfile.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendOk } from "../utils/response.js";
import { parsePage } from "../utils/pagination.js";
import { dispatchIncident } from "../services/matching.js";
import { notifyAdmins, notifyUser } from "../services/notify.js";
import { setStatus, broadcastIncident, emitAssignment, adjustActiveCount } from "../services/incidentService.js";

// Volunteers must not see the citizen's contact details until they accept.
const shape = (a) => {
  const o = a.toObject();
  if (o.status === "OFFERED" && o.incident && typeof o.incident === "object") {
    delete o.incident.reporter;
    delete o.incident.reporterName;
    delete o.incident.reporterPhone;
  }
  return o;
};

export const myAssignments = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePage(req.query, 20);

  // lazily expire old offers so the list is always correct
  await Assignment.updateMany(
    { volunteer: req.user._id, status: "OFFERED", expiresAt: { $lt: new Date() } },
    { $set: { status: "EXPIRED" } }
  );

  const filter = { volunteer: req.user._id };
  if (req.query.status) filter.status = String(req.query.status).toUpperCase();
  const [rows, total] = await Promise.all([
    Assignment.find(filter).sort({ offeredAt: -1 }).skip(skip).limit(limit).populate("incident"),
    Assignment.countDocuments(filter),
  ]);
  sendOk(res, { items: rows.map(shape), total, page, limit });
});

export const acceptAssignment = asyncHandler(async (req, res) => {
  const now = new Date();
  const own = await Assignment.findOne({ _id: req.params.id, volunteer: req.user._id });
  if (!own) throw new ApiError(404, "Assignment not found");

  const profile = await VolunteerProfile.findOne({ user: req.user._id });
  if (!profile) throw new ApiError(403, "Volunteer profile not found");
  if (profile.activeAssignmentCount >= (profile.maxActiveAssignments || 1)) {
    throw new ApiError(409, "You already have an active assignment. Finish it first.");
  }

  // atomic: only one accept can win
  const a = await Assignment.findOneAndUpdate(
    { _id: own._id, status: "OFFERED", expiresAt: { $gt: now } },
    { $set: { status: "ACCEPTED", acceptedAt: now } },
    { new: true }
  );
  if (!a) {
    throw new ApiError(409, own.status === "OFFERED" ? "This offer has expired" : `This offer is already ${own.status.toLowerCase()}`);
  }

  const incident = await Incident.findOneAndUpdate(
    { _id: a.incident, status: { $in: ["PRIORITIZED", "MATCHING"] } },
    {
      $set: { status: "ASSIGNED" },
      $push: { statusHistory: { status: "ASSIGNED", at: now, note: `Accepted by ${req.user.name}` } },
    },
    { new: true }
  );
  if (!incident) {
    a.status = "CANCELLED";
    await a.save();
    throw new ApiError(409, "This emergency was already taken by another team or closed");
  }

  await adjustActiveCount(req.user._id, 1);

  // withdraw the same offer from the other volunteers
  const others = await Assignment.find({ incident: incident._id, status: "OFFERED", _id: { $ne: a._id } });
  for (const o of others) {
    o.status = "CANCELLED";
    await o.save();
    emitAssignment(o);
  }

  emitAssignment(a);
  await Promise.all([
    incident.reporter &&
      notifyUser(incident.reporter, {
        title: "A response team is on the way",
        message: `${req.user.name} accepted your emergency ${incident.trackingId}.`,
        type: "updates",
      }),
    notifyAdmins({ title: "Responder accepted", message: `${req.user.name} accepted ${incident.trackingId}`, type: "updates" }),
  ]);
  await broadcastIncident(incident);

  const full = await Assignment.findById(a._id).populate("incident");
  sendOk(res, { assignment: full }, "Assignment accepted");
});

export const declineAssignment = asyncHandler(async (req, res) => {
  const a = await Assignment.findOneAndUpdate(
    { _id: req.params.id, volunteer: req.user._id, status: "OFFERED" },
    { $set: { status: "DECLINED", declinedAt: new Date() } },
    { new: true }
  );
  if (!a) throw new ApiError(404, "Offer not found or already answered");
  emitAssignment(a);

  // nobody else holding an offer? search for the next responders
  const stillLive = await Assignment.countDocuments({
    incident: a.incident,
    $or: [{ status: { $in: ACTIVE_ASSIGNMENT } }, { status: "OFFERED", expiresAt: { $gt: new Date() } }],
  });
  if (!stillLive) dispatchIncident(a.incident).catch((e) => console.error("re-dispatch failed:", e.message));

  sendOk(res, { assignment: a }, "Offer declined");
});

const NEXT = { ACCEPTED: ["EN_ROUTE"], EN_ROUTE: ["ON_SCENE"], ON_SCENE: ["COMPLETED"] };
const INCIDENT_STATUS = { EN_ROUTE: "EN_ROUTE", ON_SCENE: "ON_SCENE", COMPLETED: "RESOLVED" };
const TIME_FIELD = { EN_ROUTE: "enRouteAt", ON_SCENE: "onSceneAt", COMPLETED: "completedAt" };
const MESSAGE = {
  EN_ROUTE: "Responders are on the way",
  ON_SCENE: "Responders have reached the scene",
  COMPLETED: "Your emergency has been resolved",
};

export const updateAssignmentStatus = asyncHandler(async (req, res) => {
  const next = String(req.body?.status || "").toUpperCase();
  const a = await Assignment.findOne({ _id: req.params.id, volunteer: req.user._id });
  if (!a) throw new ApiError(404, "Assignment not found");
  if (!(NEXT[a.status] || []).includes(next)) {
    throw new ApiError(400, `Cannot change status from ${a.status} to ${next || "(empty)"}`);
  }

  a.status = next;
  a[TIME_FIELD[next]] = new Date();
  await a.save();

  const incident = await Incident.findById(a.incident);
  if (incident) {
    setStatus(incident, INCIDENT_STATUS[next], `${req.user.name}: ${next.replace("_", " ").toLowerCase()}`);
    if (next === "COMPLETED") incident.resolvedAt = new Date();
    await incident.save();
    if (incident.reporter) {
      await notifyUser(incident.reporter, { title: MESSAGE[next], message: incident.trackingId, type: "updates" });
    }
    if (next === "COMPLETED") {
      await notifyAdmins({ title: "Incident resolved", message: `${incident.trackingId} completed by ${req.user.name}`, type: "updates" });
    }
    await broadcastIncident(incident);
  }

  if (next === "COMPLETED") await adjustActiveCount(req.user._id, -1, true);
  emitAssignment(a);

  const full = await Assignment.findById(a._id).populate("incident");
  sendOk(res, { assignment: full }, "Status updated");
});