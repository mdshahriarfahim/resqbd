import multer from "multer";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { fileURLToPath } from "url";
import { ApiError } from "../utils/ApiError.js";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "uploads");

const storageFor = (folder) => {
  const dir = path.join(root, folder);
  fs.mkdirSync(dir, { recursive: true });
  return multer.diskStorage({
    destination: (req, file, cb) => cb(null, dir),
    filename: (req, file, cb) =>
      cb(null, `${Date.now()}-${crypto.randomBytes(4).toString("hex")}${path.extname(file.originalname).toLowerCase()}`),
  });
};

// Homepage hero media (admin)
export const siteUpload = multer({
  storage: storageFor("site"),
  limits: { fileSize: 30 * 1024 * 1024 },
    fileFilter: (req, file, cb) =>
    /^(image|video)\//.test(file.mimetype) || file.mimetype === "application/pdf"
      ? cb(null, true)
      : cb(new ApiError(400, "Only image, video or PDF files are allowed")),
});

// Emergency report: one live photo (field "photo") and one short video (field "video")
export const incidentUpload = multer({
  storage: storageFor("incidents"),
  limits: { fileSize: 25 * 1024 * 1024, files: 2 },
  fileFilter: (req, file, cb) => {
    const ok =
      (file.fieldname === "photo" && file.mimetype.startsWith("image/")) ||
      (file.fieldname === "video" && file.mimetype.startsWith("video/"));
    cb(ok ? null : new ApiError(400, "Only a photo (image) and a short video are allowed"), ok);
  },
}).fields([
  { name: "photo", maxCount: 1 },
  { name: "video", maxCount: 1 },
]);