-- Platform spec §4.2: "Haftaning dizayneri" = saves + views in the last 7 days.
-- One row per (work, viewer, day); viewer_key is a salted hash (user id, or IP + user agent), never raw data.
create table work_views (
  work_id uuid references works on delete cascade,
  viewer_key text not null,
  day date not null default current_date,
  primary key (work_id, viewer_key, day)
);
create index work_views_day on work_views (day);
alter table work_views enable row level security;
-- No client policies: written and read only by the server (service role).
