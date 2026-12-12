-- Platform spec §6: organizations, offers, matching cache, applications, contests.
-- Rule (0002): RLS on, select policies only; all writes go through the server (service role).

alter table profiles add column if not exists follower_count int default 0;
alter table profiles add column if not exists services jsonb default '[]';
alter table profiles add column if not exists favorite_work_id uuid references works on delete set null;
alter table profiles add column if not exists favorite_quote text;
alter table profiles add column if not exists badges text[] default '{}';
alter table profiles add column if not exists education_uz text;
alter table works add column if not exists collaborators uuid[] default '{}';
alter table profiles drop constraint if exists profiles_role_check;
alter table profiles add constraint profiles_role_check check (role in ('designer', 'business'));

create table organizations (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null check (slug ~ '^[a-z0-9][a-z0-9-]{1,48}$'),
  name text not null,
  kind text not null check (kind in ('brand', 'atelier', 'factory', 'store', 'event_organizer')),
  city text, founded_year int, size text,
  logo_url text, website text,
  description_uz text, looking_for_uz text,
  tags jsonb, verified boolean default false,
  created_at timestamptz default now()
);

create table org_members (
  org_id uuid references organizations on delete cascade,
  user_id uuid references profiles on delete cascade,
  role text default 'owner' check (role in ('owner', 'member')),
  primary key (org_id, user_id)
);
create index on org_members (user_id);

create table org_news (
  id uuid primary key default gen_random_uuid(),
  org_id uuid references organizations on delete cascade,
  body_uz text not null, published_on date default current_date
);
create index on org_news (org_id, published_on desc);

create table offers (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations on delete cascade,
  created_by uuid references profiles on delete set null,
  type text not null check (type in ('freelance', 'internship', 'fulltime', 'contest', 'fair')),
  status text default 'draft' check (status in ('draft', 'open', 'in_progress', 'closed', 'judged')),
  title_uz text not null,
  raw_request text,
  brief jsonb not null,
  tags jsonb, tags_uz jsonb,
  budget_uzs bigint, deadline date, location_uz text,
  embedding vector(384),
  prize_uz text, banner_path text,
  judge_weight numeric default 0.6 check (judge_weight between 0 and 1),
  submissions_close_at timestamptz,
  published_at timestamptz,
  created_at timestamptz default now()
);
create index on offers using hnsw (embedding vector_cosine_ops);
create index on offers (status, type, published_at desc);
create index on offers (org_id);

create table offer_matches (
  offer_id uuid references offers on delete cascade,
  designer_id uuid references profiles on delete cascade,
  score int not null check (score between 0 and 100),
  why_uz text, work_ids uuid[] default '{}',
  notified_at timestamptz,
  primary key (offer_id, designer_id)
);
create index on offer_matches (designer_id, score desc);

create table applications (
  id uuid primary key default gen_random_uuid(),
  offer_id uuid not null references offers on delete cascade,
  designer_id uuid not null references profiles on delete cascade,
  message_uz text, price_uzs bigint, days int,
  work_ids uuid[] not null default '{}',
  stage text default 'new' check (stage in ('new', 'reviewed', 'interview', 'selected', 'rejected')),
  vote_count int default 0,
  judge_score numeric,
  final_score numeric,
  created_at timestamptz default now(),
  unique (offer_id, designer_id)
);
create index on applications (designer_id);

create table judge_scores (
  application_id uuid references applications on delete cascade,
  judge_id uuid references profiles on delete cascade,
  score int check (score between 1 and 10),
  primary key (application_id, judge_id)
);

create table votes (
  offer_id uuid references offers on delete cascade,
  application_id uuid references applications on delete cascade,
  voter_id uuid references profiles on delete cascade,
  created_at timestamptz default now(),
  primary key (application_id, voter_id)
);
create index on votes (offer_id, voter_id);

-- RLS: select only
alter table organizations enable row level security;
alter table org_members enable row level security;
alter table org_news enable row level security;
alter table offers enable row level security;
alter table offer_matches enable row level security;
alter table applications enable row level security;
alter table judge_scores enable row level security;
alter table votes enable row level security;

create policy organizations_read on organizations for select using (true);
create policy org_members_read on org_members for select using (true);
create policy org_news_read on org_news for select using (true);
create policy offers_read on offers for select using (
  status <> 'draft' or exists (select 1 from org_members m where m.org_id = offers.org_id and m.user_id = auth.uid())
);
create policy offer_matches_read on offer_matches for select using (
  designer_id = auth.uid() or exists (
    select 1 from offers o join org_members m on m.org_id = o.org_id where o.id = offer_id and m.user_id = auth.uid())
);
create policy applications_read on applications for select using (
  designer_id = auth.uid() or exists (
    select 1 from offers o join org_members m on m.org_id = o.org_id where o.id = offer_id and m.user_id = auth.uid())
  or exists (select 1 from offers o where o.id = offer_id and o.type = 'contest' and o.status <> 'draft')
);
create policy judge_scores_read on judge_scores for select using (judge_id = auth.uid());
create policy votes_read_own on votes for select using (voter_id = auth.uid());

-- Designer matching (spec §5.1): aggregate work similarity per designer.
create or replace function match_designers(query_embedding vector(384), filters jsonb, offer_type text, match_count int)
returns table (designer_id uuid, max_sim float, mean_top3 float, open_bonus int, work_ids uuid[])
language sql stable as $$
  with ranked as (
    select w.owner_id, w.id, 1 - (w.embedding <=> query_embedding) as sim,
           row_number() over (partition by w.owner_id order by w.embedding <=> query_embedding) as rn
    from works w join profiles p on p.id = w.owner_id
    where w.status = 'published' and w.visibility = 'public' and w.embedding is not null
      and p.role = 'designer'
      and (filters->>'garment_type' is null or w.tags->>'garment_type' ilike '%' || (filters->>'garment_type') || '%')
      and (filters->>'city' is null or p.city = filters->>'city')
  )
  select r.owner_id,
         max(r.sim),
         avg(r.sim) filter (where r.rn <= 3),
         case when offer_type = any(coalesce(p.open_to, '{}')) or (offer_type = 'contest' and 'contest' = any(coalesce(p.open_to, '{}'))) then 1 else 0 end,
         array_agg(r.id order by r.sim desc) filter (where r.rn <= 3)
  from ranked r join profiles p on p.id = r.owner_id
  group by r.owner_id, p.open_to
  order by max(r.sim) desc
  limit match_count;
$$;
