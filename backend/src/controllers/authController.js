import User from "../models/User.js";
import VolunteerProfile from "../models/VolunteerProfile.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendOk } from "../utils/response.js";
import { signToken } from "../utils/token.js";

const clean = (v) => (typeof v === "string" ? v.trim() : "");

export const register = asyncHandler(async (req, res) => {
  const b = req.body || {};
  const name = clean(b.name);
  const phone = clean(b.phone);
  const email = clean(b.email).toLowerCase() || undefined;
  const password = String(b.password || "");

  if (name.length < 2) throw new ApiError(400, "Name is required");
  if (!/^01\d{9}$/.test(phone)) throw new ApiError(400, "Enter a valid phone number (01XXXXXXXXX)");
  if (password.length < 6) throw new ApiError(400, "Password must be at least 6 characters");

  // Public sign-up can only create CITIZEN or VOLUNTEER. Admins are made by seed/admin only.
  const role = b.role === "VOLUNTEER" ? "VOLUNTEER" : "CITIZEN";

  if (await User.exists({ phone })) throw new ApiError(409, "This phone number is already registered");
  if (email && (await User.exists({ email }))) throw new ApiError(409, "This email is already registered");

  const user = await User.create({ name, phone, email, role, passwordHash: await User.hashPassword(password) });

  if (role === "VOLUNTEER") {
    try {
      await VolunteerProfile.create({
        user: user._id,
        organizationName: clean(b.organizationName),
        coordinatorName: clean(b.coordinatorName),
        district: clean(b.district),
        upazila: clean(b.upazila),
        union: clean(b.union),
        teamSize: clean(b.teamSize),
        skills: Array.isArray(b.skills) ? b.skills.map(clean).filter(Boolean) : [],
      });
    } catch (err) {
      await User.deleteOne({ _id: user._id });
      throw err;
    }
  }

  sendOk(res, { user }, "Registered successfully", 201);
});

export const login = asyncHandler(async (req, res) => {
  const b = req.body || {};
  // the frontend may send it as identifier / phone / email
  const identifier = clean(b.identifier || b.phone || b.email);
  const password = String(b.password || "");
  if (!identifier || !password) throw new ApiError(400, "Phone and password are required");

  const user = await User.findOne({ $or: [{ phone: identifier }, { email: identifier.toLowerCase() }] }).select(
    "+passwordHash"
  );
  if (!user || !(await user.checkPassword(password))) throw new ApiError(401, "Invalid phone or password");
  if (!user.isActive) throw new ApiError(403, "This account has been deactivated");
    if (user.role === "VOLUNTEER") {
    const profile = await VolunteerProfile.findOne({ user: user._id });
    if (!profile?.isVerified) {
      throw new ApiError(403, "Your team is awaiting admin approval. You can sign in once an admin verifies it.");
    }
  }

  sendOk(res, { user, token: signToken(user) }, "Signed in");
});

export const me = asyncHandler(async (req, res) => sendOk(res, { user: req.user }));