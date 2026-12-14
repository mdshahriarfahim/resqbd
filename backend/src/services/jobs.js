import Incident from "../models/Incident.js";
import Assignment, { ACTIVE_ASSIGNMENT } from "../models/Assignment.js";
import { dispatchIncident } from "./matching.js";
import { emitAssignment, OPEN_STATUSES } from "./incidentService.js";
import { computePriority } from "./priority.js";
import { emitToRole } from "./realtime.js";

let running = false;
let lastPriorityRefresh = 0;

async function tick() {
  if (running) return;
  running = true;
  try {
    const now = new Date();

    // 1) Offers nobody answered in time -> EXPIRED
    const stale = await Assignment.find({ status: "OFFERED", expiresAt: { $lt: now } });
    for (const a of stale) {
      a.status = "EXPIRED";
      await a.save();
      emitAssignment(a);
    }

    // 2) Incidents still waiting for a responder -> try again (every 60s, max 30 tries)
    const waiting = await Incident.find({
      status: { $in: ["PRIORITIZED", "MATCHING"] },
      dispatchAttempts: { $lt: 30 },
      $or: [{ lastDispatchAt: { $exists: false } }, { lastDispatchAt: { $lt: new Date(Date.now() - 60 * 1000) } }],
    }).select("_id");
    for (const inc of waiting) {
      const live = await Assignment.countDocuments({
        incident: inc._id,
        $or: [{ status: { $in: ACTIVE_ASSIGNMENT } }, { status: "OFFERED", expiresAt: { $gt: now } }],
      });
      if (!live) await dispatchIncident(inc._id);
    }

    // 3) Waiting time raises the priority: refresh scores of open incidents once a minute
    if (Date.now() - lastPriorityRefresh > 60 * 1000) {
      lastPriorityRefresh = Date.now();
      const open = await Incident.find({ status: { $in: OPEN_STATUSES } });
      let changed = false;
      for (const inc of open) {
        const p = computePriority({
          type: inc.type,
          severity: inc.severity,
          district: inc.location?.district,

          createdAt: inc.createdAt,
          reportCount: inc.reportCount,
        });
        
        if (p.score !== inc.priority?.score) {
          inc.priority = p;
          await inc.save();
          changed = true;
        }
      }
      if (changed) emitToRole("ADMIN", "incident:updated", { refreshed: true });
    }
  } catch (err) {
    console.error("[jobs] error:", err.message);
  } finally {
    running = false;
  }
}

export function startJobs() {
  setInterval(tick, 15 * 1000);
  console.log("Background jobs started (offer expiry, re-dispatch, priority refresh)");
}