alter table public.entries add column if not exists freq real not null default 0;

create index if not exists entries_simplified_prefix_idx on public.entries (simplified text_pattern_ops);

-- "to like (sth)" -> "like"
create or replace function public.clean_sense(s text) returns text
language sql immutable set search_path = public as $$
  select regexp_replace(trim(regexp_replace(lower(s), '\([^)]*\)', '', 'g')), '^(to be |to |a |an |the )', '')
$$;

create table public.senses (
  entry_id bigint not null references public.entries(id) on delete cascade,
  lang text not null,
  pos int not null,
  sense text not null,
  primary key (entry_id, lang, pos)
);
alter table public.senses enable row level security;
create policy "anyone can read senses" on public.senses for select to anon, authenticated using (true);
grant select on public.senses to anon, authenticated;
grant all on public.senses to service_role;

create or replace function public.refresh_senses() returns trigger
language plpgsql set search_path = public as $$
begin
  delete from senses where entry_id = new.entry_id and lang = new.lang;
  insert into senses (entry_id, lang, pos, sense)
    select new.entry_id, new.lang, x.n - 1, clean_sense(x.s)
    from unnest(string_to_array(new.meaning, '; ')) with ordinality x(s, n)
    where clean_sense(x.s) <> '';
  return new;
end $$;
create trigger meanings_refresh_senses after insert or update on public.meanings
  for each row execute function public.refresh_senses();

insert into public.senses (entry_id, lang, pos, sense)
  select m.entry_id, m.lang, x.n - 1, public.clean_sense(x.s)
  from public.meanings m, unnest(string_to_array(m.meaning, '; ')) with ordinality x(s, n)
  where public.clean_sense(x.s) <> '';

create index senses_exact_idx on public.senses (lang, sense text_pattern_ops);
create index senses_words_idx on public.senses using gin (to_tsvector('simple', sense));
drop index if exists public.meanings_text_idx;

create or replace function public.search_dictionary(q text, ui_lang text default 'en', max_results int default 40)
returns table (hanzi text, pinyin text, english text)
language sql stable security invoker set search_path = public
as $$
  with input as (
    select trim(q) as raw,
           clean_sense(q) as en,
           regexp_replace(translate(lower(q), 'āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü', 'aaaaeeeeiiiioooouuuuuuuuu'), '[^a-z]', '', 'g') as py
  ),
  hits as (
    select e.id, 0 as tier, 1.0 as boost from entries e, input i where e.simplified = i.raw or e.traditional = i.raw
    union all
    select s.entry_id, 1, 3.0 / (1 + 0.3 * s.pos) from senses s, input i where s.lang = ui_lang and s.sense = i.en
    union all
    select e.id, 1, 1.0 from entries e, input i where i.py <> '' and e.pinyin_search = i.py
    union all
    select e.id, 2, 1.0 from entries e, input i
      where i.raw !~ '^[ -~]*$' and e.simplified ~>=~ i.raw and e.simplified ~<~ (i.raw || chr(1114111))
    union all
    select s.entry_id, 2, 1.0 / (1 + 0.3 * s.pos) from senses s, input i
      where length(i.en) > 1 and s.lang = ui_lang and to_tsvector('simple', s.sense) @@ phraseto_tsquery('simple', i.en)
    union all
    select e.id, 3, 1.0 from entries e, input i
      where length(i.py) > 1 and e.pinyin_search ~>=~ i.py and e.pinyin_search ~<~ (i.py || '{')
  ),
  best as (select id, min(tier) as tier, max(boost) filter (where tier < 2) as top, max(boost) as boost from hits group by id)
  select e.simplified, e.pinyin, array_to_string((string_to_array(m.meaning, '; '))[1:4], '; ')
  from best b
  join entries e on e.id = b.id
  join meanings m on m.entry_id = e.id and m.lang = ui_lang
  order by b.tier,
    (e.freq + 1e-12) * coalesce(b.top, b.boost)
      * case when m.meaning ~* '^(surname |\(old\)|used in |see |[^;]{0,20}variant of)' then 0.001 else 1 end desc,
    length(e.simplified), e.id
  limit least(max_results, 100);
$$;

-- Used by the frequency import script (secret key only).
create or replace function public.set_frequencies(data jsonb) returns void
language sql security invoker set search_path = public as $$
  update entries e set freq = (d.value)::real from jsonb_each_text(data) d where e.simplified = d.key
$$;
revoke execute on function public.set_frequencies(jsonb) from public, anon, authenticated;
grant execute on function public.set_frequencies(jsonb) to service_role;
