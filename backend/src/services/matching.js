import Incident from "../models/Incident.js";
import Assignment, { ACTIVE_ASSIGNMENT } from "../models/Assignment.js";
import VolunteerProfile from "../models/VolunteerProfile.js";
import { SCORING, SKILL_KEYWORDS } from "../config/scoring.js";
import { haversineKm, round1 } from "../utils/geo.js";
import { sameArea, closestTier } from "../utils/area.js";
import { notifyUser, notifyAdmins } from "./notify.js";
import { broadcastIncident, emitAssignment, setStatus } from "./incidentService.js";

// Volunteers who already had this incident (and should not get it again).
const EXCLUDE_STATUSES = ["OFFERED", ...ACTIVE_ASSIGNMENT, "COMPLETED", "DECLINED", "REASSIGNED"];

export function scoreVolunteer(profile, incident) {
  const w = SCORING.matching.weights;
  const max = SCORING.matching.maxDistanceKm;
  const loc = profile.currentLocation;

  let distanceKm = null;
  if (loc && Number.isFinite(loc.lat) && Number.isFinite(loc.lng)) {
    distanceKm = haversineKm(incident.location.lat, incident.location.lng, loc.lat, loc.lng);
    if (distanceKm > max) return null; // too far away
  } else if (!sameArea(profile.district, incident.location.district)) {
    return null; // no GPS and not even in the same district
  }

  const distance = distanceKm === null ? w.distance * 0.2 : w.distance * Math.max(0, 1 - distanceKm / max);

  const keywords = SKILL_KEYWORDS[incident.type] || [];
  const skills = (profile.skills || []).map((s) => s.toLowerCase());
  const hasSkill = keywords.some((k) => skills.some((s) => s.includes(k)));
  const skill = keywords.length === 0 ? w.skill * 0.5 : hasSkill ? w.skill : 0;

  const area = sameArea(profile.district, incident.location.district) ? w.area : 0;
  const maxActive = profile.maxActiveAssignments || 1;
  const workload = w.workload * Math.max(0, 1 - (profile.activeAssignmentCount || 0) / maxActive);

  const total = round1(distance + skill + area + workload);
  return {
    distanceKm: distanceKm === null ? undefined : round1(distanceKm),
    matchScore: total,
    matchBreakdown: {
      distance: { points: round1(distance), maxPoints: w.distance },
      skill: { points: round1(skill), maxPoints: w.skill },
      area: { points: round1(area), maxPoints: w.area },
      workload: { points: round1(workload), maxPoints: w.workload },
    },
  };
}

// Finds the best verified & available volunteers and sends them an offer.
export async function dispatchIncident(incidentId) {
  const incident = await Incident.findById(incidentId);
  if (!incident || !incident.dispatchApproved || !["PRIORITIZED", "MATCHING"].includes(incident.status)) return { offered: 0 };

  const now = new Date();
  const live = await Assignment.countDocuments({
    incident: incident._id,
    $or: [{ status: { $in: ACTIVE_ASSIGNMENT } }, { status: "OFFERED", expiresAt: { $gt: now } }],
  });
  if (live > 0) return { offered: 0, skipped: true };

  const excluded = await Assignment.distinct("volunteer", {
    incident: incident._id,
    status: { $in: EXCLUDE_STATUSES },
  });

  const profiles = await VolunteerProfile.find({
    isVerified: true,
    isAvailable: true,
    user: { $nin: excluded },
  }).populate({ path: "user", select: "name phone isActive" });

  const candidates = profiles
    .filter((p) => p.user?.isActive && (p.activeAssignmentCount || 0) < (p.maxActiveAssignments || 1))
    .map((p) => ({ profile: p, score: scoreVolunteer(p, incident) }))
    .filter((x) => x.score);

  const ranked = closestTier(candidates, incident.location)
    .sort((a, b) => b.score.matchScore - a.score.matchScore)
    .slice(0, SCORING.matching.offersPerIncident);

  incident.dispatchAttempts = (incident.dispatchAttempts || 0) + 1;
  incident.lastDispatchAt = now;
  setStatus(incident, "MATCHING", ranked.length ? `${ranked.length} responder(s) notified` : "Searching for responders");
  await incident.save();

  if (ranked.length === 0) {
    if (incident.dispatchAttempts === 1) {
      await notifyAdmins({
        title: "No responder matched",
        message: `${incident.trackingId} (${incident.type}) has no available verified responder nearby. The system will keep retrying.`,
        type: "alerts",
        priority: incident.priority?.level,
        data: { incidentId: incident._id },
      });
    }
    await broadcastIncident(incident);
    return { offered: 0 };
  }

  const expiresAt = new Date(now.getTime() + SCORING.matching.offerTimeoutSeconds * 1000);
  for (const { profile, score } of ranked) {
    const assignment = await Assignment.create({
      incident: incident._id,
      volunteer: profile.user._id,
      status: "OFFERED",
      offeredAt: now,
      expiresAt,
      ...score,
    });
    emitAssignment(assignment);
    await notifyUser(profile.user._id, {
      title: `Emergency nearby: ${incident.type.replace(/_/g, " ")}`,
      message: `${incident.trackingId} · ${incident.location.address || incident.location.district || "Bangladesh"}${
        score.distanceKm !== undefined ? ` · ${score.distanceKm} km away` : ""
      }. Please accept or decline.`,
      type: "alerts",
      priority: incident.priority?.level,
      data: { incidentId: incident._id, assignmentId: assignment._id },
    });
  }

  await broadcastIncident(incident);
  return { offered: ranked.length };
}