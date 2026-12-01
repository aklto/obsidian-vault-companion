/**
 * Timestamp parsing for the `created` frontmatter property.
 *
 * The property is written as ISO 8601 with a UTC offset and microsecond
 * precision, for example `2026-12-01T18:56:28.283246+04:00`. `Date.parse` is
 * only required by the language specification to accept exactly three
 * fractional digits, and it treats date-only and date-time strings without an
 * offset inconsistently, so this module does the parsing itself and stays
 * deterministic across engines and time zones.
 *
 * Pure logic: no Obsidian imports.
 */

const ISO_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d+))?)?\s*(Z|z|[+-]\d{2}:?\d{2})?)?$/;

/** Numbers below this are read as epoch seconds, at or above it as milliseconds. */
const SECONDS_CUTOFF = 1e11;

function parseOffsetMinutes(offset: string | undefined): number | null {
  if (offset === undefined || offset === "") {
    // No offset: read as UTC. Reading it as local time would make the parsed
    // value depend on the machine's time zone, which is worse than a constant
    // shift for a property that is only ever used for ordering and display.
    return 0;
  }
  if (offset === "Z" || offset === "z") {
    return 0;
  }
  const sign = offset[0] === "-" ? -1 : 1;
  const digits = offset.slice(1).replace(":", "");
  const hours = Number(digits.slice(0, 2));
  const minutes = Number(digits.slice(2, 4));
  if (!Number.isInteger(hours) || !Number.isInteger(minutes)) {
    return null;
  }
  if (hours > 23 || minutes > 59) {
    return null;
  }
  return sign * (hours * 60 + minutes);
}

function parseIso(value: string): number | null {
  const match = ISO_PATTERN.exec(value.trim());
  if (!match) {
    return null;
  }
  const [, y, mo, d, h, mi, s, fraction, offset] = match;

  const year = Number(y);
  const month = Number(mo);
  const day = Number(d);
  const hour = h === undefined ? 0 : Number(h);
  const minute = mi === undefined ? 0 : Number(mi);
  const second = s === undefined ? 0 : Number(s);

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  if (hour > 23 || minute > 59 || second > 59) {
    return null;
  }

  // Milliseconds, truncated rather than rounded: more precision than that is
  // not representable and ordering must not depend on it.
  const millis =
    fraction === undefined ? 0 : Number(fraction.slice(0, 3).padEnd(3, "0"));

  const offsetMinutes = parseOffsetMinutes(offset);
  if (offsetMinutes === null) {
    return null;
  }

  const utc = Date.UTC(year, month - 1, day, hour, minute, second, millis);
  if (!Number.isFinite(utc)) {
    return null;
  }

  // Date.UTC silently rolls impossible dates over (31 February becomes
  // 3 March), so reject anything that did not survive the round trip.
  const rolled = new Date(utc);
  if (
    rolled.getUTCFullYear() !== year ||
    rolled.getUTCMonth() !== month - 1 ||
    rolled.getUTCDate() !== day
  ) {
    return null;
  }

  return utc - offsetMinutes * 60_000;
}

/**
 * Parse a frontmatter timestamp into epoch milliseconds.
 *
 * Accepts ISO 8601 strings (with or without time, fraction or offset), epoch
 * numbers (seconds or milliseconds) and `Date` instances. Returns `null` for
 * anything it cannot read, which callers treat as "this note has no usable
 * `created` property".
 */
export function parseTimestamp(value: unknown): number | null {
  if (typeof value === "string") {
    return parseIso(value);
  }

  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      return null;
    }
    const millis = Math.abs(value) < SECONDS_CUTOFF ? value * 1000 : value;
    return Math.trunc(millis);
  }

  if (value instanceof Date) {
    const time = value.getTime();
    return Number.isFinite(time) ? time : null;
  }

  return null;
}
