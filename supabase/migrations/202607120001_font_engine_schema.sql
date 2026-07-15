alter table public.font_projects add column if not exists font_family text;
alter table public.font_projects add column if not exists subfamily text not null default 'Regular';
alter table public.font_projects add column if not exists full_name text;
alter table public.font_projects add column if not exists postscript_name text;
alter table public.font_projects add column if not exists font_version text not null default '1.0';
alter table public.font_projects add column if not exists copyright text;
alter table public.font_projects add column if not exists license_description text;
alter table public.font_projects add column if not exists units_per_em integer not null default 1000 check(units_per_em between 16 and 16384);
alter table public.font_projects add column if not exists ascender integer not null default 800;
alter table public.font_projects add column if not exists descender integer not null default -200;
alter table public.font_projects add column if not exists line_gap integer not null default 0;
alter table public.font_projects add column if not exists progress integer not null default 0 check(progress between 0 and 100);
alter table public.font_projects add column if not exists error_message text;

alter table public.font_source_pages add column if not exists processed_storage_path text;
alter table public.font_source_pages add column if not exists width integer;
alter table public.font_source_pages add column if not exists height integer;
alter table public.font_source_pages add column if not exists content_hash text;
create unique index if not exists source_page_hash_per_project on public.font_source_pages(project_id,content_hash) where content_hash is not null;

alter table public.font_glyphs add column if not exists glyph_name text;
alter table public.font_glyphs add column if not exists unicode_code_point integer;
alter table public.font_glyphs add column if not exists role text check(role in ('initial','medial','final','syllable','latin','symbol'));
alter table public.font_glyphs add column if not exists variant_key text;
alter table public.font_glyphs add column if not exists source_cell_index integer;
alter table public.font_glyphs add column if not exists bitmap_path text;
alter table public.font_glyphs add column if not exists processed_bitmap_path text;
alter table public.font_glyphs add column if not exists svg_path text;
alter table public.font_glyphs add column if not exists advance_width integer not null default 1000;
alter table public.font_glyphs add column if not exists left_side_bearing integer not null default 50;
alter table public.font_glyphs add column if not exists right_side_bearing integer not null default 50;
alter table public.font_glyphs add column if not exists offset_x numeric not null default 0;
alter table public.font_glyphs add column if not exists offset_y numeric not null default 0;
alter table public.font_glyphs add column if not exists scale_x numeric not null default 1;
alter table public.font_glyphs add column if not exists scale_y numeric not null default 1;
alter table public.font_glyphs add column if not exists baseline_offset numeric not null default 0;
alter table public.font_glyphs add column if not exists is_composite boolean not null default false;
alter table public.font_glyphs add column if not exists source_glyph_ids uuid[];
alter table public.font_glyphs add column if not exists validation_errors jsonb not null default '[]'::jsonb;
create index if not exists font_glyphs_variant_idx on public.font_glyphs(project_id,role,variant_key);
create unique index if not exists font_glyphs_codepoint_idx on public.font_glyphs(project_id,unicode_code_point) where unicode_code_point is not null;

alter table public.font_builds add column if not exists build_type text not null default 'full';
alter table public.font_builds add column if not exists progress integer not null default 0;
alter table public.font_builds add column if not exists error_message text;
alter table public.font_builds add column if not exists started_at timestamptz;
alter table public.font_builds add column if not exists completed_at timestamptz;

create table if not exists public.user_fonts(
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 project_id uuid not null references public.font_projects(id) on delete cascade, font_family text not null, display_name text not null,
 ttf_path text, woff2_path text, is_public boolean not null default false, is_favorite boolean not null default false,
 last_used_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(user_id,project_id)
);
create index if not exists user_fonts_recent_idx on public.user_fonts(user_id,last_used_at desc nulls last);
alter table public.user_fonts enable row level security;
create policy "user fonts select own or public" on public.user_fonts for select using(user_id=auth.uid() or is_public=true);
create policy "user fonts insert own" on public.user_fonts for insert with check(user_id=auth.uid());
create policy "user fonts update own" on public.user_fonts for update using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy "user fonts delete own" on public.user_fonts for delete using(user_id=auth.uid());
create trigger user_fonts_updated before update on public.user_fonts for each row execute function public.set_updated_at();
