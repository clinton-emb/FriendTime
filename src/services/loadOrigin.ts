import * as Location from "expo-location";

import type { Coordinates } from "../domain/types";
import { DEMO_ORIGIN } from "./sampleData";

const DEMO_NOTICE =
  "Location is off, so listings use a demo point in Seattle until you allow location. Contacts are still kept on this device.";

export async function loadOrigin(): Promise<{
  origin: Coordinates;
  usingDemo: boolean;
  notice: string;
}> {
  try {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (permission.status !== "granted") {
      return { origin: DEMO_ORIGIN, usingDemo: true, notice: DEMO_NOTICE };
    }
    const position = await withTimeout(
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      8000,
    );
    return {
      origin: {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      },
      usingDemo: false,
      notice: "",
    };
  } catch {
    return { origin: DEMO_ORIGIN, usingDemo: true, notice: DEMO_NOTICE };
  }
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
