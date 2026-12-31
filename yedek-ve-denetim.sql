-- İzinci Planlama: otomatik yedek + silinemez işlem kaydı.
-- Supabase > SQL Editor'e tamamını yapıştır, Run. Bir kez çalıştırılır (tekrar çalışsa da zarar vermez).

create table if not exists public.yedek (
  id bigint generated always as identity primary key,
  zaman timestamptz not null default now(),
  tur text not null default 'otomatik',
  veri jsonb not null
);
alter table public.yedek enable row level security;
revoke all on public.yedek from anon, authenticated;
grant select, insert on public.yedek to authenticated;
drop policy if exists yedek_oku on public.yedek;
create policy yedek_oku on public.yedek for select to authenticated using ((select public.yetkili()));
drop policy if exists yedek_ekle on public.yedek;
create policy yedek_ekle on public.yedek for insert to authenticated with check ((select public.yetkili()));

create or replace function public.yedek_al(p_tur text) returns bigint
language sql security invoker set search_path = '' as $$
  insert into public.yedek (tur, veri)
  select p_tur, coalesce(jsonb_agg(to_jsonb(k)), '[]'::jsonb) from public.kayit k where k.grup <> 'log'
  returning id
$$;

create or replace function public.geri_don(hedef bigint) returns void
language plpgsql security invoker set search_path = '' as $$
declare v jsonb;
begin
  select y.veri into v from public.yedek y where y.id = hedef;
  if v is null or jsonb_array_length(v) = 0 then raise exception 'yedek yok ya da boş'; end if;
  perform public.yedek_al('geri dönmeden önce');
  delete from public.kayit where grup <> 'log';
  insert into public.kayit select * from jsonb_populate_recordset(null::public.kayit, v);
end
$$;
revoke execute on function public.yedek_al(text) from public, anon;
revoke execute on function public.geri_don(bigint) from public, anon;
grant execute on function public.yedek_al(text) to authenticated;
grant execute on function public.geri_don(bigint) to authenticated;

-- İşlem kaydı: her ekleme/değiştirme/silme, kim ve ne zaman bilgisiyle yazılır. Siteden silinemez.
create table if not exists public.denetim (
  id bigint generated always as identity primary key,
  zaman timestamptz not null default now(),
  kim text, islem text not null, yol text not null, eski jsonb, yeni jsonb
);
alter table public.denetim enable row level security;
revoke all on public.denetim from anon, authenticated;
grant select on public.denetim to authenticated;
drop policy if exists denetim_oku on public.denetim;
create policy denetim_oku on public.denetim for select to authenticated using ((select public.yetkili()));

create schema if not exists ozel;
create or replace function ozel.denetle() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(new.grup, old.grup) = 'log' then return null; end if;
  if tg_op = 'UPDATE' and new.veri = old.veri then return null; end if;
  insert into public.denetim (kim, islem, yol, eski, yeni)
  values (auth.jwt() ->> 'email', tg_op, coalesce(new.yol, old.yol), old.veri, new.veri);
  return null;
end
$$;
revoke execute on function ozel.denetle() from public, anon, authenticated;
create or replace trigger kayit_denetim after insert or update or delete on public.kayit
for each row execute function ozel.denetle();

-- Her gece 03:00 (TR) yedek; 60 günden eski yedekler silinir.
create extension if not exists pg_cron;
select cron.schedule('izinci-gece-yedek', '0 0 * * *',
  $$select public.yedek_al('otomatik'); delete from public.yedek where zaman < now() - interval '60 days';$$);
select public.yedek_al('kurulum');
