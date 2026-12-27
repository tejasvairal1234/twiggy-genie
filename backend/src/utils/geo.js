export const CITY_COORDINATES = {
  Bengaluru: { lat: 12.9716, lng: 77.5946 },
  Mumbai: { lat: 19.076, lng: 72.8777 },
  Delhi: { lat: 28.6139, lng: 77.209 },
  Hyderabad: { lat: 17.385, lng: 78.4867 },
  Pune: { lat: 18.5204, lng: 73.8567 },
  Chennai: { lat: 13.0827, lng: 80.2707 },
};

const toRad = (deg) => (deg * Math.PI) / 180;

export function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function getUserCoordinates(user) {
  if (typeof user?.lat === 'number' && typeof user?.lng === 'number') {
    return { lat: user.lat, lng: user.lng };
  }
  return CITY_COORDINATES[user?.city] ?? CITY_COORDINATES.Bengaluru;
}

export function estimateDeliveryEtaMinutes(restaurant, user, avgPrepMinutes = 18) {
  const userCoords = getUserCoordinates(user);
  const distKm = haversineKm(restaurant.lat, restaurant.lng, userCoords.lat, userCoords.lng);
  const travelMinutes = Math.max(6, Math.min(35, Math.round(distKm * 2.1)));
  return Math.round(avgPrepMinutes + travelMinutes);
}
