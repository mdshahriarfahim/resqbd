import mongoose from "mongoose";

// A place that can help (fire station, hospital, shelter...). Shown on the safety page map.
const stationSchema = new mongoose.Schema(
  {
    // guide key ("fire", "flood", ...) or "all"
    category: { type: String, required: true, lowercase: true, trim: true, index: true },
    // "station" = a place with responders (fire station...), "water" = hydrant / pond / reservoir
    kind: { type: String, enum: ["station", "water"], default: "station" },
    name: { type: String, required: true, trim: true },
    nameBn: { type: String, trim: true },
    phone: { type: String, trim: true },
    address: { type: String, trim: true },
    district: { type: String, trim: true },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model("Station", stationSchema);