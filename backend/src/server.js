import "dotenv/config";
import http from "http";
import app from "./app.js";
import { connectDB } from "./config/db.js";
import { initSocket } from "./sockets/socket.js";
import { startJobs } from "./services/jobs.js";

const PORT = process.env.PORT || 5000;

if (!process.env.JWT_SECRET) {
  console.error("JWT_SECRET missing. Copy .env.example to .env and set JWT_SECRET.");
  process.exit(1);
}

await connectDB();

const server = http.createServer(app);
initSocket(server);
startJobs();

server.listen(PORT, () => {
  console.log(`ResQBD API running on http://localhost:${PORT}  (health: /api/health)`);
});