import mongoose from "mongoose";

const locationSchema = new mongoose.Schema(
  { lat: Number, lng: Number, updatedAt: { type: Date, default: Date.now } },
  { _id: false }
);

const volunteerProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    organizationName: { type: String, trim: true },
    coordinatorName: { type: String, trim: true },
    district: { type: String, trim: true },
    upazila: { type: String, trim: true },
    union: { type: String, trim: true },
    teamSize: { type: String, trim: true },
    skills: [{ type: String, trim: true }],
    isVerified: { type: Boolean, default: false },
    isAvailable: { type: Boolean, default: false },
    currentLocation: { type: locationSchema, default: undefined },
    activeAssignmentCount: { type: Number, default: 0, min: 0 },
    maxActiveAssignments: { type: Number, default: 1, min: 1 },
    totalCompleted: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model("VolunteerProfile", volunteerProfileSchema);