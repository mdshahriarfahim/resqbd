// // Usage:  npm run seed          (adds demo data, safe to run again)
// //         npm run seed:reset    (wipes the database first)
// import "dotenv/config";
// import mongoose from "mongoose";
// import { connectDB } from "./config/db.js";
// import User from "./models/User.js";
// import VolunteerProfile from "./models/VolunteerProfile.js";
// import Incident from "./models/Incident.js";
// import Assignment from "./models/Assignment.js";
// import Notification from "./models/Notification.js";
// import SiteContent from "./models/SiteContent.js";
// import { computePriority } from "./services/priority.js";
// import { uniqueTrackingId } from "./utils/tracking.js";

// const reset = process.argv.includes("--reset");
// await connectDB();

// if (reset) {
//   await Promise.all([User, VolunteerProfile, Incident, Assignment, Notification, SiteContent].map((m) => m.deleteMany({})));
//   console.log("Database cleared.");
// }

// const upsertUser = async ({ name, phone, email, role, password }) => {
//   let user = await User.findOne({ phone });
//   if (!user) user = await User.create({ name, phone, email, role, passwordHash: await User.hashPassword(password) });
//   return user;
// };

// const admin = await upsertUser({ name: "ResQBD Admin", phone: "01700000000", email: "admin@resqbd.test", role: "ADMIN", password: "Admin@12345" });
// const citizen = await upsertUser({ name: "Demo Citizen", phone: "01810000001", email: "citizen@resqbd.test", role: "CITIZEN", password: "Citizen@123" });

// const volunteers = [
//   { name: "Savar Youth Rescue Team", phone: "01710000001", email: "volunteer@resqbd.test", password: "Volunteer@123", district: "Dhaka", upazila: "Savar", lat: 23.8583, lng: 90.2667, skills: ["First aid", "Fire & rescue"] },
//   { name: "Mirpur Flood Response", phone: "01710000002", password: "Volunteer@123", district: "Dhaka", upazila: "Mirpur", lat: 23.8223, lng: 90.3654, skills: ["Boat / flood rescue", "First aid"] },
//   { name: "Uttara Ambulance Support", phone: "01710000003", password: "Volunteer@123", district: "Dhaka", upazila: "Uttara", lat: 23.8759, lng: 90.3795, skills: ["Ambulance support", "First aid"] },
//   { name: "Dhanmondi Search Team", phone: "01710000004", password: "Volunteer@123", district: "Dhaka", upazila: "Dhanmondi", lat: 23.7461, lng: 90.376, skills: ["Search & missing person"] },
//   { name: "Gazipur Fire Volunteers", phone: "01710000005", password: "Volunteer@123", district: "Gazipur", upazila: "Tongi", lat: 23.89, lng: 90.4, skills: ["Fire & rescue"] },
// ];

// for (const v of volunteers) {
//   const user = await upsertUser({ name: v.name, phone: v.phone, email: v.email, role: "VOLUNTEER", password: v.password });
//   await VolunteerProfile.findOneAndUpdate(
//     { user: user._id },
//     {
//       $set: {
//         organizationName: v.name, coordinatorName: v.name.split(" ")[0], district: v.district, upazila: v.upazila,
//         teamSize: "10-20", skills: v.skills, isVerified: true, isAvailable: true,
//         currentLocation: { lat: v.lat, lng: v.lng, updatedAt: new Date() },
//       },
//     },
//     { upsert: true, new: true, setDefaultsOnInsert: true }
//   );
// }

// if ((await Incident.countDocuments()) === 0) {
//   const samples = [
//     { type: "FIRE", severity: "CRITICAL", description: "Fire in a garment factory, people trapped on the second floor.", lat: 23.7925, lng: 90.4078, district: "Dhaka", address: "Gulshan, Dhaka" },
//     { type: "ROAD_ACCIDENT", severity: "HIGH", description: "Bus and truck collision, several injured.", lat: 23.8103, lng: 90.3563, district: "Dhaka", address: "Mirpur Road, Dhaka" },
//     { type: "FLOOD", severity: "MEDIUM", description: "Water entering homes, elderly people need help to move.", lat: 24.9, lng: 91.87, district: "Sylhet", address: "Sylhet Sadar" },
//   ];
//   for (const s of samples) {
//     const now = new Date();
//     const priority = computePriority({ type: s.type, severity: s.severity, district: s.district, createdAt: now });
//     await Incident.create({
//       trackingId: await uniqueTrackingId(), type: s.type, severity: s.severity, description: s.description,
//       location: { lat: s.lat, lng: s.lng, address: s.address, district: s.district },
//       reporter: citizen._id, reporterName: citizen.name, reporterPhone: citizen.phone, priority, status: "PRIORITIZED",
//       statusHistory: [
//         { status: "REPORTED", at: now, note: "Emergency report received" },
//         { status: "PRIORITIZED", at: now, note: `Priority ${priority.score} (${priority.level})` },
//       ],
//     });
//   }
//   console.log("Sample incidents created.");
// }

// console.log("\nSeed finished. Demo logins:");
// console.log("  ADMIN      01700000000  /  Admin@12345");
// console.log("  CITIZEN    01810000001  /  Citizen@123");
// console.log("  VOLUNTEER  01710000001  /  Volunteer@123");
// console.log("  (other volunteers 01710000002 ... 01710000005 use Volunteer@123 as well)");
// console.log(`  admin id: ${admin._id}`);

// await mongoose.disconnect();