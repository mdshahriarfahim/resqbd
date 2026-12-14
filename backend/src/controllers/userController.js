import User from "../models/User.js";
import ReporterStrike from "../models/ReporterStrike.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendOk } from "../utils/response.js";
import { parsePage } from "../utils/pagination.js";

export const listUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePage(req.query, 50);
  const filter = {};
  if (req.query.role) filter.role = String(req.query.role).toUpperCase();
  const [items, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);
  sendOk(res, { items, total, page, limit });
});

export const setUserStatus = asyncHandler(async (req, res) => {
  if (typeof req.body?.isActive !== "boolean") throw new ApiError(400, "isActive (true/false) is required");
  if (String(req.params.id) === String(req.user._id)) throw new ApiError(400, "You cannot deactivate your own account");
  const user = await User.findByIdAndUpdate(req.params.id, { $set: { isActive: req.body.isActive } }, { new: true });
  if (!user) throw new ApiError(404, "User not found");
  // re-activating a user also clears their false-report strikes
  if (user.isActive && user.phone) await ReporterStrike.deleteOne({ phone: user.phone });
  sendOk(res, { user }, user.isActive ? "User activated" : "User deactivated");
});