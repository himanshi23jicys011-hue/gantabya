// Couple seat = TWO adjacent vertical sleepers (rowSpan 2, columnSpan 1) on the
// same deck/row in neighbouring columns. They are stored as two separate Seat
// records (creation logic unchanged) but are treated as ONE wide seat: a single
// combined price is charged once (on the "primary" = lower seat number), the
// partner ("secondary") is charged 0 so the sum equals the combined couple price.

interface SeatLike {
  id: string;
  seatNumber: string;
  row: number;
  column: number;
  rowSpan: number;
  columnSpan: number;
  type: string;
  level: string;
  // When false, this vertical sleeper is sold on its own (not part of a couple).
  // Defaults to true when absent so legacy data keeps the old behaviour.
  coupleMerged?: boolean;
}

const seatNumberValue = (seatNumber: string): number => {
  const n = parseInt(String(seatNumber).replace(/\D/g, ""), 10);
  return Number.isFinite(n) ? n : Number.MAX_SAFE_INTEGER;
};

export interface CoupleSets {
  primary: Set<string>; // charge combined couple price
  secondary: Set<string>; // charge 0 (paired with a primary)
}

/**
 * Detect couple pairs among the given seats.
 * Primary = the seat with the lower seat number; secondary = its partner.
 */
export const detectCoupleSeats = (seats: SeatLike[]): CoupleSets => {
  const verticals = seats.filter(
    (s) =>
      (s.type || "").toUpperCase() === "SLEEPER" &&
      s.rowSpan === 2 &&
      s.columnSpan === 1 &&
      // Only merged sleepers can form a couple; separated ones stay single.
      s.coupleMerged !== false
  );

  const primary = new Set<string>();
  const secondary = new Set<string>();
  const used = new Set<string>();

  for (const a of verticals) {
    if (used.has(a.id)) continue;
    const partner = verticals.find(
      (b) =>
        b.id !== a.id &&
        !used.has(b.id) &&
        (b.level || "").toUpperCase() === (a.level || "").toUpperCase() &&
        b.row === a.row &&
        Math.abs(b.column - a.column) === 1
    );
    if (!partner) continue;

    used.add(a.id);
    used.add(partner.id);
    const [p, s] =
      seatNumberValue(a.seatNumber) <= seatNumberValue(partner.seatNumber)
        ? [a, partner]
        : [partner, a];
    primary.add(p.id);
    secondary.add(s.id);
  }

  return { primary, secondary };
};

/** Combined couple journey fare for a deck level (cumulative price difference). */
export const getCoupleJourneyFare = (
  fromStop: any,
  toStop: any,
  level: string
): number => {
  if ((level || "").toUpperCase() === "UPPER") {
    return Math.abs((toStop?.upperCouplePrice || 0) - (fromStop?.upperCouplePrice || 0));
  }
  return Math.abs((toStop?.lowerCouplePrice || 0) - (fromStop?.lowerCouplePrice || 0));
};
