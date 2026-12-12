// APPROXIMATE people per km2 for some districts. These are rough placeholders for the
// priority score. Edit/extend them any time (key = lowercase district name).
const DISTRICT_DENSITY = {
  dhaka: 8000,
  narayanganj: 4000,
  gazipur: 2000,
  chattogram: 1600,
  cumilla: 1900,
  mymensingh: 1400,
  rajshahi: 1300,
  rangpur: 1200,
  bogura: 1600,
  sylhet: 1000,
  barishal: 900,
  khulna: 800,
};
const ALIASES = { chittagong: "chattogram", comilla: "cumilla", barisal: "barishal", bogra: "bogura" };
export const DEFAULT_DENSITY = 800;

export const densityFor = (district) => {
  const key = String(district || "").trim().toLowerCase();
  return DISTRICT_DENSITY[ALIASES[key] || key] ?? DEFAULT_DENSITY;
};