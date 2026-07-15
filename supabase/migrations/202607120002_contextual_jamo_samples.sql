alter table public.font_projects alter column required_character_count set default 186;
alter table public.font_source_pages drop constraint if exists font_source_pages_page_number_check;
alter table public.font_source_pages add constraint font_source_pages_page_number_check check(page_number between 1 and 16);
comment on column public.font_projects.required_character_count is 'contextual-jamo-v3: 한글 96 + 영문/숫자/기호 90 = 186';
