import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hashPin, verifyPin } from "@/lib/pin";
import { isValidSeat } from "@/lib/format";
import { Seat } from "@/app/generated/prisma/client";

const PIN_PATTERN = /^\d{4,6}$/;

async function buildAccountSummary(accountId: string, sessionSeat: Seat) {
  const account = await prisma.account.findUnique({
    where: { id: accountId },
    include: {
      identifiers: { orderBy: { id: "asc" } },
      seatCredentials: true,
    },
  });
  if (!account) return null;

  const userOne = account.seatCredentials.find((c) => c.seat === Seat.USER_ONE);
  const userTwo = account.seatCredentials.find((c) => c.seat === Seat.USER_TWO);

  return {
    identifier: account.identifiers[0]?.identifier ?? "",
    sessionSeat,
    seats: {
      USER_ONE: {
        displayName: userOne?.displayName ?? "",
        configured: Boolean(userOne),
      },
      USER_TWO: {
        displayName: userTwo?.displayName ?? "",
        configured: Boolean(userTwo),
      },
    },
  };
}

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  const summary = await buildAccountSummary(session.accountId, session.seat);
  if (!summary) return NextResponse.json({ error: "Account not found." }, { status: 404 });

  return NextResponse.json(summary);
}

export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const { identifier, seat, displayName, pin, sessionSeat } = body as Record<string, unknown>;

  // Path 1: updating the shared login identifier
  if (typeof identifier === "string") {
    const trimmed = identifier.trim();
    if (!trimmed) {
      return NextResponse.json({ error: "Identifier cannot be empty." }, { status: 400 });
    }

    const existing = await prisma.authIdentifier.findUnique({
      where: { identifier: trimmed },
    });
    if (existing && existing.accountId !== session.accountId) {
      return NextResponse.json({ error: "That identifier is already in use." }, { status: 409 });
    }

    const current = await prisma.authIdentifier.findFirst({
      where: { accountId: session.accountId },
      orderBy: { id: "asc" },
    });

    if (current) {
      if (current.identifier !== trimmed) {
        await prisma.authIdentifier.update({
          where: { id: current.id },
          data: { identifier: trimmed },
        });
      }
    } else {
      await prisma.authIdentifier.create({
        data: { identifier: trimmed, accountId: session.accountId },
      });
    }

    const summary = await buildAccountSummary(session.accountId, session.seat);
    return NextResponse.json(summary);
  }

  // Path 2: updating or initializing a seat credential (displayName and/or PIN)
  if (!isValidSeat(seat) || !isValidSeat(sessionSeat)) {
    return NextResponse.json({ error: "Invalid seat." }, { status: 400 });
  }

  const credentials = await prisma.seatCredential.findMany({
    where: { accountId: session.accountId },
  });
  const targetCred = credentials.find((c) => c.seat === seat);
  const otherCred = credentials.find((c) => c.seat !== seat);

  // An existing seat can only be modified by that seat; an unconfigured second
  // seat can be initialized from the signed-in account.
  if (targetCred && sessionSeat !== seat) {
    return NextResponse.json(
      { error: "You can only update your own seat's name and PIN." },
      { status: 403 }
    );
  }

  const trimmedName = typeof displayName === "string" ? displayName.trim() : undefined;
  const trimmedPin = typeof pin === "string" ? pin.trim() : "";

  if (trimmedPin.length > 0 && !PIN_PATTERN.test(trimmedPin)) {
    return NextResponse.json({ error: "PIN must be 4-6 digits." }, { status: 400 });
  }

  if (trimmedPin.length > 0 && otherCred) {
    const collides = await verifyPin(trimmedPin, otherCred.pinHash);
    if (collides) {
      return NextResponse.json(
        { error: "The two PINs must be different so each person has their own seat." },
        { status: 400 }
      );
    }
  }

  if (!targetCred) {
    if (!trimmedPin) {
      return NextResponse.json(
        { error: "A 4-6 digit PIN is required to set up this seat." },
        { status: 400 }
      );
    }
    const pinHash = await hashPin(trimmedPin);
    await prisma.seatCredential.create({
      data: {
        accountId: session.accountId,
        seat,
        displayName: trimmedName || null,
        pinHash,
      },
    });
  } else {
    const data: { displayName?: string | null; pinHash?: string } = {};
    if (trimmedName !== undefined) {
      data.displayName = trimmedName || null;
    }
    if (trimmedPin.length > 0) {
      data.pinHash = await hashPin(trimmedPin);
    }
    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: "Nothing to update." }, { status: 400 });
    }
    await prisma.seatCredential.update({
      where: { id: targetCred.id },
      data,
    });
  }

  const summary = await buildAccountSummary(session.accountId, session.seat);
  return NextResponse.json(summary);
}
