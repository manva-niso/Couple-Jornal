import { describe, it, expect, vi, afterEach } from "vitest";
import { canEdit, canToggleUnlock, isWindowOpen, formatCountdown } from "@/lib/permissions";
import { sanitizeJournalHtml } from "@/lib/sanitize";

describe("chitthiya permissions (15-minute edit lock & seat isolation)", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("allows owner to edit an unsaved draft (lastSavedAt = null)", () => {
    const entry = { ownerSeat: "USER_ONE" as const, lastSavedAt: null, unlockedForOwnerEdit: false };
    expect(canEdit(entry, "USER_ONE")).toBe(true);
    expect(canEdit(entry, "USER_TWO")).toBe(false);
    expect(isWindowOpen(null)).toBe(false);
  });

  it("allows owner to edit within 15 minutes of save, then locks", () => {
    vi.useFakeTimers();
    const t0 = new Date("2026-12-29T12:00:00Z");
    vi.setSystemTime(t0);
    const entry = { ownerSeat: "USER_ONE" as const, lastSavedAt: t0.toISOString(), unlockedForOwnerEdit: false };

    vi.setSystemTime(new Date(t0.getTime() + 14 * 60 * 1000));
    expect(canEdit(entry, "USER_ONE")).toBe(true);
    expect(isWindowOpen(entry.lastSavedAt)).toBe(true);

    vi.setSystemTime(new Date(t0.getTime() + 15 * 60 * 1000 + 1));
    expect(canEdit(entry, "USER_ONE")).toBe(false);
    expect(isWindowOpen(entry.lastSavedAt)).toBe(false);
  });

  it("allows only the partner seat to toggle unlock", () => {
    const entry = { ownerSeat: "USER_ONE" as const, lastSavedAt: "2020-01-01T00:00:00Z", unlockedForOwnerEdit: false };
    expect(canToggleUnlock(entry, "USER_ONE")).toBe(false);
    expect(canToggleUnlock(entry, "USER_TWO")).toBe(true);
  });

  it("allows owner to edit an expired entry once partner unlocks it", () => {
    const entry = { ownerSeat: "USER_ONE" as const, lastSavedAt: "2020-01-01T00:00:00Z", unlockedForOwnerEdit: true };
    expect(canEdit(entry, "USER_ONE")).toBe(true);
    expect(canEdit(entry, "USER_TWO")).toBe(false);
  });

  it("formats countdown milliseconds cleanly", () => {
    expect(formatCountdown(0)).toBe("0:00");
    expect(formatCountdown(125_000)).toBe("2:05");
  });
});

describe("sanitizeJournalHtml (XSS protection + audio mark preservation)", () => {
  it("strips <img/src=x/onerror=alert(1)>", () => {
    expect(sanitizeJournalHtml("<img/src=x/onerror=alert(1)>")).toBe("");
  });

  it("strips <script>, <svg onload>, and onclick attributes", () => {
    expect(sanitizeJournalHtml("<script>alert(1)</script><p>safe</p>")).toBe("<p>safe</p>");
    expect(sanitizeJournalHtml("<svg onload=alert(1)>ok</svg>")).toBe("ok");
    expect(sanitizeJournalHtml('<span data-audio-id="a1" onclick="alert(1)">rain</span>')).toBe(
      '<span data-audio-id="a1">rain</span>'
    );
  });

  it("neutralizes javascript: href schemes", () => {
    expect(sanitizeJournalHtml('<a href="javascript:alert(1)">click</a>')).toBe(
      '<a rel="noopener noreferrer nofollow">click</a>'
    );
  });

  it("preserves TipTap audio-keyword spans and basic formatting", () => {
    const html = '<p>Listening to <span data-audio-id="clip_123"><strong>rain</strong></span></p>';
    expect(sanitizeJournalHtml(html)).toBe(html);
  });
});
