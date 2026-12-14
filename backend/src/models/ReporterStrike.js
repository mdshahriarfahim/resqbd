import mongoose from "mongoose";

// Counts admin-confirmed false reports per phone number (works for guests too).
const reporterStrikeSchema = new mongoose.Schema(
  {
    phone: { type: String, required: true, unique: true },
    strikes: { type: Number, default: 0 },
    blocked: { type: Boolean, default: false },
    lastAt: Date,
  },
  { timestamps: true }
);

export default mongoose.model("ReporterStrike", reporterStrikeSchema);