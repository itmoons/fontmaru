create extension if not exists pgcrypto;
create or replace function public.set_updated_at() returns trigger language plpgsql as $$ begin new.updated_at=now(); return new; end $$;

create table public.font_projects (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 display_name text not null, english_name text not null, internal_name text not null unique, creation_method text not null check(creation_method in ('template','draw','upload')),
 status text not null check(status in ('draft','collecting','reviewing','ready','queued','processing','review_required','completed','failed','cancelled')),
 purpose text, visibility text not null default 'private' check(visibility in ('private','public')), required_character_count integer not null default 146,
 completed_character_count integer not null default 0, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz
);
create index font_projects_user_updated_idx on public.font_projects(user_id,updated_at desc) where deleted_at is null;
create unique index font_projects_user_english_idx on public.font_projects(user_id,lower(english_name)) where deleted_at is null;

create table public.font_source_pages (
 id uuid primary key default gen_random_uuid(), project_id uuid not null references public.font_projects(id) on delete cascade, user_id uuid not null references auth.users(id) on delete cascade,
 page_number integer not null check(page_number between 1 and 13), storage_path text not null, original_filename text, mime_type text, file_size bigint,
 upload_status text not null, quality_score numeric, quality_issues jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(project_id,page_number)
);
create index font_source_pages_project_idx on public.font_source_pages(project_id,page_number);

create table public.font_glyphs (
 id uuid primary key default gen_random_uuid(), project_id uuid not null references public.font_projects(id) on delete cascade, user_id uuid not null references auth.users(id) on delete cascade,
 character_index integer not null, character text not null, unicode_value text not null, category text not null check(category in ('hangul','uppercase','lowercase','number','symbol')),
 source_type text not null, source_page_id uuid references public.font_source_pages(id) on delete set null, source_storage_path text, processed_storage_path text, vector_storage_path text,
 status text not null check(status in ('missing','uploaded','extracting','extracted','review_required','approved','rejected')), quality_score numeric, quality_issues jsonb, transform jsonb,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(project_id,unicode_value)
);
create index font_glyphs_project_status_idx on public.font_glyphs(project_id,status);

create table public.font_generation_jobs (
 id uuid primary key default gen_random_uuid(), project_id uuid not null references public.font_projects(id) on delete cascade, user_id uuid not null references auth.users(id) on delete cascade,
 job_type text not null check(job_type in ('extract_pages','normalize_glyphs','build_preview','build_font')), status text not null, progress integer not null default 0 check(progress between 0 and 100),
 current_step text, error_code text, error_message text, input_metadata jsonb, output_metadata jsonb, started_at timestamptz, completed_at timestamptz,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index font_generation_jobs_project_idx on public.font_generation_jobs(project_id,created_at desc);

create table public.font_builds (
 id uuid primary key default gen_random_uuid(), project_id uuid not null references public.font_projects(id) on delete cascade, user_id uuid not null references auth.users(id) on delete cascade,
 version text not null, status text not null, ttf_storage_path text, otf_storage_path text, woff2_storage_path text, preview_storage_path text, validation_result jsonb,
 created_at timestamptz not null default now(), unique(project_id,version)
);
create table public.font_project_versions (
 id uuid primary key default gen_random_uuid(), project_id uuid not null references public.font_projects(id) on delete cascade, user_id uuid not null references auth.users(id) on delete cascade,
 version text not null, snapshot jsonb not null, created_at timestamptz not null default now(), unique(project_id,version)
);

create or replace function public.sync_font_project_progress() returns trigger language plpgsql security definer set search_path=public as $$
declare target_project_id uuid; begin target_project_id:=case when tg_op='DELETE' then old.project_id else new.project_id end; update font_projects set completed_character_count=(select count(*) from font_glyphs where project_id=target_project_id and status<>'missing') where id=target_project_id; return coalesce(new,old); end $$;
create trigger font_glyph_progress after insert or update of status or delete on public.font_glyphs for each row execute function public.sync_font_project_progress();
create trigger font_projects_updated before update on public.font_projects for each row execute function public.set_updated_at();
create trigger font_source_pages_updated before update on public.font_source_pages for each row execute function public.set_updated_at();
create trigger font_glyphs_updated before update on public.font_glyphs for each row execute function public.set_updated_at();
create trigger font_jobs_updated before update on public.font_generation_jobs for each row execute function public.set_updated_at();

alter table public.font_projects enable row level security; alter table public.font_source_pages enable row level security; alter table public.font_glyphs enable row level security;
alter table public.font_generation_jobs enable row level security; alter table public.font_builds enable row level security; alter table public.font_project_versions enable row level security;
do $$ declare t text; begin foreach t in array array['font_projects','font_source_pages','font_glyphs','font_generation_jobs','font_builds','font_project_versions'] loop
 execute format('create policy %I on public.%I for select using (user_id=auth.uid())',t||'_select',t);
 execute format('create policy %I on public.%I for insert with check (user_id=auth.uid())',t||'_insert',t);
 execute format('create policy %I on public.%I for update using (user_id=auth.uid()) with check (user_id=auth.uid())',t||'_update',t);
 execute format('create policy %I on public.%I for delete using (user_id=auth.uid())',t||'_delete',t);
 end loop; end $$;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('font-projects','font-projects',false,31457280,array['image/jpeg','image/png','image/webp','application/pdf','font/ttf','font/otf','font/woff2']) on conflict(id) do update set public=false;
create policy "font storage select own" on storage.objects for select using(bucket_id='font-projects' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "font storage insert own" on storage.objects for insert with check(bucket_id='font-projects' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "font storage update own" on storage.objects for update using(bucket_id='font-projects' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "font storage delete own" on storage.objects for delete using(bucket_id='font-projects' and (storage.foldername(name))[1]=auth.uid()::text);
