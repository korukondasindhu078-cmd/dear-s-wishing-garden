-- DEAR S Wishing Garden. Run the whole file once in Supabase > SQL Editor.
-- FIRST: change the phrase on the line marked CHANGE ME.
-- Use 16+ characters: letters, numbers and hyphens only.

create table public.wishes (
  id         uuid primary key default gen_random_uuid(),
  author     text not null check (author in ('me','siddu','ours')),
  message    text not null check (char_length(btrim(message)) between 1 and 500),
  created_at timestamptz not null default now()
);
create index wishes_order on public.wishes (created_at, id);

-- True only when the request carries your secret phrase.
create function public.garden_ok() returns boolean
language sql stable set search_path = '' as $$
  select coalesce(current_setting('request.headers', true)::json ->> 'x-garden', '')
       = 'change-this-to-your-own-phrase'   -- CHANGE ME
$$;

alter table public.wishes enable row level security;

revoke all on public.wishes from anon, authenticated;
grant usage on schema public to anon;
grant select on public.wishes to anon;
grant insert (id, author, message) on public.wishes to anon;
grant execute on function public.garden_ok() to anon;

create policy "read with the phrase" on public.wishes
  for select to anon using (public.garden_ok());
create policy "add with the phrase" on public.wishes
  for insert to anon with check (public.garden_ok());
-- No update or delete policy: released wishes cannot be changed from the website.
