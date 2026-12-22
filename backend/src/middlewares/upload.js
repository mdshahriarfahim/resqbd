import multer from "multer";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { fileURLToPath } from "url";
import { ApiError } from "../utils/ApiError.js";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "uploads");

// The saved extension comes from this list, never from the uploaded file's name
const TYPES = {
  "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "image/gif": ".gif",
  "image/heic": ".heic", "image/heif": ".heif",
  "video/mp4": ".mp4", "video/webm": ".webm", "video/quicktime": ".mov", "video/3gpp": ".3gp",
  "application/pdf": ".pdf",
};

const storageFor = (folder) => {
  const dir = path.join(root, folder);
  fs.mkdirSync(dir, { recursive: true });
  return multer.diskStorage({
    destination: (req, file, cb) => cb(null, dir),
    filename: (req, file, cb) =>
      cb(null, `${Date.now()}-${crypto.randomBytes(4).toString("hex")}${TYPES[file.mimetype]}`),
  });
};

// Homepage hero media (admin)
export const siteUpload = multer({
  storage: storageFor("site"),
  limits: { fileSize: 30 * 1024 * 1024 },
    fileFilter: (req, file, cb) =>
    TYPES[file.mimetype]
      ? cb(null, true)
      : cb(new ApiError(400, "Only image, video or PDF files are allowed")),
});

// Emergency report: one live photo (field "photo") and one short video (field "video")
export const incidentUpload = multer({
  storage: storageFor("incidents"),
  limits: { fileSize: 25 * 1024 * 1024, files: 2 },
  fileFilter: (req, file, cb) => {
    const ok = Boolean(TYPES[file.mimetype]) && (
      (file.fieldname === "photo" && file.mimetype.startsWith("image/")) ||
      (file.fieldname === "video" && file.mimetype.startsWith("video/")));
    cb(ok ? null : new ApiError(400, "Only a photo (image) and a short video are allowed"), ok);
  },
}).fields([
  { name: "photo", maxCount: 1 },
  { name: "video", maxCount: 1 },
]);