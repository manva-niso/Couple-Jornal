import type { Seat } from "@/app/generated/prisma/client";

export type SeatDisplayNames = Partial<Record<Seat, string | null | undefined>>;

export function isValidSeat(value: unknown): value is Seat {
  return value === "USER_ONE" || value === "USER_TWO";
}

/**
 * Formats an entry date ("YYYY-MM-DD" or ISO timestamp from Prisma @db.Date)
 * as a local calendar date so negative UTC offsets never shift the day back.
 */
export function formatEntryDate(
  date: string | Date,
  options: Intl.DateTimeFormatOptions = {
    year: "numeric",
    month: "long",
    day: "numeric",
  }
): string {
  const iso = typeof date === "string" ? date : date.toISOString();
  const datePart = iso.slice(0, 10);
  const [year, month, day] = datePart.split("-").map(Number);
  if (year && month && day) {
    return new Date(year, month - 1, day).toLocaleDateString("en-US", options);
  }
  return new Date(date).toLocaleDateString("en-US", options);
}

/** Extracts "YYYY-MM-DD" from a Date or ISO string for sorting & compact UI. */
export function toDateKey(date: string | Date): string {
  const iso = typeof date === "string" ? date : date.toISOString();
  return iso.slice(0, 10);
}

export function getSeatLabel(seat: Seat, names?: SeatDisplayNames): string {
  const custom = names?.[seat]?.trim();
  if (custom) return custom;
  return seat === "USER_ONE" ? "User 1" : "User 2";
}

/** Builds the media playback route preserving the file's real extension for Howler. */
export function getMediaPlayUrl(id: string, label?: string | null): string {
  const extMatch = label?.match(/\.([a-zA-Z0-9]+)$/);
  const ext = extMatch ? extMatch[1].toLowerCase() : "mp3";
  return `/api/media/${id}.${ext}`;
}

export function getAudioContentType(label?: string | null): string {
  const ext = label?.split(".").pop()?.toLowerCase();
  switch (ext) {
    case "webm":
      return "audio/webm";
    case "ogg":
    case "oga":
      return "audio/ogg";
    case "wav":
      return "audio/wav";
    case "m4a":
    case "mp4":
      return "audio/mp4";
    case "aac":
      return "audio/aac";
    case "flac":
      return "audio/flac";
    default:
      return "audio/mpeg";
  }
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function stripHtml(html: string): string {
  return html
    .replace(/<\/(p|div|h[1-6]|li|blockquote)>/gi, " ")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}
