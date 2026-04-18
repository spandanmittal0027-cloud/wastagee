-- Enable RLS
-- ── Profiles ──────────────────────────────────────────────
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text not null,
  full_name text,
  created_at timestamptz default now()
);
alter table public.profiles enable row level security;
create policy "Users can view own profile" on public.profiles for select using (auth.uid() = id);
create policy "Users can update own profile" on public.profiles for update using (auth.uid() = id);

-- ── Messes ────────────────────────────────────────────────
create table if not exists public.messes (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  type text not null check (type in ('Hostel','Cafeteria','Institution','Other')),
  capacity integer not null default 100,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz default now()
);
alter table public.messes enable row level security;
create policy "Anyone authenticated can view messes" on public.messes for select to authenticated using (true);
create policy "Authenticated users can create messes" on public.messes for insert to authenticated with check (auth.uid() = created_by);
create policy "Creator can update mess" on public.messes for update using (auth.uid() = created_by);

-- ── Mess Members ──────────────────────────────────────────
create table if not exists public.mess_members (
  id uuid default gen_random_uuid() primary key,
  mess_id uuid references public.messes(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  role text not null default 'member' check (role in ('admin','member')),
  joined_at timestamptz default now(),
  unique(mess_id, user_id)
);
alter table public.mess_members enable row level security;
create policy "Members can view their memberships" on public.mess_members for select to authenticated using (auth.uid() = user_id);
create policy "Members can join messes" on public.mess_members for insert to authenticated with check (auth.uid() = user_id);

-- ── Food Entries ──────────────────────────────────────────
create table if not exists public.food_entries (
  id uuid default gen_random_uuid() primary key,
  mess_id uuid references public.messes(id) on delete cascade not null,
  date date not null,
  people_served integer not null default 0,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(mess_id, date)
);
alter table public.food_entries enable row level security;
create policy "Mess members can view entries" on public.food_entries for select to authenticated using (
  exists (select 1 from public.mess_members where mess_id = food_entries.mess_id and user_id = auth.uid())
);
create policy "Mess members can insert entries" on public.food_entries for insert to authenticated with check (
  exists (select 1 from public.mess_members where mess_id = food_entries.mess_id and user_id = auth.uid())
);
create policy "Mess members can update entries" on public.food_entries for update using (
  exists (select 1 from public.mess_members where mess_id = food_entries.mess_id and user_id = auth.uid())
);

-- ── Food Items (per entry) ────────────────────────────────
create table if not exists public.food_items (
  id uuid default gen_random_uuid() primary key,
  entry_id uuid references public.food_entries(id) on delete cascade not null,
  name text not null,
  cooked_kg numeric(8,2) not null default 0,
  wasted_kg numeric(8,2) not null default 0,
  check (wasted_kg <= cooked_kg),
  check (cooked_kg >= 0),
  check (wasted_kg >= 0)
);
alter table public.food_items enable row level security;
create policy "Can view items of accessible entries" on public.food_items for select to authenticated using (
  exists (
    select 1 from public.food_entries fe
    join public.mess_members mm on mm.mess_id = fe.mess_id
    where fe.id = food_items.entry_id and mm.user_id = auth.uid()
  )
);
create policy "Can insert items into accessible entries" on public.food_items for insert to authenticated with check (
  exists (
    select 1 from public.food_entries fe
    join public.mess_members mm on mm.mess_id = fe.mess_id
    where fe.id = food_items.entry_id and mm.user_id = auth.uid()
  )
);
create policy "Can update items in accessible entries" on public.food_items for update using (
  exists (
    select 1 from public.food_entries fe
    join public.mess_members mm on mm.mess_id = fe.mess_id
    where fe.id = food_items.entry_id and mm.user_id = auth.uid()
  )
);
create policy "Can delete items in accessible entries" on public.food_items for delete using (
  exists (
    select 1 from public.food_entries fe
    join public.mess_members mm on mm.mess_id = fe.mess_id
    where fe.id = food_items.entry_id and mm.user_id = auth.uid()
  )
);

-- ── Trigger: auto-create profile on signup ────────────────
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name');
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ── Trigger: updated_at on food_entries ──────────────────
create or replace function public.update_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;
create trigger food_entries_updated_at before update on public.food_entries
  for each row execute procedure public.update_updated_at();

-- ── Seed demo data (optional, comment out for production) ─
-- You can run this manually to get started with sample data
