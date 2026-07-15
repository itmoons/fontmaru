alter table public.glyph_inputs add column if not exists vector_data jsonb;
alter table public.glyph_inputs add column if not exists glyph_metrics jsonb not null default '{"advanceWidth":1000,"leftSideBearing":80,"rightSideBearing":80,"baseline":0,"ascender":850,"descender":-150,"xHeight":500,"scaleX":1,"scaleY":1,"translateX":0,"translateY":0,"slant":0}'::jsonb;
alter table public.glyph_inputs add column if not exists editing_mode text not null default 'stroke' check(editing_mode in ('stroke','outline'));
alter table public.glyph_inputs add column if not exists ai_suggestion jsonb;
alter table public.glyph_inputs add column if not exists ai_suggestion_status text not null default 'none' check(ai_suggestion_status in ('none','pending','ready','accepted','rejected'));
alter table public.generated_glyphs add column if not exists glyph_metrics jsonb;
alter table public.generated_glyphs add column if not exists component_metadata jsonb;
comment on column public.glyph_inputs.ai_suggestion is '보조 AI 제안. 사용자가 accepted로 승인하기 전에는 원본 vector_data에 적용하지 않는다.';
