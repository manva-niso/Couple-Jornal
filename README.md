# Chitthiya

**Chitthiya** is a private two-seat keepsake journal featuring dual **Scroll** and **Diary** reading/writing views, inline keyword-bound audio memories, and a 15-minute post-save edit lock — built with **Next.js 16**, **React 19**, **TypeScript**, **Tailwind CSS 4**, **TipTap 3**, **Framer Motion**, **Zustand**, **Prisma 7**, **PostgreSQL**, **Vercel Blob**, and **jose** JWT sessions.

- **Live App (Vercel):** [https://letterschitthiya.vercel.app/journal](https://letterschitthiya.vercel.app/journal)

## Architecture Highlights

- **Two-Seat Private Auth**: Single shared account login with independent seat PINs (`USER_ONE` / `USER_TWO`), per-seat lockout tracking, and `HttpOnly` HS256 JWT cookies (`chitthiya_session`).
- **Dual Tactile Surfaces**:
  - **Scroll Mode (`ScrollCanvas`)**: Vertically unrolling aged-parchment scroll with walnut finial rollers, tag-filterable Index drawer, inline writing cue, and smooth entry transitions.
  - **Diary Mode (`DiaryBook`)**: Closed leather-bound cover opening to an Index and page-flip spreads via `react-pageflip`, safely keyed on entry IDs to support live add/delete without DOM reparenting crashes.
- **Draft-Safe 15-Minute Edit Lock**: New entries remain editable drafts (`lastSavedAt = null`) with no countdown until the author explicitly clicks **Save** (`Ctrl+S`), which starts the 15-minute edit window; expired entries can only be unlocked by the partner seat.
- **Inline Keyword Audio Binding**: TipTap custom mark (`audioKeyword`) lets authors highlight any word/phrase to record or upload audio clips directly to Vercel Blob / PostgreSQL, play on click, replace, or remove inline.
- **PDF & Backup Export**: Client-side PDF export (with optional sound labels), dedicated print route (`/print/[entryId]`), and full journal `.zip` backup download (`/api/export`).

## Project Structure

```text
.
├── prisma/
│   ├── schema.prisma         # Account, AuthIdentifier, SeatCredential, Entry, MediaAttachment
│   └── migrations/           # Prisma PostgreSQL migrations
├── public/textures/          # Parchment surface texture
└── src/
    ├── app/
    │   ├── (auth)/           # /login, /register
    │   ├── (app)/            # /journal, /settings/{account,media,permissions}
    │   ├── print/[entryId]/  # Server-rendered printable letter view
    │   └── api/              # Next.js Route Handlers (auth, account, entries, media, export)
    ├── components/           # diary/, scroll/, entries/, profile/, seat/, ui/
    ├── hooks/                # useEntries store actions
    ├── lib/                  # auth, permissions, prisma, format, sfx
    ├── store/                # Zustand stores (seat, theme, view, filter, toast, sound pref)
    └── types/                # Shared TypeScript & react-pageflip declarations
```

## Quick Start

```bash
npm install
npx prisma generate
npx prisma migrate dev
npm run dev
```

*(Uses `next dev --webpack` for local compatibility on Windows paths containing apostrophes.)*

App runs at `http://localhost:3000`.

## API Endpoints

- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`
- `GET|PATCH /api/account`, `PATCH /api/account/password`
- `GET|POST /api/entries`, `PATCH|DELETE /api/entries/[id]`, `PATCH /api/entries/[id]/permission`
- `GET /api/media`, `POST /api/media/upload`, `GET|DELETE /api/media/[id]`
- `GET /api/export`

## Checks & Build

```bash
npx tsc --noEmit
npm run lint
npm run build
```
