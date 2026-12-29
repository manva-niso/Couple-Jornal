import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  const entries = await prisma.entry.findMany({
    where: { accountId: session.accountId },
    include: { media: true },
    orderBy: { position: "asc" },
  });
  return NextResponse.json({ entries });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid body." }, { status: 400 });
  }

  const { date, tag } = body as { date?: unknown; tag?: unknown };
  if (typeof date !== "string" || Number.isNaN(Date.parse(date))) {
    return NextResponse.json({ error: "Invalid date." }, { status: 400 });
  }
  if (tag !== undefined && tag !== null && typeof tag !== "string") {
    return NextResponse.json({ error: "Invalid tag." }, { status: 400 });
  }

  const position = await prisma.entry.count({ where: { accountId: session.accountId } });

  // Seat always comes from the signed session cookie, never the request body.
  const entry = await prisma.entry.create({
    data: {
      date: new Date(date),
      tag: (tag as string | null | undefined) || null,
      content: "",
      position,
      ownerSeat: session.seat,
      accountId: session.accountId,
    },
    include: { media: true },
  });

  return NextResponse.json({ entry });
}