// All scoring numbers live here. The admin "Scoring" page shows this object as-is.
export const INCIDENT_TYPES = [
  "FIRE", "FLOOD", "ROAD_ACCIDENT", "MEDICAL", "CYCLONE", "BUILDING_COLLAPSE", "MISSING_PERSON", "OTHER",
];
export const SEVERITIES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];

export const SCORING = {
  priority: {
    incidentType: {
      max: 30,
      points: {
        BUILDING_COLLAPSE: 30, FIRE: 28, CYCLONE: 26, MEDICAL: 25, FLOOD: 24,
        MISSING_PERSON: 22, ROAD_ACCIDENT: 20, OTHER: 10,
      },
    },
    severity: { max: 40, points: { CRITICAL: 40, HIGH: 30, MEDIUM: 18, LOW: 8 } },
    elapsedTime: { max: 15, pointsPerMinute: 0.5 },
    populationDensity: {
      max: 15,
      // must stay sorted from highest minDensity to lowest
      bands: [
        { minDensity: 5000, points: 15 },
        { minDensity: 2000, points: 11 },
        { minDensity: 1000, points: 7 },
        { minDensity: 0, points: 3 },
      ],
    },
    levels: { CRITICAL: 75, HIGH: 55, MEDIUM: 35 },
  },
  matching: {
    maxDistanceKm: 50,
    offersPerIncident: 3,
    offerTimeoutSeconds: Number(process.env.OFFER_TIMEOUT_SECONDS) || 300,
    weights: { distance: 60, skill: 25, area: 10, workload: 5 },
  },
};

// Which volunteer skills (lowercase keywords) suit which emergency type.
export const SKILL_KEYWORDS = {
  FIRE: ["fire"],
  FLOOD: ["boat", "flood"],
  MEDICAL: ["first aid", "ambulance"],
  ROAD_ACCIDENT: ["ambulance", "first aid"],
  CYCLONE: ["boat", "flood", "first aid"],
  BUILDING_COLLAPSE: ["fire", "rescue", "first aid"],
  MISSING_PERSON: ["search", "missing"],
  OTHER: [],
};

// ---- Anti-spam / report rules ----
// Roughly the bounding box of Bangladesh. Reports outside it are rejected.
export const BANGLADESH_BOUNDS = { minLat: 20.5, maxLat: 26.7, minLng: 87.9, maxLng: 92.8 };

export const REPORT_RULES = {
  // max reports per hour from one IP (guests) or one account (logged-in users)
  maxPerHour: Number(process.env.REPORT_LIMIT_PER_HOUR) || 5,
  // admin "false report" strikes before the phone number / account is blocked
  maxFalseReports: 3,
};

// Same type + close by + recent = one emergency reported by many people.
export const DUPLICATE_RULES = {
  radiusMeters: 200,
  windowMinutes: 30,
  pointsPerExtraReport: 2,
  maxPoints: 10,
};