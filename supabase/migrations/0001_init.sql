-- ModaLink Studio: spec §6 schema + RLS + search + storage.
create extension if not exists vector;

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  handle text unique not null check (handle ~ '^[a-z0-9][a-z0-9-]{2,29}$'),
  full_name text not null,
  avatar_url text,
  city text,
  school text,
  grad_year int,
  specialties text[] default '{}',
  open_to text[] default '{}',
  contact_url text,
  style_summary jsonb,
  credits_used_today int default 0,
  credits_reset_at date default current_date,
  role text default 'designer' check (role in ('designer', 'business')),
  created_at timestamptz default now()
);

create table works (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles on delete cascade,
  slug text unique,
  title text default 'Nomsiz ish',
  description text,
  garment_type text,
  status text default 'draft' check (status in ('draft', 'published')),
  visibility text default 'public' check (visibility in ('public', 'link')),
  cover_version_id uuid,
  current_version_id uuid,
  story_version_ids uuid[] default '{}',
  tags jsonb,
  tags_uz jsonb,
  advice jsonb,
  embedding vector(384),
  likes_count int default 0,
  published_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table versions (
  id uuid primary key default gen_random_uuid(),
  work_id uuid not null references works on delete cascade,
  parent_id uuid references versions on delete set null,
  kind text not null check (kind in ('sketch', 'render', 'variant', 'edit', 'fabric')),
  image_path text not null,
  mask_path text,
  prompt_uz text,
  prompt_en text,
  params jsonb,
  model text,
  is_starred boolean default false,
  created_at timestamptz default now()
);

create table saves (
  user_id uuid references profiles on delete cascade,
  work_id uuid references works on delete cascade,
  created_at timestamptz default now(),
  primary key (user_id, work_id)
);

create table ai_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles on delete set null,
  work_id uuid references works on delete set null,
  task text,
  model text,
  status text check (status in ('ok', 'error', 'demo')),
  latency_ms int,
  error text,
  created_at timestamptz default now()
);

create index on works using hnsw (embedding vector_cosine_ops);
create index on works (status, published_at desc);
create index on works (owner_id, updated_at desc);
create index on versions (work_id, created_at);
create index on versions (parent_id);
create index on saves (work_id);
create index on ai_jobs (user_id, created_at desc);
create index on ai_jobs (work_id);

create or replace function touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger works_touch before update on works for each row execute function touch_updated_at();

-- ---------- Row level security ----------
alter table profiles enable row level security;
alter table works enable row level security;
alter table versions enable row level security;
alter table saves enable row level security;
alter table ai_jobs enable row level security;

create policy profiles_read on profiles for select using (true);
create policy profiles_insert on profiles for insert with check (auth.uid() = id);
create policy profiles_update on profiles for update using (auth.uid() = id);

-- published works (public or link-only) are readable by anyone who has the id/slug; drafts by owner
create policy works_read on works for select using (status = 'published' or owner_id = auth.uid());
create policy works_write on works for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy versions_read on versions for select using (
  exists (select 1 from works w where w.id = work_id and (w.status = 'published' or w.owner_id = auth.uid()))
);
create policy versions_write on versions for all using (
  exists (select 1 from works w where w.id = work_id and w.owner_id = auth.uid())
) with check (
  exists (select 1 from works w where w.id = work_id and w.owner_id = auth.uid())
);

create policy saves_own on saves for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy ai_jobs_own on ai_jobs for select using (user_id = auth.uid());
create policy ai_jobs_insert on ai_jobs for insert with check (user_id = auth.uid());

-- ---------- Katalog search (spec §6) ----------
-- Only public published works; link-only works never appear (F8).
create or replace function match_works(query_embedding vector(384), filters jsonb, match_count int)
returns table (id uuid, similarity float)
language sql stable as $$
  select w.id, 1 - (w.embedding <=> query_embedding) as similarity
  from works w
  join profiles p on p.id = w.owner_id
  where w.status = 'published'
    and w.visibility = 'public'
    and w.embedding is not null
    and (filters->>'garment_type' is null or w.tags->>'garment_type' ilike '%' || (filters->>'garment_type') || '%')
    and (filters->>'style' is null or exists (
          select 1 from jsonb_array_elements_text(w.tags->'style') s where s ilike (filters->>'style') || '%'))
    and (filters->>'season' is null or (w.tags->'season') ? (filters->>'season'))
    and (filters->'city' is null or jsonb_array_length(filters->'city') = 0 or p.city in (
          select jsonb_array_elements_text(filters->'city')))
  order by w.embedding <=> query_embedding, w.published_at desc
  limit match_count;
$$;

-- ---------- Storage ----------
insert into storage.buckets (id, name, public) values ('works', 'works', false) on conflict do nothing;
insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true) on conflict do nothing;

-- Files live at {owner_id}/{work_id}/{version_id}.png. Server uses the service role and hands out signed URLs;
-- these policies keep direct client access owner-only.
create policy works_files_owner on storage.objects for all
  using (bucket_id = 'works' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'works' and (storage.foldername(name))[1] = auth.uid()::text);
create policy avatars_read on storage.objects for select using (bucket_id = 'avatars');
create policy avatars_write on storage.objects for insert with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
