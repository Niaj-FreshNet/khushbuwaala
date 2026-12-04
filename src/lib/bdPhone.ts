// Bangladeshi mobile numbers at checkout and sign-up. The backend has the same rule
// (khushbuwaala-backend src/utils/bdPhone.ts): change both together.

/** Bangla digits (০১৭...) -> Latin digits. */
const latinDigits = (s: string) => s.replace(/[০-৯]/g, (c) => String(c.charCodeAt(0) - 0x09e6));

/**
 * Any way a customer writes a Bangladeshi mobile -> 01XXXXXXXXX, or null when it is not one.
 * Accepts +880 / 880 / 00880 in front, spaces, dashes, brackets and Bangla digits.
 */
export function toLocalBdMobile(raw: string | null | undefined): string | null {
  let d = latinDigits(String(raw ?? '')).replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.startsWith('880')) d = d.slice(3);
  if (d.startsWith('0')) d = d.slice(1);
  return /^1[3-9]\d{8}$/.test(d) ? `0${d}` : null;
}

/** How many digits the customer typed for the number itself (country code left out), for the error text. */
export function mobileDigitCount(raw: string | null | undefined): number {
  let d = latinDigits(String(raw ?? '')).replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.startsWith('880')) d = d.slice(3);
  else if (d.startsWith('88') && d.length > 11) d = d.slice(2);
  return d.length;
}
