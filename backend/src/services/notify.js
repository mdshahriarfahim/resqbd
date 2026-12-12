import Notification from "../models/Notification.js";
import User from "../models/User.js";
import { emitToUser } from "./realtime.js";

export async function notifyUser(userId, { title, message, type = "updates", priority, data }) {
  if (!userId) return null;
  const notification = await Notification.create({ user: userId, title, message, type, priority, data });
  emitToUser(userId, "notification:new", { notification });
  return notification;
}

export async function notifyAdmins(payload) {
  const admins = await User.find({ role: "ADMIN", isActive: true }).select("_id");
  await Promise.all(admins.map((a) => notifyUser(a._id, payload)));
}