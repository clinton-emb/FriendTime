import {
  Contact,
  ContactField,
  ContactsSortOrder,
  getPermissionsAsync,
  requestPermissionsAsync,
} from "expo-contacts";

import type { Person } from "../domain/types";
import { SAMPLE_PEOPLE } from "./sampleData";

const DEVICE_NOTICE =
  "Names are read from this phone so you can tag people. They are not sent with event searches.";
const SAMPLE_NOTICE =
  "Contact access is unavailable here, so sample people are shown. On Android or iOS, FriendTime reads names from your address book and keeps them on the device.";

export async function loadPeople(): Promise<{ people: Person[]; notice: string }> {
  try {
    const current = await getPermissionsAsync();
    const permission =
      current.status === "granted" ? current : await requestPermissionsAsync();
    if (permission.status !== "granted") {
      return { people: SAMPLE_PEOPLE, notice: SAMPLE_NOTICE };
    }

    const details = await Contact.getAllDetails(
      [ContactField.FULL_NAME, ContactField.GIVEN_NAME, ContactField.FAMILY_NAME],
      { limit: 250, sortOrder: ContactsSortOrder.GivenName },
    );

    const people = details.flatMap((contact) => {
      const name = displayName(contact);
      if (!contact.id || !name) return [];
      return [{ id: contact.id, name, source: "device" as const }];
    });

    if (people.length === 0) {
      return {
        people: SAMPLE_PEOPLE,
        notice: "No named contacts were found, so sample people are shown.",
      };
    }
    return { people, notice: DEVICE_NOTICE };
  } catch {
    return { people: SAMPLE_PEOPLE, notice: SAMPLE_NOTICE };
  }
}

function displayName(contact: {
  fullName?: string | null;
  givenName?: string | null;
  familyName?: string | null;
}): string | null {
  const combined = [contact.givenName, contact.familyName].filter(Boolean).join(" ").trim();
  const name = (contact.fullName || combined).trim();
  return name || null;
}
