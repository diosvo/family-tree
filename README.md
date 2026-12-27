# 🌳 Vietnamese Family Tree

A simple, friendly way to explore a family tree, understand kinship terms, and keep track of lunar memorial days and birthdays.

![Family tree with kinship comparison and person panel](docs/ft.png)

## 💡 Why it’s useful

It helps families remember where they come from, how relatives address one another, and when to gather for memorial days. It keeps family records easy to share and easy to update.

## ✨ Features

**🌿 Tree view**

- Browse the family tree with collapsible branches and quick search.
- Start with the main house or view the whole tree.
- Jump straight to a match by name, courtesy name, or birth year.

**📚 Directory and editing**

- Search and filter relatives by generation level and gender, with birth dates in both solar and lunar calendars.
- Suggest updates to a record and let an admin review them.
- Admins add, edit and remove people, and can download all the data as JSON.
- Share a link to a person, a tab or a search: the address bar keeps the current view.
- Switch between Vietnamese and English anytime.
- Light, dark, or system theme, remembered across visits.

**🗓️ Calendar**

- Track lunar death anniversaries and see upcoming reminders.
- View today’s lunar date and remaining days for each memorial.
- See the birthdays of living relatives in the next 30 days, with the age they turn.
- Share any date by Messages, Zalo or Messenger from your phone, add it to Google Calendar, or download it with reminders the day before and on the day (Apple Calendar, Outlook…). A memorial file covers the next 10 years, since the lunar date moves every year.

**🤝 Kinship**

- Compare any two people and see their relationship in both directions.
- Support Northern and Southern Vietnamese terms of address, switchable in the kinship view (bố/mẹ or ba/má, cụ or ông cố, bác or cô/cậu/dì for a parent's older siblings).

## 🚀 Getting started

```bash
npm install
npm run dev
```

### Environment

| Variable                                   | Purpose                                                                                                                                   |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `ADMIN_PASSCODE`                           | Passcode for the admin sign-in.                                                                                                           |
| `SESSION_SECRET`                           | 32+ random characters, signs the admin session cookie.                                                                                    |
| `BLOB_STORE_ID` or `BLOB_READ_WRITE_TOKEN` | Keeps the data in a private Vercel Blob, `family.json`. Set by Vercel when a Blob store is connected; **without them, data stays local.** |
| `DATA_FILE`                                | Local data file when no Blob store is set (default `.data/family.json`).                                                                  |

⚠️ With a Blob variable in `.env` (e.g. from `vercel env pull`), `npm run dev` reads and writes the **production** data. The e2e tests blank both.

### 💾 Backups

Every save also writes a snapshot, `history/family-<time>.json`, next to `family.json` (in the Blob store, or in `.data/history/` locally). To undo a bad edit, copy a snapshot back over `family.json`. Admins can also download the current data from the Suggestions tab.

## 🧪 Testing

```bash
npm run check      # typecheck, lint, format and unit tests
npm test           # unit tests (Vitest), `npm run test:watch` while editing
npm run test:e2e   # end-to-end tests (Playwright)
```

- **Unit tests** (`src/**/*.test.ts`) cover the kinship terms, lunar calendar, tree helpers, input validation and the store.
- **End-to-end tests** (`e2e/`) start a dev server that keeps its data in `.data/e2e.json`, starting from the seed data (`src/server/seed-data.ts`). Delete that file to start again from the seed. Admin tests need `ADMIN_PASSCODE`; tests that change data only run with `E2E_WRITES=1`.
- A `mobile` Playwright project runs `e2e/mobile.spec.ts` on a phone viewport (Pixel 7): readable tree zoom, bottom panel and sheets, narrow tables.
- CI (`.github/workflows/ci.yml`) runs both on every pull request.

## 🧩 Built with

- [TanStack Start](https://tanstack.com/start) and [TanStack Router](https://tanstack.com/router)
- [React Flow](https://reactflow.dev/)
- [Tailwind CSS](https://tailwindcss.com/) and [shadcn/ui](https://ui.shadcn.com/)
- [Nitro](https://nitro.build/)
