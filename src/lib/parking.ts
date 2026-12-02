/**
 * Parking near La Victoria, listed on /parking nearest first. Walk times
 * were measured along the streets from our door and rounded up.
 */

/**
 * PLACEHOLDER: the link behind The AVE garage's validation QR code, if it
 * has one. While empty, the page tells guests to validate at the host stand.
 * Once set, The AVE entry also shows a "Validate Parking" button.
 */
export const PARKING_VALIDATION_URL = "";

export type ParkingOption = {
  id: string;
  name: string;
  /** e.g. "1-minute walk". */
  walk: string;
  /** Where to drive in, shown under the name. */
  entrance: string;
  description: string;
  /** Highlighted line, for anything guests should know before they park. */
  highlight?: string;
  /** Sent to Google Maps for directions. */
  directionsTo: string;
};

export const PARKING_OPTIONS: ParkingOption[] = [
  {
    id: "ave",
    name: "The AVE Garage",
    walk: "1-minute walk",
    entrance: "Entrance on W. Tyler Street",
    highlight: "First two hours complimentary with validation",
    description:
      "In our own building, about 100 feet from the front door, with 26 spaces set aside for guests. Validate at the host stand before you leave. Spaces are limited and go first come, first served.",
    directionsTo: "105 W Tyler St, Tampa, FL 33602",
  },
  {
    id: "ashley",
    name: "Ashley Plaza Garage",
    walk: "2-minute walk",
    entrance: "110 W. Fortune Street",
    description:
      "Under the Ashley Plaza office building, on the block just behind us. Drive in from Fortune Street, then walk down Ashley Drive to Tyler.",
    directionsTo: "110 W Fortune St, Tampa, FL 33602",
  },
  {
    id: "tampa1005",
    name: "1005 N. Tampa Street Lot",
    walk: "3-minute walk",
    entrance: "1005 N. Tampa Street",
    description:
      "An open-air lot on Tampa Street, just north of Tyler. Head west on Tyler Street and cross Ashley Drive to reach us.",
    directionsTo: "1005 N Tampa St, Tampa, FL 33602",
  },
  {
    id: "teco",
    name: "TECO North Lot",
    walk: "4-minute walk",
    // PLACEHOLDER: confirm with the restaurant. OpenStreetMap puts the lot at
    // Tampa and Cass; some listings give 111 E. Cass Street instead.
    entrance: "874 N. Tampa Street",
    description:
      "A large open-air lot at the corner of Tampa and Cass Streets. Walk north to Tyler Street, then west across Ashley Drive.",
    directionsTo: "874 N Tampa St, Tampa, FL 33602",
  },
  {
    id: "anchor",
    name: "Anchor Garage",
    walk: "5-minute walk",
    entrance: "109 W. Fortune Street",
    // PLACEHOLDER: public hours come from a third-party listing. Confirm
    // with the restaurant before launch.
    highlight: "Open to the public on weekday evenings and weekends",
    description:
      "Beside the Barrymore Hotel, a short walk from the Straz Center. Walk east on Fortune Street to Ashley Drive, then south to Tyler.",
    directionsTo: "109 W Fortune St, Tampa, FL 33602",
  },
];

export function directionsUrl(address: string) {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`;
}
