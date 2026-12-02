import { PARKING_OPTIONS, PARKING_VALIDATION_URL, directionsUrl } from "@/lib/parking";

const CREAM = "#FCE9C7";
const BRASS = "#F4D47C";
const LINK = "font-body text-[14px] font-medium underline underline-offset-[5px] transition-colors duration-300 hover:text-[#F4D47C]";

/** The parking options, nearest first. */
export default function ParkingList() {
  return (
    <ul style={{ borderBottom: "1px solid rgba(244, 212, 124, 0.18)" }}>
      {PARKING_OPTIONS.map((lot) => (
        <li
          key={lot.id}
          className="py-8"
          style={{ borderTop: "1px solid rgba(244, 212, 124, 0.18)" }}
        >
            <h3 className="font-body text-[18px] font-medium leading-[1.4]" style={{ color: CREAM }}>
              {lot.name}
            </h3>
            <p className="mt-1 font-body text-[14px] font-normal" style={{ color: "rgba(252, 233, 199, 0.55)" }}>
              {lot.walk} · {lot.entrance}
            </p>
            {lot.highlight ? (
              <p className="mt-3 font-body text-[15px] font-medium leading-[1.6]" style={{ color: BRASS }}>
                {lot.highlight}
              </p>
            ) : null}
            <p className="mt-3 font-body text-[15px] font-normal leading-[1.8]" style={{ color: "rgba(252, 233, 199, 0.75)" }}>
              {lot.description}
            </p>
            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
              <a
                href={directionsUrl(lot.directionsTo)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Directions to ${lot.name} (opens Google Maps in a new tab)`}
                className={LINK}
                style={{ color: CREAM, textDecorationColor: "rgba(244, 212, 124, 0.6)" }}
              >
                Directions
              </a>
              {lot.id === "ave" && PARKING_VALIDATION_URL ? (
                <a
                  href={PARKING_VALIDATION_URL}
                  className={LINK}
                  style={{ color: CREAM, textDecorationColor: "rgba(244, 212, 124, 0.6)" }}
                >
                  Validate Parking
                </a>
              ) : null}
            </div>
        </li>
      ))}
    </ul>
  );
}
