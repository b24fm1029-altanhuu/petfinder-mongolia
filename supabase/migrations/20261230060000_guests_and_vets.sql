-- 1) Бүртгэлгүй хүн нээлттэй заруудыг харна. 2) Малын эмчээс апп дотроос асуух хэсэг (эмч нэмэгдэх хүртэл нуугдмал).

/* ---------- Бүртгэлгүй хүнд харагдах зар ---------- */

-- Хүснэгтийг нээхгүй. Наасан зарын хуудсан дээр байдаг зүйлсийг л эдгээр функц буцаана:
-- эзэн, хаагдсан зар, чат, «харсан» мэдээ гарахгүй. Цэгийг 1 км орчим болгож бүдгэрүүлнэ.
grant usage on schema public to anon;

create function public.guest_reports(south double precision, west double precision, north double precision, east double precision, one uuid default null)
returns table (
  id uuid, kind text, species text, name text, breed text, color text, size text, condition text, description text, place text, photo_path text,
  latitude double precision, longitude double precision, last_seen_at timestamptz
)
language sql stable security definer set search_path = '' as $$
  select r.id, r.kind, r.species, r.name, r.breed, r.color, r.size, r.condition, r.description, r.place, r.photo_path,
    round(r.latitude::numeric, 2)::double precision, round(r.longitude::numeric, 2)::double precision, r.last_seen_at
  from public.reports r
  where r.status = 'open' and (r.id = one or (one is null and r.latitude between south and north and r.longitude between west and east))
  order by r.created_at desc
  limit 200;
$$;
revoke execute on function public.guest_reports from public, authenticated;
grant execute on function public.guest_reports to anon;

/* ---------- Малын эмч ---------- */

-- Эмчийг зөвхөн төслийн эзэн Supabase дээрээс нэмнэ: insert into public.vets (id, name) values ('<эмчийн хэрэглэгчийн id>', '<нэр>');
create table public.vets (
  id uuid primary key references public.profiles on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.vet_cases (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references public.profiles on delete cascade,
  vet uuid not null references public.vets on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  photo_path text not null default '' check (char_length(photo_path) <= 120),
  created_at timestamptz not null default now(),
  check (owner <> vet)
);
create index vet_cases_owner on public.vet_cases (owner, created_at desc);
create index vet_cases_vet on public.vet_cases (vet, created_at desc);

create table public.vet_messages (
  id bigint generated always as identity primary key,
  case_id uuid not null references public.vet_cases on delete cascade,
  sender uuid not null default auth.uid() references public.profiles on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index vet_messages_case on public.vet_messages (case_id, id);
create index vet_messages_sender on public.vet_messages (sender, created_at desc);

create function private.in_case(cid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.vet_cases c where c.id = cid and (select auth.uid()) in (c.owner, c.vet));
$$;
create function private.vet_active(vid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.vets v where v.id = vid and v.active);
$$;
create function private.case_photo(path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.vet_cases c where c.photo_path = path and c.vet = (select auth.uid()));
$$;
revoke execute on function private.in_case, private.vet_active, private.case_photo from public, anon;
grant execute on function private.in_case, private.vet_active, private.case_photo to authenticated;

create function private.before_case() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(new.owner::text, 4));
  if (select count(*) from public.vet_cases where owner = new.owner and created_at > now() - interval '1 day') >= 5 then
    raise exception 'too_many' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger before_case before insert on public.vet_cases for each row execute function private.before_case();

create function private.before_vet_message() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(new.sender::text, 5));
  if (select count(*) from public.vet_messages where sender = new.sender and created_at > now() - interval '1 minute') >= 30 then
    raise exception 'too_many' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger before_vet_message before insert on public.vet_messages for each row execute function private.before_vet_message();

alter table public.vets enable row level security;
alter table public.vet_cases enable row level security;
alter table public.vet_messages enable row level security;

grant select (id, name) on public.vets to authenticated;
create policy "read active vets" on public.vets for select to authenticated using (active or id = (select auth.uid()));

grant select on public.vet_cases to authenticated;
grant insert (vet, body, photo_path) on public.vet_cases to authenticated;
create policy "owner and vet read" on public.vet_cases for select to authenticated using ((select auth.uid()) in (owner, vet));
create policy "ask active vet" on public.vet_cases for insert to authenticated
  with check (owner = (select auth.uid()) and private.vet_active(vet)
    and (photo_path = '' or split_part(photo_path, '/', 1) = (select auth.uid())::text));

grant select on public.vet_messages to authenticated;
grant insert (case_id, body) on public.vet_messages to authenticated;
create policy "case people read" on public.vet_messages for select to authenticated using (private.in_case(case_id));
create policy "case people write" on public.vet_messages for insert to authenticated
  with check (sender = (select auth.uid()) and private.in_case(case_id));

-- Эмчид явуулсан зураг нээлттэй биш: илгээсэн хүн, тэр эмч хоёр л харна.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('vet-photos', 'vet-photos', false, 2097152, array['image/jpeg'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
create policy "read vet photos" on storage.objects for select to authenticated
  using (bucket_id = 'vet-photos' and ((storage.foldername(name))[1] = (select auth.uid())::text or private.case_photo(name)));
create policy "upload own vet photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'vet-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "delete own vet photos" on storage.objects for delete to authenticated
  using (bucket_id = 'vet-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
