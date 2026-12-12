import VolunteerProfile from "../models/VolunteerProfile.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendOk } from "../utils/response.js";
import { parsePage } from "../utils/pagination.js";
import { notifyUser } from "../services/notify.js";
import { emitToRole } from "../services/realtime.js";

const getOrCreateProfile = (userId) =>
  VolunteerProfile.findOneAndUpdate({ user: userId }, { $setOnInsert: { user: userId } }, { upsert: true, new: true });

export const getMyProfile = asyncHandler(async (req, res) => {
  const profile = await getOrCreateProfile(req.user._id);
  await profile.populate("user", "name phone email role isActive");
  sendOk(res, { profile });
});

export const setAvailability = asyncHandler(async (req, res) => {
  if (typeof req.body?.isAvailable !== "boolean") throw new ApiError(400, "isAvailable (true/false) is required");
  const profile = await VolunteerProfile.findOneAndUpdate(
    { user: req.user._id },
    { $set: { isAvailable: req.body.isAvailable } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
  emitToRole("ADMIN", "volunteer:updated", { userId: req.user._id });
  sendOk(res, { profile }, req.body.isAvailable ? "You are now available" : "You are now offline");
});

export const updateLocation = asyncHandler(async (req, res) => {
  const lat = Number(req.body?.latitude ?? req.body?.lat);
  const lng = Number(req.body?.longitude ?? req.body?.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    throw new ApiError(400, "Valid latitude and longitude are required");
  }
  const profile = await VolunteerProfile.findOneAndUpdate(
    { user: req.user._id },
    { $set: { currentLocation: { lat, lng, updatedAt: new Date() } } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
  emitToRole("ADMIN", "volunteer:updated", { userId: req.user._id });
  sendOk(res, { profile }, "Location updated");
});

// Admin: list all volunteer teams
export const listVolunteers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePage(req.query, 50);
  const filter = {};
  if (req.query.verified === "true") filter.isVerified = true;
  if (req.query.verified === "false") filter.isVerified = false;
  const [items, total] = await Promise.all([
    VolunteerProfile.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate("user", "name phone email isActive role"),
    VolunteerProfile.countDocuments(filter),
  ]);
  sendOk(res, { items, total, page, limit });
});

// Admin: verify a team (only verified teams receive emergency offers)
export const updateVolunteer = asyncHandler(async (req, res) => {
  const update = {};
  if (typeof req.body?.isVerified === "boolean") update.isVerified = req.body.isVerified;
  const max = Number(req.body?.maxActiveAssignments);
  if (Number.isInteger(max) && max >= 1 && max <= 10) update.maxActiveAssignments = max;
  if (!Object.keys(update).length) throw new ApiError(400, "Nothing to update");

  // the frontend sends the volunteer's USER id in the URL
  const profile = await VolunteerProfile.findOneAndUpdate({ user: req.params.userId }, { $set: update }, { new: true }).populate(
    "user",
    "name phone email isActive role"
  );
  if (!profile) throw new ApiError(404, "Volunteer not found");

  if (update.isVerified !== undefined) {
    await notifyUser(req.params.userId, {
      title: update.isVerified ? "Your team is verified" : "Verification removed",
      message: update.isVerified
        ? "You can now receive emergency offers. Switch to Available to start."
        : "Your team will not receive emergency offers until verified again.",
      type: "system",
    });
  }
  sendOk(res, { profile }, "Volunteer updated");
});