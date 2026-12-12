import mongoose from "mongoose";

// Single document (key = "main") holding the public homepage content.
const siteContentSchema = new mongoose.Schema(
  {
    key: { type: String, default: "main", unique: true },
    heroMedia: [mongoose.Schema.Types.Mixed],
    posts: [mongoose.Schema.Types.Mixed],
  },
  { timestamps: true }
);

export default mongoose.model("SiteContent", siteContentSchema);