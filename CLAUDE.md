# KY Farms App — Handoff to Claude Code

## Background
This project started as a brainstorm in Claude.ai chat. The user is building an
internal farm management app for **KY Farms**, a mixed operation:
- **Seedlings** (plant nursery — main daily activity, registered by the user's mom)
- **Bee honey** (hives + harvest tracking)
- **Fattening livestock** (weight gain, ADG, cost tracking)

Main user: the farm owner/manager (internal ops). Secondary user: the owner's
mom, who needs to register seedling batches and quantities. UI must be
mobile-friendly and simple enough for a non-technical user.

## Farm members
4 users: owner (the user), mom, dad, brother — all share one farm via `farm_members`.

## Currency
Ethiopian Birr (ETB) — not USD.

## Language
English first, Amharic planned for v1.x. Use next-intl from day one so all strings
are in messages/en.json and Amharic is just messages/am.json when ready.

## What exists right now
A working **single-file React prototype** lives at `ky-farms-app.jsx` in this
folder. It uses:
- React + Tailwind utility classes
- lucide-react icons
- A `window.storage` key-value API for persistence (Claude.ai artifact sandbox)
- Hardcoded seed data so first-open looks alive

### Modules already designed and functional in the prototype
1. **Dashboard ("Today")** — at-a-glance tiles + a dynamically computed
   "Needs your attention" list (overdue hive inspections, seedlings ready
   within 3 days, animals near target weight).
2. **Seedlings** — variety, qty, sown/ready dates, location, notes. The
   simple flow tuned for mom.
3. **Hives & Honey** — hive registry (location, queen age, last inspection,
   health) + a separate harvest log (date, hive, kg, jars, batch code).
4. **Livestock** — animal registry (tag, breed, purchase data, weights,
   target) + per-animal weight logs that auto-compute average daily gain
   and a progress bar to target weight.
5. **Sales & Expenses** — tabbed view with running In/Out/Net totals.

### Design language (worth preserving)
- Warm "field notebook" aesthetic, not sterile SaaS dashboard
- Cream/clay/olive palette: `#f5efe0`, `#faf6ea`, `#e8dfc8`, `#3d4a2a`,
  `#6b8c3a`, `#c9952b`, `#a04030`
- Fraunces serif for headings, Manrope for body
- Large tap targets, bottom nav, modals slide up from bottom on mobile

## Migration goal: real full-stack app
Move from the single-file prototype to a deployable web app with:

### Required for v1
- **Next.js 15 (App Router) + TypeScript**
- **Supabase** for Postgres + Auth + Storage (photo uploads)
- **Multi-user**: owner + mom share the same farm's data. Probably one
  "farm" record with multiple users attached via a `farm_members` table.
- **Auth**: email magic-link is fine; keep it simple
- **Data model**: tables for `farms`, `farm_members`, `seedlings`, `hives`,
  `harvests`, `livestock`, `weight_logs`, `sales`, `expenses`
- **Mobile-first responsive** (the prototype is already designed this way)
- **Deploy target**: Vercel for the app, Supabase hosted for the DB

### Nice-to-have for v1.x (not v1)
- Photo attachments on records (sick animal, hive frame, seedling problem)
- Offline-first with sync (PWA + service worker)
- QR codes on seedling trays / livestock tags
- Weather widget on dashboard
- CSV export for taxes
- Amharic language support

## Suggested build order
1. Scaffold Next.js + Supabase + next-intl ✓
2. Set up Supabase schema and RLS policies
3. Port the design tokens (colors, fonts) from the prototype
4. Build auth + farm/member model first — nothing else works without it
5. Port modules in this order: **Seedlings → Hives → Livestock → Sales → Dashboard**
   (Dashboard last because it aggregates from the others)
6. Deploy to Vercel, add the user + mom + dad + brother

## Supabase credentials
- Project URL: https://nbfvkjgzfpvqgfxzuhwl.supabase.co
- Anon key: sb_publishable_s7i_gB2g_BJxnVATJ4XPxQ_3H2FE_US

## Things the user values
- Simplicity for mom on the seedlings flow
- Real shared data between all family members
- Keep the warm visual design — don't replace it with a generic admin UI

## File to read first
Open `ky-farms-app.jsx` — it's the source of truth for what's been designed
so far. The data shapes in `seedData` are a reasonable starting point for
the database schema.
