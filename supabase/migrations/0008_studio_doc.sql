-- Eskiz studio, stage 1 (docs/eskiz-studio/QURISH-TOPSHIRIQ.md §2):
-- one editor with modes; each work keeps its drawing document and the mode it was last left in.
alter table works add column if not exists studio_doc jsonb;
alter table works add column if not exists last_mode text;

do $$ begin
  alter table works add constraint works_last_mode_check check (last_mode is null or last_mode in ('eskiz', 'lekalo', 'ai'));
exception when duplicate_object then null;
end $$;

-- Large drawings go to storage; the document only holds URLs/paths. Guard against runaway rows.
do $$ begin
  alter table works add constraint works_studio_doc_size check (studio_doc is null or pg_column_size(studio_doc) < 2000000);
exception when duplicate_object then null;
end $$;
