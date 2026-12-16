import mongoose from "mongoose";

// One document per emergency category (key = "fire", "flood", "road_accident", ...).
// `content` holds the whole page (English + Bangla text, lists, video, numbers...).
// If no document exists yet, the API serves the built-in default (see data/safetyDefaults.js).
const safetyGuideSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, lowercase: true, trim: true },
    published: { type: Boolean, default: true },
    content: { type: mongoose.Schema.Types.Mixed, default: {} },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

export default mongoose.model("SafetyGuide", safetyGuideSchema);