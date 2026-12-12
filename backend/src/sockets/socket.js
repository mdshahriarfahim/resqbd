import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { isOriginAllowed } from "../config/cors.js";

let io = null;

export function initSocket(server) {
  io = new Server(server, {
    cors: { origin: (origin, cb) => cb(null, isOriginAllowed(origin)), credentials: true },
  });

  // The frontend connects with { auth: { token } }
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error("Unauthorized"));
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(payload.id).select("role isActive");
      if (!user || !user.isActive) return next(new Error("Unauthorized"));
      socket.data.user = user;
      next();
    } catch {
      next(new Error("Unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    const u = socket.data.user;
    socket.join(`user:${u._id}`);
    socket.join(`role:${u.role}`);
  });

  return io;
}

export const getIO = () => io;