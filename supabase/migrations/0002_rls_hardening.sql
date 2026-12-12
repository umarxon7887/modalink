-- Platform spec §1.2: tighten RLS. Server writes with the service role; clients only read.

-- works: anyone reads public published works; owner reads own. Link-only pages are served by the server.
drop policy if exists works_read on works;
create policy works_read on works for select using (
  (status = 'published' and visibility = 'public') or owner_id = auth.uid()
);
drop policy if exists works_write on works;

-- versions: readable only when the parent work is readable under the same rule
drop policy if exists versions_read on versions;
create policy versions_read on versions for select using (
  exists (select 1 from works w where w.id = work_id
          and ((w.status = 'published' and w.visibility = 'public') or w.owner_id = auth.uid()))
);
drop policy if exists versions_write on versions;

-- profiles: public read only
drop policy if exists profiles_insert on profiles;
drop policy if exists profiles_update on profiles;

-- saves: own rows, read only
drop policy if exists saves_own on saves;
create policy saves_read_own on saves for select using (user_id = auth.uid());

-- ai_jobs: no client inserts
drop policy if exists ai_jobs_insert on ai_jobs;

-- storage: no direct client writes to the works bucket
drop policy if exists works_files_owner on storage.objects;
create policy works_files_owner_read on storage.objects for select
  using (bucket_id = 'works' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists avatars_write on storage.objects;

-- match_works already filters status='published' and visibility='public'.
-- Rule for every new table (0003+): enable RLS, add select policies only; writes go through the server.
