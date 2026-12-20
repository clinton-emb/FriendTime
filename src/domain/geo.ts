import type { Coordinates } from "./types";

const EARTH_RADIUS_MILES = 3958.8;
const MILES_PER_LAT_DEGREE = 69;

export function distanceMiles(from: Coordinates, to: Coordinates): number {
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const latitudeDelta = toRadians(to.latitude - from.latitude);
  const longitudeDelta = toRadians(to.longitude - from.longitude);
  const startLat = toRadians(from.latitude);
  const endLat = toRadians(to.latitude);
  const haversine =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(startLat) * Math.cos(endLat) * Math.sin(longitudeDelta / 2) ** 2;
  return 2 * EARTH_RADIUS_MILES * Math.asin(Math.min(1, Math.sqrt(haversine)));
}

export function offsetMiles(
  origin: Coordinates,
  milesNorth: number,
  milesEast: number,
): Coordinates {
  const latitudeRadians = (origin.latitude * Math.PI) / 180;
  const milesPerLonDegree = Math.max(1, MILES_PER_LAT_DEGREE * Math.cos(latitudeRadians));
  return {
    latitude: origin.latitude + milesNorth / MILES_PER_LAT_DEGREE,
    longitude: origin.longitude + milesEast / milesPerLonDegree,
  };
}
