alter table public.font_projects add column if not exists description text;
alter table public.font_projects add column if not exists mode text not null default 'full' check(mode in ('quick','full'));
alter table public.font_projects add column if not exists style_settings jsonb not null default '{"weight":50,"roundness":50,"slant":0,"glyphScale":100,"letterSpacing":0,"lineHeight":1.5,"smoothing":50,"handwritingFidelity":80}'::jsonb;
alter table public.font_projects add column if not exists completed_at timestamptz;

create table if not exists public.profiles(id uuid primary key references auth.users(id) on delete cascade, display_name text, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table if not exists public.sample_sets(id uuid primary key default gen_random_uuid(), name text not null, version text not null unique, mode text not null, is_active boolean not null default true, created_at timestamptz not null default now());
create table if not exists public.sample_glyphs(id uuid primary key default gen_random_uuid(), sample_set_id uuid not null references public.sample_sets(id) on delete cascade, character text not null, unicode_value text not null, category text not null, glyph_order integer not null, required boolean not null default true, description text, unique(sample_set_id,unicode_value));
create table if not exists public.glyph_inputs(id uuid primary key default gen_random_uuid(), project_id uuid not null references public.font_projects(id) on delete cascade, user_id uuid not null references auth.users(id) on delete cascade, sample_glyph_id uuid references public.sample_glyphs(id), character text not null, unicode_value text not null, input_type text not null, stroke_data jsonb, image_path text, thumbnail_path text, validation_status text not null default 'pending', validation_score numeric, validation_issues jsonb, version integer not null default 1, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(project_id,unicode_value,version));
create table if not exists public.upload_batches(id uuid primary key default gen_random_uuid(), project_id uuid not null references public.font_projects(id) on delete cascade, user_id uuid not null references auth.users(id) on delete cascade, batch_type text not null, original_path text, status text not null default 'uploaded', page_count integer, metadata jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table if not exists public.generated_glyphs(id uuid primary key default gen_random_uuid(), project_id uuid not null references public.font_projects(id) on delete cascade, user_id uuid not null references auth.users(id) on delete cascade, character text not null, unicode_value text not null, image_path text, vector_path text, status text not null default 'generated', quality_score numeric, metadata jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(project_id,unicode_value));
create table if not exists public.glyph_revisions(id uuid primary key default gen_random_uuid(), generated_glyph_id uuid not null references public.generated_glyphs(id) on delete cascade, project_id uuid not null references public.font_projects(id) on delete cascade, user_id uuid not null references auth.users(id) on delete cascade, revision integer not null, source_path text, metadata jsonb, created_at timestamptz not null default now(), unique(generated_glyph_id,revision));
create table if not exists public.font_licenses(id uuid primary key default gen_random_uuid(), project_id uuid not null references public.font_projects(id) on delete cascade, user_id uuid not null references auth.users(id) on delete cascade, usage_type text not null, license_text text, accepted_at timestamptz, created_at timestamptz not null default now());
create table if not exists public.project_events(id uuid primary key default gen_random_uuid(), project_id uuid not null references public.font_projects(id) on delete cascade, user_id uuid references auth.users(id) on delete set null, event_type text not null, payload jsonb, created_at timestamptz not null default now());

alter table public.font_generation_jobs add column if not exists attempt_count integer not null default 0;
alter table public.font_generation_jobs add column if not exists locked_at timestamptz;
alter table public.font_generation_jobs add column if not exists worker_id text;
create unique index if not exists one_active_font_job_per_project on public.font_generation_jobs(project_id) where status in ('queued','processing');
create index if not exists glyph_inputs_project_status_idx on public.glyph_inputs(project_id,validation_status);
create index if not exists generated_glyphs_project_status_idx on public.generated_glyphs(project_id,status);
create index if not exists project_events_project_created_idx on public.project_events(project_id,created_at desc);

alter table public.profiles enable row level security; alter table public.sample_sets enable row level security; alter table public.sample_glyphs enable row level security; alter table public.glyph_inputs enable row level security; alter table public.upload_batches enable row level security; alter table public.generated_glyphs enable row level security; alter table public.glyph_revisions enable row level security; alter table public.font_licenses enable row level security; alter table public.project_events enable row level security;
create policy "profiles own" on public.profiles for all using(id=auth.uid()) with check(id=auth.uid());
create policy "sample sets read" on public.sample_sets for select to authenticated using(is_active=true);
create policy "sample glyphs read" on public.sample_glyphs for select to authenticated using(exists(select 1 from public.sample_sets s where s.id=sample_set_id and s.is_active));
do $$ declare t text; begin foreach t in array array['glyph_inputs','upload_batches','generated_glyphs','glyph_revisions','font_licenses','project_events'] loop
 execute format('create policy %I on public.%I for select using (user_id=auth.uid())',t||'_select_own',t);
 execute format('create policy %I on public.%I for insert with check (user_id=auth.uid())',t||'_insert_own',t);
 execute format('create policy %I on public.%I for update using (user_id=auth.uid()) with check (user_id=auth.uid())',t||'_update_own',t);
 execute format('create policy %I on public.%I for delete using (user_id=auth.uid())',t||'_delete_own',t);
 end loop; end $$;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
('font-source-private','font-source-private',false,31457280,array['image/jpeg','image/png','image/webp','application/pdf','application/json']),
('font-template-private','font-template-private',false,10485760,array['application/pdf']),
('font-build-private','font-build-private',false,52428800,array['font/ttf','font/otf','font/woff2','text/css']),
('font-preview-private','font-preview-private',false,10485760,array['image/png','image/webp','font/woff2']) on conflict(id) do update set public=false;
do $$ declare b text; begin foreach b in array array['font-source-private','font-template-private','font-build-private','font-preview-private'] loop
 execute format('create policy %I on storage.objects for select using (bucket_id=%L and (storage.foldername(name))[1]=auth.uid()::text)',b||'_select_own',b);
 execute format('create policy %I on storage.objects for insert with check (bucket_id=%L and (storage.foldername(name))[1]=auth.uid()::text)',b||'_insert_own',b);
 execute format('create policy %I on storage.objects for update using (bucket_id=%L and (storage.foldername(name))[1]=auth.uid()::text)',b||'_update_own',b);
 execute format('create policy %I on storage.objects for delete using (bucket_id=%L and (storage.foldername(name))[1]=auth.uid()::text)',b||'_delete_own',b);
 end loop; end $$;
