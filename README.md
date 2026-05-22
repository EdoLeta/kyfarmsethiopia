# KY Farms — Field Journal

A mobile-first farm management app built for a small family operation in Ethiopia. Designed to feel like a warm field notebook, not a sterile dashboard.

---

## What it is

KY Farms is an internal tool used daily by 4 family members to manage three areas of the farm:

- **Seedlings** — track plant batches from sowing through to sale-ready, with status, quantity, location, and photos
- **Hives & Honey** — register beehives, log inspections, and record honey harvests by batch
- **Livestock** — track animals by weight gain, health, and purchase cost; log tape measurements (heart girth × body length) to estimate weight without a scale

Sales and expenses are tracked separately, with income broken down by category (Plants, Honey, Livestock) and linked back to specific registered items.

---

## Features

- **Bilingual** — full English and Amharic (አማርኛ) support, toggleable in Settings
- **Offline-first writes** — records queue locally when offline and sync on reconnect
- **Guest mode** — anonymous sign-in for testers, no account needed
- **Tape measurement tracker** — estimates live weight from heart girth and body length using the Livestock formula (`HG² × BL / 300`), with measurement history and photo timeline per animal
- **Weight log history** — every scale weigh-in is stored and shown as a table with gain/loss deltas
- **Category-aware sales form** — when logging a sale, item picker is populated with registered seedling varieties, hives, or animals depending on the category selected
- **Micro-animations** — staggered card entrances, count-up dashboard tiles, spring modals, ripple + haptic on buttons, weight bounce, overdue shake
- **Photo attachments** — hives, harvests, seedling batches, animals, and measurements all support photos via Supabase Storage

---

## Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 15 (App Router, Turbopack) |
| Language | TypeScript |
| Styling | Tailwind CSS |
| Backend | Supabase (Postgres + Auth + Storage) |
| Auth | Magic-link email + anonymous guest mode |
| i18n | next-intl + custom LanguageContext |
| Fonts | Fraunces (serif headings) + Manrope (body) |

---

## Design language

Warm "field notebook" aesthetic — cream and clay backgrounds, olive greens, large tap targets, bottom navigation, modals that slide up from the bottom on mobile.

Palette: `#F7F5ED` · `#2F3A28` · `#5F8D34` · `#A94E2D` · `#C9952B`

---

## Running locally

```bash
npm install
npm run dev
```

Requires a `.env.local` with:

```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
```

The database schema lives in `supabase/schema.sql`. Run it once in the Supabase SQL Editor, then run the migrations in `supabase/migrations/` in order.

---

## Project structure

```
app/
  (app)/          # Auth-protected routes
    dashboard/    # Today overview
    seedlings/    # Plant nursery
    hives/        # Beehives & harvests
    livestock/    # Animals & fattening tracker
    sales/        # Sales & expenses
  login/          # Magic-link + guest sign-in
  auth/           # Supabase auth callbacks
components/       # Shared UI primitives (Card, Modal, Btn, Field…)
lib/              # Supabase clients, i18n, offline queue, date utils
supabase/         # Schema + migrations
```
