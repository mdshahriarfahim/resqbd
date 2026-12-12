import { SCORING } from "../config/scoring.js";
import { densityFor } from "../config/density.js";
import { round1 } from "../utils/geo.js";

export const levelFor = (score) => {
  const l = SCORING.priority.levels;
  if (score >= l.CRITICAL) return "CRITICAL";
  if (score >= l.HIGH) return "HIGH";
  if (score >= l.MEDIUM) return "MEDIUM";
  return "LOW";
};

// Priority score (0-100) = incident type + severity + waiting time + population density
export function computePriority({ type, severity, district, createdAt = new Date() }, now = new Date()) {
  const cfg = SCORING.priority;

  const typePts = cfg.incidentType.points[type] ?? cfg.incidentType.points.OTHER;
  const sevPts = cfg.severity.points[severity] ?? 0;

  const minutes = Math.max(0, Math.floor((now - new Date(createdAt)) / 60000));
  const timePts = Math.min(cfg.elapsedTime.max, round1(minutes * cfg.elapsedTime.pointsPerMinute));

  const density = densityFor(district);
  const band = cfg.populationDensity.bands.find((b) => density >= b.minDensity);
  const densPts = band ? band.points : 0;

  const score = Math.min(100, Math.round(typePts + sevPts + timePts + densPts));
  const level = levelFor(score);

  const breakdown = {
    incidentType: { input: type, points: typePts, maxPoints: cfg.incidentType.max, reason: `${type} emergencies carry ${typePts} points` },
    severity: { input: severity, points: sevPts, maxPoints: cfg.severity.max, reason: `${severity} severity gives ${sevPts} points` },
    elapsedTime: { input: `${minutes} min`, points: timePts, maxPoints: cfg.elapsedTime.max, reason: `${cfg.elapsedTime.pointsPerMinute} points per waiting minute` },
    populationDensity: { input: `${density}/km²`, points: densPts, maxPoints: cfg.populationDensity.max, reason: `${district || "Unknown district"} density band` },
  };

  return {
    score,
    level,
    breakdown,
    explanation: `Priority ${score}/100 (${level}): ${type} + ${severity} severity, waiting ${minutes} min, density ${density}/km².`,
  };
}