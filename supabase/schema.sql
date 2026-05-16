-- KY Farms database schema
-- Run this in the Supabase SQL Editor (Dashboard → SQL Editor → New query)

-- ─────────────────────────────────────────
-- FARMS
-- ─────────────────────────────────────────
create table farms (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz default now()
);

-- ─────────────────────────────────────────
-- FARM MEMBERS
-- ─────────────────────────────────────────
create table farm_members (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid references farms(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  role text not null default 'member', -- 'owner' | 'member'
  joined_at timestamptz default now(),
  unique(farm_id, user_id)
);

-- ─────────────────────────────────────────
-- SEEDLINGS
-- ─────────────────────────────────────────
create table seedlings (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid references farms(id) on delete cascade not null,
  variety text not null,
  qty integer not null default 0,
  sown date,
  ready date,
  location text,
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ─────────────────────────────────────────
-- HIVES
-- ─────────────────────────────────────────
create table hives (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid references farms(id) on delete cascade not null,
  name text not null,
  location text,
  queen_age text,
  last_inspection date,
  health text default 'Good', -- 'Strong' | 'Good' | 'Weak' | 'Concerned'
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ─────────────────────────────────────────
-- HARVESTS
-- ─────────────────────────────────────────
create table harvests (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid references farms(id) on delete cascade not null,
  hive_id uuid references hives(id) on delete set null,
  hive_name text, -- denormalized for display if hive is deleted
  date date not null,
  kg numeric(8,2) not null default 0,
  jars integer default 0,
  batch_code text,
  created_at timestamptz default now()
);

-- ─────────────────────────────────────────
-- LIVESTOCK
-- ─────────────────────────────────────────
create table livestock (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid references farms(id) on delete cascade not null,
  tag text not null,
  breed text,
  purchased date,
  purchase_weight numeric(8,2),
  purchase_cost numeric(10,2),
  current_weight numeric(8,2),
  target_weight numeric(8,2),
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ─────────────────────────────────────────
-- WEIGHT LOGS
-- ─────────────────────────────────────────
create table weight_logs (
  id uuid primary key default gen_random_uuid(),
  livestock_id uuid references livestock(id) on delete cascade not null,
  farm_id uuid references farms(id) on delete cascade not null,
  date date not null,
  weight numeric(8,2) not null,
  created_at timestamptz default now()
);

-- ─────────────────────────────────────────
-- SALES
-- ─────────────────────────────────────────
create table sales (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid references farms(id) on delete cascade not null,
  date date not null,
  product text not null,
  qty integer default 0,
  amount_etb numeric(10,2) not null default 0,
  customer text,
  created_at timestamptz default now()
);

-- ─────────────────────────────────────────
-- EXPENSES
-- ─────────────────────────────────────────
create table expenses (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid references farms(id) on delete cascade not null,
  date date not null,
  category text not null,
  item_description text,
  amount_etb numeric(10,2) not null default 0,
  notes text,
  created_at timestamptz default now()
);

-- ─────────────────────────────────────────
-- UPDATED_AT TRIGGER
-- ─────────────────────────────────────────
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger seedlings_updated_at before update on seedlings
  for each row execute function update_updated_at();
create trigger hives_updated_at before update on hives
  for each row execute function update_updated_at();
create trigger livestock_updated_at before update on livestock
  for each row execute function update_updated_at();

-- ─────────────────────────────────────────
-- ROW-LEVEL SECURITY
-- ─────────────────────────────────────────
alter table farms enable row level security;
alter table farm_members enable row level security;
alter table seedlings enable row level security;
alter table hives enable row level security;
alter table harvests enable row level security;
alter table livestock enable row level security;
alter table weight_logs enable row level security;
alter table sales enable row level security;
alter table expenses enable row level security;

-- Helper: is the current user a member of this farm?
create or replace function is_farm_member(fid uuid)
returns boolean as $$
  select exists (
    select 1 from farm_members
    where farm_id = fid and user_id = auth.uid()
  );
$$ language sql security definer stable;

-- farms: members can read their own farm
create policy "farm members can view farm" on farms
  for select using (is_farm_member(id));

-- farm_members: can read their own farm's members
create policy "farm members can view members" on farm_members
  for select using (is_farm_member(farm_id));

-- farm_members: owner can insert new members
create policy "owner can add members" on farm_members
  for insert with check (
    exists (
      select 1 from farm_members
      where farm_id = farm_members.farm_id
        and user_id = auth.uid()
        and role = 'owner'
    )
  );

-- Generic helper for all data tables
-- Members can select/insert/update/delete their farm's data
create policy "members select seedlings" on seedlings for select using (is_farm_member(farm_id));
create policy "members insert seedlings" on seedlings for insert with check (is_farm_member(farm_id));
create policy "members update seedlings" on seedlings for update using (is_farm_member(farm_id));
create policy "members delete seedlings" on seedlings for delete using (is_farm_member(farm_id));

create policy "members select hives" on hives for select using (is_farm_member(farm_id));
create policy "members insert hives" on hives for insert with check (is_farm_member(farm_id));
create policy "members update hives" on hives for update using (is_farm_member(farm_id));
create policy "members delete hives" on hives for delete using (is_farm_member(farm_id));

create policy "members select harvests" on harvests for select using (is_farm_member(farm_id));
create policy "members insert harvests" on harvests for insert with check (is_farm_member(farm_id));
create policy "members update harvests" on harvests for update using (is_farm_member(farm_id));
create policy "members delete harvests" on harvests for delete using (is_farm_member(farm_id));

create policy "members select livestock" on livestock for select using (is_farm_member(farm_id));
create policy "members insert livestock" on livestock for insert with check (is_farm_member(farm_id));
create policy "members update livestock" on livestock for update using (is_farm_member(farm_id));
create policy "members delete livestock" on livestock for delete using (is_farm_member(farm_id));

create policy "members select weight_logs" on weight_logs for select using (is_farm_member(farm_id));
create policy "members insert weight_logs" on weight_logs for insert with check (is_farm_member(farm_id));
create policy "members update weight_logs" on weight_logs for update using (is_farm_member(farm_id));
create policy "members delete weight_logs" on weight_logs for delete using (is_farm_member(farm_id));

create policy "members select sales" on sales for select using (is_farm_member(farm_id));
create policy "members insert sales" on sales for insert with check (is_farm_member(farm_id));
create policy "members update sales" on sales for update using (is_farm_member(farm_id));
create policy "members delete sales" on sales for delete using (is_farm_member(farm_id));

create policy "members select expenses" on expenses for select using (is_farm_member(farm_id));
create policy "members insert expenses" on expenses for insert with check (is_farm_member(farm_id));
create policy "members update expenses" on expenses for update using (is_farm_member(farm_id));
create policy "members delete expenses" on expenses for delete using (is_farm_member(farm_id));
