// Accepts 01XXXXXXXXX, +8801XXXXXXXXX, 8801XXXXXXXXX (spaces/dashes ok). Returns 01XXXXXXXXX or null.
export const normalizeBdPhone = (raw) => {
  let p = String(raw || "").replace(/[\s\-()]/g, "");
  if (p.startsWith("+880")) p = `0${p.slice(4)}`;
  else if (p.startsWith("880")) p = `0${p.slice(3)}`;
  return /^01[3-9]\d{8}$/.test(p) ? p : null;
};