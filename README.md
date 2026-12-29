# Chitthiya

**Chitthiya** is a private two-seat keepsake journal featuring dual **Scroll** and **Diary** reading/writing views, inline keyword-bound audio memories, and a 15-minute post-save edit lock — built with **Next.js 16**, **React 19**, **TypeScript**, **Tailwind CSS 4**, **TipTap 3**, **Framer Motion**, **Zustand**, **Prisma 7**, **PostgreSQL**, **Vercel Blob**, and **jose** JWT sessions.

- **Live App (Vercel):** [https://letterschitthiya.vercel.app/journal](https://letterschitthiya.vercel.app/journal)

## Architecture Highlights

- **Two-Seat Private Auth**: Single shared account login with independent seat PINs (`USER_ONE` / `USER_TWO`), per-seat lockout tracking, and `HttpOnly` HS256 JWT cookies (`chitthiya_session`).
- **Dual Tactile Surfaces**:
  - **Scroll Mode (`ScrollCanvas`)**: Vertically unrolling aged-parchment scroll with walnut finial rollers, tag-filterable Index drawer, inline writing cue (`Write your letter here…`), and smooth entry transitions.
  - **Diary Mode (`DiaryBook`)**: Closed leather-bound cover opening to an Index and page-flip spreads via `react-pageflip`, safely keyed on entry IDs to support live add/delete without DOM reparenting crashes.
- **Draft-Safe 15-Minute Edit Lock**: New entries remain editable drafts (`lastSavedAt = null`) with no countdown until the author explicitly clicks **Save** (`Ctrl+S`), starting the 15-minute edit window; expired entries can only be unlocked by the partner seat.
- **Inline Keyword Audio Binding**: TipTap custom mark (`audioKeyword`) lets authors highlight any word/phrase to record or upload audio clips to Vercel Blob / PostgreSQL, play on click, replace, or remove inline.
- **PDF & Backup Export**: Client-side PDF export (with optional sound labels), dedicated print route (`/print/[entryId]`), and full journal `.zip` backup download (`/api/export`).

## Data & Flow Diagrams

### Database Schema (Prisma / PostgreSQL)

```mermaid
erDiagram
  ACCOUNT ||--o{ AUTH_IDENTIFIER : has
  ACCOUNT ||--o{ SEAT_CREDENTIAL : has
  ACCOUNT ||--o{ ENTRY : owns
  ENTRY ||--o{ MEDIA_ATTACHMENT : attaches
  SEAT_CREDENTIAL {
    string seat "USER_ONE | USER_TWO"
    string displayName
    string pinHash
    int failedPinAttempts
    datetime lockedUntil
  }
  ENTRY {
    string id
    date date
    string tag
    string_array tags
    text content
    string ownerSeat
    datetime lastSavedAt "null while draft"
    bool unlockedForOwnerEdit
  }
  MEDIA_ATTACHMENT {
    string id
    string keyword "null = entry-level"
    string url
  }
```

### Entry Draft → Save → 15m Lock → Partner Unlock Flow

```mermaid
flowchart LR
  New["+ New Entry\n(content='', lastSavedAt=null)"] --> Draft["Draft Mode\n(no timer running)"]
  Draft -- "Click Save / Ctrl+S" --> Patch["PATCH /api/entries/[id]\nsets lastSavedAt = now()"]
  Patch --> Open["15-Min Edit Window\n(Editable for 15:00)"]
  Open -- "15 min elapsed" --> Locked["Locked Read-Only\n(author cannot edit)"]
  Locked -- "Partner toggles Unlock" --> Perm["PATCH /api/entries/[id]/permission"]
  Perm --> Unlocked["Unlocked for Author Edits"]
```

## Project Structure

```text
.
├── .env.example              # Required environment variable template
├── LICENSE
├── prisma/
│   ├── schema.prisma         # Account, AuthIdentifier, SeatCredential, Entry, MediaAttachment
│   └── migrations/           # Prisma PostgreSQL migrations
├── public/textures/          # Parchment surface texture
└── src/
    ├── app/
    │   ├── (auth)/           # /login, /register
    │   ├── (app)/            # /journal, /settings/{account,media,permissions}
    │   ├── print/[entryId]/  # Server-rendered printable letter view
    │   └── api/              # Route Handlers (auth, account, entries, media, export)
    ├── components/           # diary/, scroll/, entries/, profile/, seat/, ui/
    ├── hooks/                # useEntries store actions
    ├── lib/                  # auth, permissions, prisma, format, sfx
    ├── store/                # Zustand stores (seat, theme, view, filter, toast, sound pref)
    └── types/                # Shared TypeScript & react-pageflip declarations
```

## First-Time User Flow

1. Visit `/register` to create a shared account identifier + password.
2. Configure **User 1** and **User 2** display names and independent PINs.
3. Sign in at `/login` — the PIN entered determines which seat (`USER_ONE` or `USER_TWO`) is active.

## Quick Start

```bash
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate dev
npm run dev
```

*(Uses `next dev --webpack` for local compatibility on Windows paths containing apostrophes.)*

App runs at `http://localhost:3000`.

## Environment Variables (`.env.example`)

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `SESSION_SECRET` | Secret used to sign `HttpOnly` HS256 JWT cookies |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob token for audio clip uploads |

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

## Known Limitations

- Designed as a private two-seat app requiring PostgreSQL + Vercel Blob; not suitable for static GitHub Pages hosting.
- On Windows paths containing apostrophes, Next.js 16 Turbopack may intermittently fail resolving `next/font/google`; local dev uses `--webpack`.

## License

MIT License. See [LICENSE](LICENSE).
