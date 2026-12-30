/**
 * Resolves the configured school timezone offset in minutes.
 * Invalid, blank, or unsupported values fall back to WIB (UTC+7).
 */
export const DEFAULT_SCHOOL_TIMEZONE_OFFSET_MINUTES = 7 * 60;

const MIN_SUPPORTED_OFFSET_MINUTES = -12 * 60;
const MAX_SUPPORTED_OFFSET_MINUTES = 14 * 60;

export function getSchoolTimezoneOffsetMinutes(value?: string | number | null): number {
  if (value === undefined || value === null) {
    return DEFAULT_SCHOOL_TIMEZONE_OFFSET_MINUTES;
  }

  const normalized = typeof value === 'string' ? value.trim() : value;
  if (normalized === '') {
    return DEFAULT_SCHOOL_TIMEZONE_OFFSET_MINUTES;
  }

  const parsed = typeof normalized === 'number' ? normalized : Number(normalized);
  if (
    !Number.isInteger(parsed) ||
    parsed < MIN_SUPPORTED_OFFSET_MINUTES ||
    parsed > MAX_SUPPORTED_OFFSET_MINUTES
  ) {
    return DEFAULT_SCHOOL_TIMEZONE_OFFSET_MINUTES;
  }

  return parsed;
}
