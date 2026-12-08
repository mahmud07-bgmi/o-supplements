-- O Supplement shared store state
-- Safe browser access is limited to the signed-in owner by RLS policies below.
create table if not exists public.store_state (
  owner_id uuid primary key references auth.users (id) on delete cascade,
  payload jsonb not null default '{"products":[],"categories":[],"customers":[],"sales":[],"purchases":[],"suppliers":[],"expenses":[]}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.store_state enable row level security;
revoke all on table public.store_state from anon;
grant select, insert, update, delete on table public.store_state to authenticated;

drop policy if exists "Store owners can read their own records" on public.store_state;
create policy "Store owners can read their own records"
  on public.store_state for select to authenticated
  using (auth.uid() = owner_id);

drop policy if exists "Store owners can create their own records" on public.store_state;
create policy "Store owners can create their own records"
  on public.store_state for insert to authenticated
  with check (auth.uid() = owner_id);

drop policy if exists "Store owners can update their own records" on public.store_state;
create policy "Store owners can update their own records"
  on public.store_state for update to authenticated
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

drop policy if exists "Store owners can delete their own records" on public.store_state;
create policy "Store owners can delete their own records"
  on public.store_state for delete to authenticated
  using (auth.uid() = owner_id);

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public'
         and tablename = 'store_state'
     ) then
    alter publication supabase_realtime add table public.store_state;
  end if;
end
$$;

