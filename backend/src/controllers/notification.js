import Notification from "../models/Notification.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendOk } from "../utils/response.js";
import { parsePage } from "../utils/pagination.js";

export const listNotifications = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePage(req.query, 20);
  const filter = { user: req.user._id };
  const [items, total, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ ...filter, isRead: false }),
  ]);
  sendOk(res, { items, total, unreadCount, page, limit });
});

export const markAllRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ user: req.user._id, isRead: false }, { $set: { isRead: true } });
  sendOk(res, {}, "All notifications marked as read");
});

export const markRead = asyncHandler(async (req, res) => {
  const n = await Notification.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, { $set: { isRead: true } }, { new: true });
  if (!n) throw new ApiError(404, "Notification not found");
  sendOk(res, { notification: n });
});