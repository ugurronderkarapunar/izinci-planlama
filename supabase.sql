-- İzinci Planlama: Supabase > SQL Editor'e yapıştır, adresini değiştir, Run.
create or replace function public.yetkili() returns boolean
language sql stable security invoker set search_path = '' as $$
  select coalesce(auth.jwt() ->> 'email', '') = 'SENIN_ADRESIN@gmail.com'
$$;

create table if not exists public.kayit (
  yol text primary key,
  grup text not null,
  veri jsonb not null,
  guncelleme timestamptz not null default now()
);
create index if not exists kayit_grup on public.kayit (grup);

alter table public.kayit enable row level security;
revoke all on public.kayit from anon;
grant select, insert, update, delete on public.kayit to authenticated;
revoke execute on function public.yetkili() from public, anon;
grant execute on function public.yetkili() to authenticated;

drop policy if exists kayit_sahibi on public.kayit;
create policy kayit_sahibi on public.kayit for all to authenticated
  using ((select public.yetkili())) with check ((select public.yetkili()));
