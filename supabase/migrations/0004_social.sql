-- Platform spec §6 (0004): follows, conversations, messages, posts, notifications.
-- RLS on; select policies only; all writes through the server (0002 rule).

create table follows (
  follower_id uuid references profiles on delete cascade,
  target_profile_id uuid references profiles on delete cascade,
  target_org_id uuid references organizations on delete cascade,
  created_at timestamptz default now(),
  check ((target_profile_id is null) <> (target_org_id is null))
);
create unique index on follows (follower_id, coalesce(target_profile_id, target_org_id));
create index on follows (target_profile_id);
create index on follows (target_org_id);

create table conversations (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('direct', 'room', 'offer')),
  slug text unique,
  title_uz text, description_uz text,
  offer_id uuid references offers on delete set null,
  pinned jsonb,
  created_by uuid references profiles on delete set null,
  created_at timestamptz default now(),
  last_message_at timestamptz
);

create table conversation_members (
  conversation_id uuid references conversations on delete cascade,
  user_id uuid references profiles on delete cascade,
  last_read_at timestamptz default now(),
  primary key (conversation_id, user_id)
);
create index on conversation_members (user_id);

create table messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations on delete cascade,
  sender_id uuid references profiles on delete set null,
  kind text default 'text' check (kind in ('text', 'work', 'brief', 'ai', 'system')),
  body text, work_ids uuid[], payload jsonb,
  created_at timestamptz default now()
);
create index on messages (conversation_id, created_at);

create table posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid references profiles on delete cascade,
  kind text default 'post' check (kind in ('post', 'seeking_partner', 'wip_poll', 'news')),
  body_uz text, image_paths text[] default '{}', work_ids uuid[] default '{}',
  poll jsonb,
  like_count int default 0, comment_count int default 0,
  created_at timestamptz default now()
);
create index on posts (created_at desc);
create table post_likes (post_id uuid references posts on delete cascade, user_id uuid references profiles on delete cascade, primary key (post_id, user_id));
create table post_comments (id uuid primary key default gen_random_uuid(), post_id uuid references posts on delete cascade, author_id uuid references profiles on delete set null, body_uz text not null, created_at timestamptz default now());
create index on post_comments (post_id, created_at);
create table poll_votes (post_id uuid references posts on delete cascade, user_id uuid references profiles on delete cascade, option_idx int, primary key (post_id, user_id));

create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles on delete cascade,
  kind text not null check (kind in ('message', 'offer_match', 'application', 'stage_change', 'contest_result', 'meeting')),
  title_uz text not null, body_uz text, href text,
  read_at timestamptz, created_at timestamptz default now()
);
create index on notifications (user_id, created_at desc);

alter table follows enable row level security;
alter table conversations enable row level security;
alter table conversation_members enable row level security;
alter table messages enable row level security;
alter table posts enable row level security;
alter table post_likes enable row level security;
alter table post_comments enable row level security;
alter table poll_votes enable row level security;
alter table notifications enable row level security;

create policy follows_read on follows for select using (true);
-- Membership check without RLS recursion (a policy on conversation_members must not query itself).
create or replace function is_conversation_member(conv uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from conversation_members m where m.conversation_id = conv and m.user_id = auth.uid());
$$;
revoke all on function is_conversation_member(uuid) from public;
grant execute on function is_conversation_member(uuid) to anon, authenticated;
-- rooms are public to read; direct/offer chats only to members (membership is granted by the server)
create policy conversations_read on conversations for select using (
  kind = 'room' or is_conversation_member(id)
);
create policy conversation_members_read on conversation_members for select using (
  user_id = auth.uid() or is_conversation_member(conversation_id)
);
create policy messages_read on messages for select using (
  is_conversation_member(conversation_id)
);
create policy posts_read on posts for select using (true);
create policy post_likes_read on post_likes for select using (true);
create policy post_comments_read on post_comments for select using (true);
create policy poll_votes_read_own on poll_votes for select using (user_id = auth.uid());
create policy notifications_read_own on notifications for select using (user_id = auth.uid());

-- Realtime for chat (spec §4.4): clients subscribe to postgres_changes on messages (RLS filters rows).
alter publication supabase_realtime add table messages;
