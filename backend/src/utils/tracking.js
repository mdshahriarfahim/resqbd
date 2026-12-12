import Incident from "../models/Incident.js";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

// e.g. RQ-261211-7K3FQ
export const uniqueTrackingId = async () => {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  for (let i = 0; i < 10; i++) {
    let rand = "";
    for (let j = 0; j < 5; j++) rand += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
    const id = `RQ-${ymd}-${rand}`;
    if (!(await Incident.exists({ trackingId: id }))) return id;
  }
  return `RQ-${ymd}-${Date.now().toString(36).toUpperCase()}`;
};