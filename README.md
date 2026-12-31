# Chitthiya

[![CI](https://github.com/manva-niso/Couple-Jornal/actions/workflows/ci.yml/badge.svg)](https://github.com/manva-niso/Couple-Jornal/actions/workflows/ci.yml)

**Chitthiya** is a private two-seat keepsake journal featuring dual **Scroll** and **Diary** reading/writing views, inline keyword-bound audio memories, and a 15-minute post-save edit lock — built with **Next.js 16**, **React 19**, **TypeScript**, **Tailwind CSS 4**, **TipTap 3**, **Framer Motion**, **Zustand**, **Prisma 7**, **PostgreSQL**, **Vercel Blob**, **`sanitize-html`**, and **jose** JWT sessions.

- **Live App (Vercel):** [https://letterschitthiya.vercel.app/journal](https://letterschitthiya.vercel.app/journal)

## Screenshots

| Login (Two-Seat PIN Auth) | Scroll Mode |
| :---: | :---: |
| ![Login](docs/screenshots/login.png) | ![Scroll Mode](docs/screenshots/journal-scroll.png) |

| Diary Mode (Hardcover View) | Account & Seat Isolation |
| :---: | :---: |
| ![Diary Mode](docs/screenshots/journal-diary.png) | ![Account Settings](docs/screenshots/settings-account.png) |

| Permissions & 15-Min Edit Window | Media Library |
| :---: | :---: |
| ![Permissions](docs/screenshots/settings-permissions.png) | ![Media Library](docs/screenshots/settings-media.png) |

| Printable Letter View |
| :---: |
| ![Print View](docs/screenshots/print-view.png) |

## Architecture Highlights

- **Security & Seat Enforcement**: All 6 mutating API routes derive the acting seat strictly from the signed `HttpOnly` JWT cookie (`session.seat`, never client-supplied `sessionSeat`). Server-side HTML sanitization uses **`sanitize-html`** (allowlisting `span[data-audio-id]` while blocking `<img/src=x/onerror=alert(1)>`, `<script>`, `<svg onload>`, and `javascript:` links), paired with a live **Content-Security-Policy** header, security headers, and 15 MB audio-only MIME upload validation.
- **Resilience & Accessibility**: Monotonic revision guard against stale `PATCH` clobbering, `localStorage` unsaved draft recovery (`EntryEditor.tsx`), `@media (prefers-reduced-motion: reduce)`, and green GitHub Actions CI (`tsc`, `eslint`, `next build` 18/18 pages).
- **Two-Seat Private Auth**: Single shared account login with independent seat PINs (`USER_ONE` / `USER_TWO`) and per-seat lockout tracking.
- **Dual Tactile Surfaces**: **Scroll Mode (`ScrollCanvas`)** with walnut finial rollers and **Diary Mode (`DiaryBook`)** with `react-pageflip`, safely keyed on entry IDs.
- **Draft-Safe 15-Minute Edit Lock & Inline Audio Binding**: New entries remain drafts (`lastSavedAt = null`) until saved; TipTap custom mark (`audioKeyword`) binds clips via `data-audio-id`.
- **PDF & Backup Export**: Client-side PDF export, print route (`/print/[entryId]`, sanitized), and full `.zip` backup (`/api/export`).

> **Known limitations / backlog:** Add automated Vitest tests (edit lock, `sanitize-html`, seat-spoofing rejection), untrack committed `src/app/generated/` Prisma files, add a read-only demo/guest preview, and consider renaming repo from `Couple-Jornal` to `chitthiya-journal`.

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
