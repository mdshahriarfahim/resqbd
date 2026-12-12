import mongoose from "mongoose";

export const ASSIGNMENT_STATUSES = [
  "OFFERED", "ACCEPTED", "EN_ROUTE", "ON_SCENE", "COMPLETED",
  "DECLINED", "EXPIRED", "CANCELLED", "REASSIGNED",
];
export const ACTIVE_ASSIGNMENT = ["ACCEPTED", "EN_ROUTE", "ON_SCENE"];

const assignmentSchema = new mongoose.Schema(
  {
    incident: { type: mongoose.Schema.Types.ObjectId, ref: "Incident", required: true, index: true },
    // the volunteer's User _id
    volunteer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    status: { type: String, enum: ASSIGNMENT_STATUSES, default: "OFFERED", index: true },
    distanceKm: Number,
    matchScore: Number,
    matchBreakdown: mongoose.Schema.Types.Mixed,
    offeredAt: { type: Date, default: Date.now },
    expiresAt: Date,
    acceptedAt: Date,
    enRouteAt: Date,
    onSceneAt: Date,
    completedAt: Date,
    declinedAt: Date,
  },
  { timestamps: true }
);

export default mongoose.model("Assignment", assignmentSchema);