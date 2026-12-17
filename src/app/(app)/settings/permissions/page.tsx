import React from "react";

export default function PermissionsSettingsPage() {
  return (
    <div className="flex flex-col gap-6 pb-4">
      <div>
        <h1 className="diary-display text-3xl italic text-[#3d2f1f]">Permissions &amp; Rules</h1>
        <p className="mt-1 text-xs text-[#7a6045]">
          How seats, editing windows, and partner unlocking work across the journal.
        </p>
      </div>

      <section className="flex flex-col gap-3 rounded-xl border border-[#3d2f1f]/15 bg-[#fcf6e8]/80 p-5 shadow-sm">
        <h2 className="text-lg font-medium text-[#3d2f1f]">The 15-Minute Edit Window</h2>
        <p className="text-sm leading-relaxed text-[#3d2f1f]/80">
          When an entry is created, it remains unlocked and editable by its author for exactly <strong>15 minutes</strong> after the last save. Every time you save the entry, the 15-minute countdown resets.
        </p>
        <p className="text-sm leading-relaxed text-[#3d2f1f]/80">
          Once the window expires with no further saves, the entry permanently locks. It can no longer be edited by the author unless the other seat explicitly unlocks it.
        </p>
      </section>

      <section className="flex flex-col gap-3 rounded-xl border border-[#3d2f1f]/15 bg-[#fcf6e8]/80 p-5 shadow-sm">
        <h2 className="text-lg font-medium text-[#3d2f1f]">Seat Roles & Unlocking</h2>
        <p className="text-sm leading-relaxed text-[#3d2f1f]/80">
          The journal consists of two seats (Seat 1 and Seat 2). The seat you occupy is determined securely by the PIN you enter at login.
        </p>
        <ul className="list-disc space-y-2 pl-5 text-sm text-[#3d2f1f]/80">
          <li>
            <strong className="text-[#3d2f1f]">Authorship:</strong> You are the owner of any entry you create. Only the owner can edit an entry while its 15-minute window is open.
          </li>
          <li>
            <strong className="text-[#3d2f1f]">Unlocking:</strong> If your entry locks, only the <em>other</em> seat can unlock it for you. You cannot unlock your own entries.
          </li>
          <li>
            <strong className="text-[#3d2f1f]">Viewing:</strong> Both seats can view all entries and play all attached sounds and music, regardless of who authored them.
          </li>
        </ul>
      </section>
    </div>
  );
}