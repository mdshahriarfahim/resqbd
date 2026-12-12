import { getIO } from "../sockets/socket.js";

// Safe even before the socket server starts (seed script, tests): it just does nothing.
export const emitToUser = (userId, event, payload) => getIO()?.to(`user:${userId}`).emit(event, payload);
export const emitToRole = (role, event, payload) => getIO()?.to(`role:${role}`).emit(event, payload);