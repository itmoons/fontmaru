alter table public.font_projects alter column required_character_count set default 558;
alter table public.font_projects add column if not exists sample_mode text not null default 'basic444' check(sample_mode in ('basic444','advanced','custom'));
alter table public.font_projects add column if not exists character_set_id text not null default 'basic444-v1';
alter table public.font_projects add column if not exists template_version text not null default 'FM-BASIC444-V1';
alter table public.font_source_pages drop constraint if exists font_source_pages_page_number_check;
alter table public.font_source_pages add constraint font_source_pages_page_number_check check(page_number between 1 and 200);
alter table public.font_generation_jobs add column if not exists template_version text;
alter table public.font_generation_jobs add column if not exists character_set_id text;
alter table public.font_generation_jobs add column if not exists input_file_hash text;

create table if not exists public.font_job_pages(
 id uuid primary key default gen_random_uuid(),job_id uuid not null references public.font_generation_jobs(id) on delete cascade,user_id uuid not null references auth.users(id) on delete cascade,
 page_number integer not null,detected boolean not null default false,alignment_score numeric,source_path text not null,aligned_path text,status text not null default 'uploaded',created_at timestamptz not null default now(),updated_at timestamptz not null default now(),unique(job_id,page_number)
);
create table if not exists public.font_job_cells(
 id uuid primary key default gen_random_uuid(),job_id uuid not null references public.font_generation_jobs(id) on delete cascade,user_id uuid not null references auth.users(id) on delete cascade,
 global_index integer not null,character text not null,unicode_codepoint integer not null,page_number integer not null,row_index integer not null,column_index integer not null,status text not null default 'uploaded',quality_score numeric,crop_path text,mask_path text,vector_path text,metrics_json jsonb,error_reason text,created_at timestamptz not null default now(),updated_at timestamptz not null default now(),unique(job_id,global_index)
);
create table if not exists public.font_components(
 id uuid primary key default gen_random_uuid(),job_id uuid not null references public.font_generation_jobs(id) on delete cascade,user_id uuid not null references auth.users(id) on delete cascade,
 jamo text not null,jamo_role text not null,layout_context text not null,source_character text not null,quality_score numeric,vector_path text,bounds_json jsonb,anchor_json jsonb,created_at timestamptz not null default now(),unique(job_id,jamo,jamo_role,layout_context)
);
create index if not exists font_job_cells_status_idx on public.font_job_cells(job_id,status,page_number);
create index if not exists font_components_lookup_idx on public.font_components(job_id,jamo_role,jamo,layout_context);
alter table public.font_job_pages enable row level security;alter table public.font_job_cells enable row level security;alter table public.font_components enable row level security;
do $$ declare t text;begin foreach t in array array['font_job_pages','font_job_cells','font_components'] loop execute format('create policy %I on public.%I for select using(user_id=auth.uid())',t||'_select_own',t);execute format('create policy %I on public.%I for insert with check(user_id=auth.uid())',t||'_insert_own',t);execute format('create policy %I on public.%I for update using(user_id=auth.uid()) with check(user_id=auth.uid())',t||'_update_own',t);execute format('create policy %I on public.%I for delete using(user_id=auth.uid())',t||'_delete_own',t);end loop;end $$;
