-- Platform spec §6 (0005): fair events, participants, 10-minute meeting slots. Select-only RLS.
create table events (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title_uz text, description_uz text, cover_path text,
  starts_at timestamptz, ends_at timestamptz, venue_uz text,
  registration_open boolean default true,
  program jsonb
);
create table event_participants (
  event_id uuid references events on delete cascade,
  profile_id uuid references profiles on delete cascade,
  org_id uuid references organizations on delete cascade,
  role text not null check (role in ('designer', 'business')),
  primary key (event_id, profile_id)
);
create table event_slots (
  id uuid primary key default gen_random_uuid(),
  event_id uuid references events on delete cascade,
  org_id uuid references organizations on delete cascade,
  starts_at timestamptz not null,
  booked_by uuid references profiles on delete set null,
  unique (event_id, org_id, starts_at)
);
create index on event_slots (event_id, booked_by);
-- server enforces: one slot per designer per time, at most one slot per business per designer.
-- extra safety net for the second rule:
create unique index event_slots_one_per_org on event_slots (event_id, org_id, booked_by) where booked_by is not null;

alter table events enable row level security;
alter table event_participants enable row level security;
alter table event_slots enable row level security;
create policy events_read on events for select using (true);
create policy event_participants_read on event_participants for select using (true);
create policy event_slots_read on event_slots for select using (true);
