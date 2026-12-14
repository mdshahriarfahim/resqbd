import { ApiError } from "../utils/ApiError.js";

// Small in-memory limiter (no extra package). Resets when the server restarts.
// guard()  -> blocks the request when the limit is already reached
// record() -> call it after a report was really accepted
export function createLimiter({ windowMs, max, message, keyFn }) {
  const hits = new Map();

  const recent = (key) => {
    const now = Date.now();
    const list = (hits.get(key) || []).filter((t) => now - t < windowMs);
    if (list.length) hits.set(key, list);
    else hits.delete(key);
    return list;
  };

  setInterval(() => [...hits.keys()].forEach(recent), 10 * 60 * 1000).unref();

  return {
    guard(req, res, next) {
      const list = recent(keyFn(req));
      if (list.length >= max) {
        const minutes = Math.max(1, Math.ceil((windowMs - (Date.now() - list[0])) / 60000));
        return next(new ApiError(429, `${message} Please try again in about ${minutes} minute(s).`));
      }
      next();
    },
    record(req) {
      const key = keyFn(req);
      hits.set(key, [...recent(key), Date.now()]);
    },
  };
}