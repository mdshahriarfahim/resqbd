import multer from "multer";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { fileURLToPath } from "url";
import { ApiError } from "../utils/ApiError.js";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "uploads");

const makeUploader = (folder, allowed, maxMb) => {
  const dir = path.join(root, folder);
  fs.mkdirSync(dir, { recursive: true });
  return multer({
    storage: multer.diskStorage({
      destination: (req, file, cb) => cb(null, dir),
      filename: (req, file, cb) =>
        cb(null, `${Date.now()}-${crypto.randomBytes(4).toString("hex")}${path.extname(file.originalname).toLowerCase()}`),
    }),
    limits: { fileSize: maxMb * 1024 * 1024 },
    fileFilter: (req, file, cb) =>
      allowed.some((t) => file.mimetype.startsWith(t))
        ? cb(null, true)
        : cb(new ApiError(400, `Only ${allowed.join("/")} files are allowed`)),
  });
};

export const incidentUpload = makeUploader("incidents", ["image/"], 8);
export const siteUpload = makeUploader("site", ["image/", "video/"], 30);