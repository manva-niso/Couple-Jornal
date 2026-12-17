import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canEdit } from "@/lib/permissions";
import { isValidSeat } from "@/lib/format";
import { del } from "@vercel/blob";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const { sessionSeat, changes } = body as {
    sessionSeat?: unknown;
    changes?: Record<string, unknown>;
  };

  if (!isValidSeat(sessionSeat)) {
    return NextResponse.json({ error: "Invalid seat." }, { status: 400 });
  }
  if (!changes || typeof changes !== "object" || Array.isArray(changes)) {
    return NextResponse.json({ error: "Invalid changes." }, { status: 400 });
  }

  const entry = await prisma.entry.findUnique({ where: { id } });
  if (!entry || entry.accountId !== session.accountId) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  // Whitelist only user-editable fields so protected columns (unlockedForOwnerEdit,
  // ownerSeat, accountId, lastSavedAt, position, id) can never be overwritten here.
  const data: {
    content?: string;
    lastSavedAt?: Date;
    tag?: string | null;
    tags?: string[];
    date?: Date;
  } = {};

  if (Object.prototype.hasOwnProperty.call(changes, "content")) {
    if (typeof changes.content !== "string") {
      return NextResponse.json({ error: "Invalid content." }, { status: 400 });
    }
    data.content = changes.content;
    data.lastSavedAt = new Date();
  }

  if (Object.prototype.hasOwnProperty.call(changes, "tag")) {
    if (changes.tag !== null && typeof changes.tag !== "string") {
      return NextResponse.json({ error: "Invalid tag." }, { status: 400 });
    }
    data.tag = changes.tag;
  }

  if (Object.prototype.hasOwnProperty.call(changes, "tags")) {
    if (!Array.isArray(changes.tags) || changes.tags.some((t) => typeof t !== "string")) {
      return NextResponse.json({ error: "Invalid tags." }, { status: 400 });
    }
    data.tags = changes.tags;
  }

  if (Object.prototype.hasOwnProperty.call(changes, "date")) {
    if (typeof changes.date !== "string" || Number.isNaN(Date.parse(changes.date))) {
      return NextResponse.json({ error: "Invalid date." }, { status: 400 });
    }
    data.date = new Date(changes.date);
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "No editable fields provided." }, { status: 400 });
  }

  // The tag/tags/date are labels owned by the author; only content is gated by
  // the 15-minute editing window + unlock flag.
  const isOwner = entry.ownerSeat === sessionSeat;
  const changingGatedField = data.content !== undefined;
  const allowed = changingGatedField ? canEdit(entry, sessionSeat) : isOwner;

  if (!allowed) {
    return NextResponse.json({ error: "You don't have permission to edit this entry." }, { status: 403 });
  }

  const updated = await prisma.entry.update({
    where: { id },
    data,
    include: { media: true },
  });

  return NextResponse.json({ entry: updated });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  const body = await req.json().catch(() => null);
  const sessionSeat = body && typeof body === "object" ? (body as Record<string, unknown>).sessionSeat : undefined;
  if (!isValidSeat(sessionSeat)) {
    return NextResponse.json({ error: "Invalid seat." }, { status: 400 });
  }

  const entry = await prisma.entry.findUnique({
    where: { id },
    include: { media: true },
  });

  if (!entry || entry.accountId !== session.accountId) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  // RULE: An entry owner can ALWAYS delete their own entries anytime.
  if (entry.ownerSeat !== sessionSeat) {
    return NextResponse.json({ error: "You don't have permission to delete this entry." }, { status: 403 });
  }

  // 1. Delete all physical files from Vercel Blob storage
  for (const item of entry.media) {
    if (item.url) {
      try {
        await del(item.url);
      } catch (err) {
        console.error(`Failed to delete blob for media ID ${item.id}:`, err);
      }
    }
  }

  // 2. Delete media attachment records and the entry from the database
  await prisma.mediaAttachment.deleteMany({ where: { entryId: id } }).catch(() => {});
  await prisma.entry.delete({ where: { id } });

  return NextResponse.json({ ok: true });
}