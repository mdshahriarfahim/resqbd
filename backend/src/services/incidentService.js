import Assignment, { ACTIVE_ASSIGNMENT } from "../models/Assignment.js";
import VolunteerProfile from "../models/VolunteerProfile.js";
import { emitToRole, emitToUser } from "./realtime.js";

export const OPEN_STATUSES = ["REPORTED", "PRIORITIZED", "MATCHING", "ASSIGNED", "EN_ROUTE", "ON_SCENE"];
export const isOpen = (incident) => OPEN_STATUSES.includes(incident.status);

// Change the status and record it in the timeline (only when it really changes).
export function setStatus(incident, status, note) {
  if (incident.status === status) return;
  incident.status = status;
  incident.statusHistory.push({ status, at: new Date(), note });
}

// Tell admins, the reporter and every involved volunteer that an incident changed.
export async function broadcastIncident(incident) {
  const rows = await Assignment.find({
    incident: incident._id,
    status: { $in: ["OFFERED", ...ACTIVE_ASSIGNMENT] },
  }).select("volunteer");

  const ids = new Set(rows.map((r) => String(r.volunteer)));
  if (incident.reporter) ids.add(String(incident.reporter));

  const payload = {
    incident: {
      _id: incident._id,
      trackingId: incident.trackingId,
      status: incident.status,
      priority: incident.priority,
    },
  };
  emitToRole("ADMIN", "incident:updated", payload);
  ids.forEach((id) => emitToUser(id, "incident:updated", payload));
}

export const emitAssignment = (assignment) => {
  const payload = { assignment: { _id: assignment._id, status: assignment.status, incident: assignment.incident } };
  emitToUser(assignment.volunteer, "assignment:updated", payload);
  emitToRole("ADMIN", "assignment:updated", payload);
};

export const adjustActiveCount = (userId, delta, completed = false) =>
  VolunteerProfile.updateOne(
    { user: userId },
    { $inc: { activeAssignmentCount: delta, ...(completed ? { totalCompleted: 1 } : {}) } }
  );