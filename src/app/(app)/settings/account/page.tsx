"use client";

import ExportBackupButton from "@/components/export/ExportBackupButton";
import { useEffect, useState } from "react";
import { useAccountStore } from "@/store/useAccountStore";
import { useSeatStore } from "@/store/useSeatStore";
import PasswordChangeForm from "@/components/settings/PasswordChangeForm";
import type { Seat } from "@/types";

function SharedIdentifierForm({ initialIdentifier }: { initialIdentifier: string }) {
  const updateIdentifier = useAccountStore((s) => s.updateIdentifier);

  const [value, setValue] = useState(initialIdentifier);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatus("saving");
    const res = await updateIdentifier(value);
    if (!res.ok) {
      setError(res.error ?? "Failed to update identifier.");
      setStatus("error");
      return;
    }
    setStatus("saved");
    setTimeout(() => setStatus("idle"), 2000);
  };

  return (
    <form onSubmit={handleSubmit} className="rounded-xl border border-[#e0d5c0] bg-white/70 p-5">
      <h3 className="mb-1 text-sm font-semibold text-[#3d2f1f]">Shared Login Identifier</h3>
      <p className="mb-3 text-xs text-[#8a7a63]">
        The email or username you both use to sign in to this journal.
      </p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          required
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="e.g. us@example.com"
          className="flex-1 rounded-md border border-[#e0d5c0] px-3 py-1.5 text-sm text-[#3d2f1f]"
        />
        <button
          type="submit"
          disabled={status === "saving"}
          className="rounded-full bg-[#3d2f1f] px-4 py-1.5 text-sm font-medium text-[#f0e6d2] transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {status === "saved" ? "Saved ✓" : status === "saving" ? "Saving…" : "Save"}
        </button>
      </div>
      {error && <p className="mt-2 text-xs text-red-700">{error}</p>}
    </form>
  );
}

function SeatCredentialForm({ seat }: { seat: Seat }) {
  const sessionSeat = useSeatStore((s) => s.sessionSeat);
  const seatInfo = useAccountStore((s) => s.seats[seat]);
  const updateSeatCredential = useAccountStore((s) => s.updateSeatCredential);

  const [displayName, setDisplayName] = useState(seatInfo.displayName);
  const [pinInput, setPinInput] = useState("");
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  const isSecondSeatSetup = seat === "USER_TWO" && !seatInfo.configured;
  const canEditThisSeat = sessionSeat === seat || isSecondSeatSetup;
  const defaultLabel = seat === "USER_ONE" ? "User 1" : "User 2";
  const heading = seatInfo.displayName.trim() || defaultLabel;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatus("saving");
    const res = await updateSeatCredential({
      seat,
      sessionSeat,
      displayName,
      pin: pinInput || undefined,
    });
    if (!res.ok) {
      setError(res.error ?? "Failed to update seat.");
      setStatus("error");
      return;
    }
    setPinInput("");
    setStatus("saved");
    setTimeout(() => setStatus("idle"), 2000);
  };

  return (
    <form onSubmit={handleSave} className="rounded-xl border border-[#e0d5c0] bg-white/70 p-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-[#3d2f1f]">{heading}</h3>
        <span className="text-[11px] text-[#8a7a63]">{defaultLabel}</span>
      </div>

      {isSecondSeatSetup ? (
        <p className="mb-3 text-xs italic text-[#7a6347]">
          Not set up yet — add a name and 4–6 digit PIN for the second person.
        </p>
      ) : (
        !canEditThisSeat && (
          <p className="mb-3 text-xs italic text-[#b08a5a]">
            You&apos;re signed in as the other seat — sign in with {heading}&apos;s PIN to edit this.
          </p>
        )
      )}

      <label className="mb-3 block text-xs text-[#8a7a63]">
        Display name
        <input
          type="text"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          disabled={!canEditThisSeat}
          placeholder={seat === "USER_ONE" ? "e.g. Tara" : "e.g. John"}
          className="mt-1 w-full rounded-md border border-[#e0d5c0] px-3 py-1.5 text-sm text-[#3d2f1f] disabled:bg-[#f5f0e6] disabled:text-[#b0a58f]"
        />
      </label>

      <label className="mb-4 block text-xs text-[#8a7a63]">
        {seatInfo.configured ? "Change PIN (optional)" : "Set 4–6 digit PIN"}
        <input
          type="password"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={6}
          required={isSecondSeatSetup}
          value={pinInput}
          onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ""))}
          disabled={!canEditThisSeat}
          placeholder={seatInfo.configured ? "Leave blank to keep current PIN" : "••••"}
          className="mt-1 w-full rounded-md border border-[#e0d5c0] px-3 py-1.5 text-sm text-[#3d2f1f] disabled:bg-[#f5f0e6] disabled:text-[#b0a58f]"
        />
      </label>

      {error && <p className="mb-3 text-xs text-red-700">{error}</p>}

      {canEditThisSeat && (
        <button
          type="submit"
          disabled={status === "saving"}
          className="w-full rounded-full bg-[#3d2f1f] py-1.5 text-sm font-medium text-[#f0e6d2] transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {status === "saved" ? "Saved ✓" : status === "saving" ? "Saving…" : isSecondSeatSetup ? "Add Second Person" : "Save"}
        </button>
      )}
    </form>
  );
}

export default function AccountSettingsPage() {
  const fetchAccount = useAccountStore((s) => s.fetchAccount);
  const loaded = useAccountStore((s) => s.loaded);
  const identifier = useAccountStore((s) => s.identifier);
  const seats = useAccountStore((s) => s.seats);

  useEffect(() => {
    if (!loaded) fetchAccount();
  }, [fetchAccount, loaded]);

  return (
    <div className="flex flex-col gap-5 pb-4">
      <div>
        <h1 className="diary-display text-3xl italic text-[#3d2f1f]">Account</h1>
        <p className="text-xs text-[#7a6045]">
          Manage your shared login, export backups, and each seat&apos;s name and PIN.
        </p>
      </div>

      <div>
        <ExportBackupButton />
      </div>

      <SharedIdentifierForm key={`id-${loaded}-${identifier}`} initialIdentifier={identifier} />

      <PasswordChangeForm />

      <div className="grid gap-4 sm:grid-cols-2">
        <SeatCredentialForm
          key={`USER_ONE-${loaded}-${seats.USER_ONE.displayName}-${seats.USER_ONE.configured}`}
          seat="USER_ONE"
        />
        <SeatCredentialForm
          key={`USER_TWO-${loaded}-${seats.USER_TWO.displayName}-${seats.USER_TWO.configured}`}
          seat="USER_TWO"
        />
      </div>
    </div>
  );
}
