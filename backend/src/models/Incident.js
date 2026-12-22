import mongoose from "mongoose";
import { INCIDENT_TYPES, SEVERITIES } from "../config/scoring.js";

export const INCIDENT_STATUSES = [
  "REPORTED", "PRIORITIZED", "MATCHING", "ASSIGNED", "EN_ROUTE", "ON_SCENE", "RESOLVED", "CANCELLED",
];

const historySchema = new mongoose.Schema(
  { status: String, at: { type: Date, default: Date.now }, note: String },
  { _id: false }
);

const extraReportSchema = new mongoose.Schema(
  {
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    reporterName: String,
    reporterPhone: String,
    description: String,
    photoUrl: String,
    videoUrl: String,
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const incidentSchema = new mongoose.Schema(
  {
    trackingId: { type: String, required: true, unique: true },
    type: { type: String, enum: INCIDENT_TYPES, required: true },
    severity: { type: String, enum: SEVERITIES, required: true },
    description: { type: String, required: true, trim: true, maxlength: 1000 },
    status: { type: String, enum: INCIDENT_STATUSES, default: "REPORTED", index: true },
    location: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
      address: { type: String, trim: true },
      district: { type: String, trim: true },
      upazila: { type: String, trim: true },
    },
    priority: {
      score: { type: Number, default: 0 },
      level: { type: String, default: "LOW" },
      breakdown: { type: mongoose.Schema.Types.Mixed },
      explanation: String,
    },
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
    reporterName: { type: String, trim: true },
    reporterPhone: { type: String, trim: true },
    photoUrl: String,
    videoUrl: String,
    // how many different people reported this same emergency (duplicates are merged)
    reportCount: { type: Number, default: 1 },
    extraReports: [extraReportSchema],
    falseReport: { type: Boolean, default: false },
    markedFalseAt: Date,
    markedFalseBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    statusHistory: [historySchema],
    // volunteers get the report only after an admin approves it
    dispatchApproved: { type: Boolean, default: false },
    dispatchAttempts: { type: Number, default: 0 },
    lastDispatchAt: Date,
    resolvedAt: Date,
    cancelReason: String,
  },
  { timestamps: true }
);

incidentSchema.index({ "priority.score": -1, createdAt: -1 });

export default mongoose.model("Incident", incidentSchema);