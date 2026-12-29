import { NextResponse } from 'next/server';
import { uploadPrivateMedia } from '@/lib/storage';
import { prisma } from '@/lib/prisma';
import { MediaType } from '@/app/generated/prisma/client';
import { getSession } from '@/lib/auth';
import { canEdit } from '@/lib/permissions';

const MAX_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB
const ALLOWED_AUDIO_TYPES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/mp4',
  'audio/x-m4a',
  'audio/m4a',
  'audio/wav',
  'audio/x-wav',
  'audio/ogg',
  'audio/webm',
  'audio/aac',
  'audio/flac',
]);

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const entryId = formData.get('entryId') as string | null;
    const mediaTypeStr = formData.get('mediaType') as string | null;
    const keyword = formData.get('keyword') as string | null;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }
    if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: 'File must be between 1 byte and 15 MB' },
        { status: 413 }
      );
    }
    if (!ALLOWED_AUDIO_TYPES.has((file.type || '').toLowerCase())) {
      return NextResponse.json(
        { error: 'Unsupported media type. Only audio files are allowed.' },
        { status: 415 }
      );
    }
    if (!entryId) {
      return NextResponse.json({ error: 'Entry ID is required' }, { status: 400 });
    }

    const entry = await prisma.entry.findUnique({ where: { id: entryId } });
    if (!entry || entry.accountId !== session.accountId) {
      return NextResponse.json({ error: 'Entry not found' }, { status: 404 });
    }
    // Seat always comes from the signed session cookie.
    if (!canEdit(entry, session.seat)) {
      return NextResponse.json({ error: 'You do not have permission to attach media to this entry' }, { status: 403 });
    }

    const blob = await uploadPrivateMedia(file, file.name);

    const type = mediaTypeStr === 'MUSIC' ? MediaType.MUSIC : MediaType.SOUND;

    const mediaAttachment = await prisma.mediaAttachment.create({
      data: {
        url: blob.url,
        type: type,
        label: file.name,
        keyword: keyword || null,
        entry: {
          connect: { id: entryId },
        },
      },
    });

    return NextResponse.json(mediaAttachment, { status: 201 });
  } catch (error) {
    console.error('Upload Error:', error);
    return NextResponse.json({ error: 'Failed to upload media' }, { status: 500 });
  }
}