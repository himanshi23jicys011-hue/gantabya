import type { Seat } from '../types/booking';

// Couple seat = TWO adjacent vertical sleepers (rowSpan 2, columnSpan 1) on the
// same deck/row in neighbouring columns. They are stored as two separate seats
// but shown to the user as ONE wide seat and charged a single combined price.
// "primary" = the seat with the lower seat number (used as the merged tile and
// charged the full couple price); "secondary" = its partner (charged 0).

export interface CoupleInfo {
  partnerOf: Record<string, string>; // seatId -> partner seatId
  primaryIds: Set<string>;
  secondaryIds: Set<string>;
}

const seatNumberValue = (seatNumber: string): number => {
  const n = parseInt(String(seatNumber).replace(/\D/g, ''), 10);
  return Number.isFinite(n) ? n : Number.MAX_SAFE_INTEGER;
};

export const detectCouples = (seats: Seat[]): CoupleInfo => {
  const verticals = seats.filter(
    (s) =>
      s.type === 'SLEEPER' &&
      s.rowSpan === 2 &&
      s.columnSpan === 1 &&
      // Only merged sleepers pair up as couples; separated ones stay single.
      s.coupleMerged !== false
  );

  const partnerOf: Record<string, string> = {};
  const primaryIds = new Set<string>();
  const secondaryIds = new Set<string>();
  const used = new Set<string>();

  for (const a of verticals) {
    if (used.has(a.id)) continue;
    const partner = verticals.find(
      (b) =>
        b.id !== a.id &&
        !used.has(b.id) &&
        b.level === a.level &&
        b.row === a.row &&
        Math.abs(b.column - a.column) === 1
    );
    if (!partner) continue;

    used.add(a.id);
    used.add(partner.id);
    partnerOf[a.id] = partner.id;
    partnerOf[partner.id] = a.id;

    const [primary, secondary] =
      seatNumberValue(a.seatNumber) <= seatNumberValue(partner.seatNumber)
        ? [a, partner]
        : [partner, a];
    primaryIds.add(primary.id);
    secondaryIds.add(secondary.id);
  }

  return { partnerOf, primaryIds, secondaryIds };
};

// Geometry-only: which seats are part of a vertical-sleeper couple PAIR,
// regardless of whether the admin sells them merged or separate. Used purely to
// show the couple icon on both seats (merged AND separate). Booking behaviour is
// still driven by detectCouples (merged-only).
export const detectCoupleCapable = (seats: Seat[]): Set<string> => {
  const verticals = seats.filter(
    (s) => s.type === 'SLEEPER' && s.rowSpan === 2 && s.columnSpan === 1
  );

  const capable = new Set<string>();
  for (const a of verticals) {
    const partner = verticals.find(
      (b) =>
        b.id !== a.id &&
        b.level === a.level &&
        b.row === a.row &&
        Math.abs(b.column - a.column) === 1
    );
    if (partner) {
      capable.add(a.id);
      capable.add(partner.id);
    }
  }
  return capable;
};
