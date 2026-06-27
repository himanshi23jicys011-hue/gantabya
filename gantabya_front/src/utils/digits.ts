// Converts non-ASCII numeral scripts (Devanagari / Hindi, Arabic-Indic) to
// standard ASCII digits so admin inputs accept Hindi numerals like ०१२३.
//
// Why: <input type="number"> silently rejects Devanagari digits, and the
// backend/Prisma expects ASCII numbers. Admins entering "१२" should get "12".

const DIGIT_MAP: Record<string, string> = {
  // Devanagari (Hindi / Nepali) ० - ९
  '०': '0',
  '१': '1',
  '२': '2',
  '३': '3',
  '४': '4',
  '५': '5',
  '६': '6',
  '७': '7',
  '८': '8',
  '९': '9',
  // Arabic-Indic ٠ - ٩
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
};

/**
 * Replace any Devanagari/Arabic-Indic numerals in a string with ASCII digits.
 * Leaves all other characters untouched. Safe to call on any input value.
 */
export function toEnglishDigits(value: string): string {
  if (!value) return value;
  let out = '';
  for (const ch of value) {
    out += DIGIT_MAP[ch] ?? ch;
  }
  return out;
}
