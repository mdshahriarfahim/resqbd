// Upazila -> district dispatch order.
// "Bogura District", "bogra" and "Bogura" must all count as the same place.
export const areaKey = (value) =>
  String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+(district|zila|zilla|upazila|upazilla|thana)$/, "")
    .replace(/^bogra(?=\s|$)/, "bogura")
    .replace(/[\s-]+/g, "");

export const sameArea = (a, b) => Boolean(areaKey(a)) && areaKey(a) === areaKey(b);

// 1 = same upazila, 2 = same district, 3 = nearby but outside the district
export const areaTier = (profile, location) => {
  if (!sameArea(profile.district, location.district)) return 3;
  return sameArea(profile.upazila, location.upazila) ? 1 : 2;
};

// Keep only the closest tier that has someone. When they decline or time out they are
// excluded from the next round, so the offer moves on to the next tier by itself.
export const closestTier = (candidates, location) => {
  if (!candidates.length) return [];
  const best = Math.min(...candidates.map((c) => areaTier(c.profile, location)));
  return candidates.filter((c) => areaTier(c.profile, location) === best);
};