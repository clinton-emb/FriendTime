import * as Location from "expo-location";

import type { Coordinates } from "../domain/types";
import { DEMO_ORIGIN } from "./sampleData";

const PERMISSION_NOTICE =
  "Location permission is off, so event searches use the Seattle demo location. Allow location access in your device settings to search your detected city.";
const UNAVAILABLE_NOTICE =
  "A device location fix was unavailable, so event searches use the Seattle demo location. Check that location services are enabled and tap Refresh.";

export async function loadOrigin(): Promise<{
  origin: Coordinates;
  usingDemo: boolean;
  notice: string;
}> {
  try {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (permission.status !== "granted") {
      return { origin: DEMO_ORIGIN, usingDemo: true, notice: PERMISSION_NOTICE };
    }
    try {
      const position = await withTimeout(
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
        12000,
      );
      return { origin: toCoordinates(position), usingDemo: false, notice: "" };
    } catch {
      const lastKnown = await Location.getLastKnownPositionAsync({ maxAge: 30 * 60 * 1000 });
      if (lastKnown) {
        return {
          origin: toCoordinates(lastKnown),
          usingDemo: false,
          notice: "A fresh location fix was unavailable, so FriendTime used your device's recent location.",
        };
      }
      return { origin: DEMO_ORIGIN, usingDemo: true, notice: UNAVAILABLE_NOTICE };
    }
  } catch {
    return { origin: DEMO_ORIGIN, usingDemo: true, notice: UNAVAILABLE_NOTICE };
  }
}

function toCoordinates(position: Location.LocationObject): Coordinates {
  return {
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
  };
}

function withTimeout<T>(promise: Promise<T>, milliseconds: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Location timed out")), milliseconds);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}
