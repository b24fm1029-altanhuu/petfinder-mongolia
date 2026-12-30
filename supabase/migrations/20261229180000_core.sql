-- PetFinder: бүртгэл, зар, харсан мэдээ, чат.
-- Репо нээлттэй, publishable түлхүүр апп дотор байдаг тул хамгаалалт бүхэлдээ энэ файлд байна:
--   * хүснэгт бүр row level security-тэй, anon (нэвтрээгүй) хүнд юу ч нээгээгүй;
--   * аппад хэрэгтэй багана, үйлдлийг л authenticated-д нээсэн;
--   * утасны дугаар серверт огт хадгалагдахгүй.

revoke all on schema public from anon;
revoke all on all tables in schema public from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
grant usage on schema public to authenticated;

-- Апп дууддаггүй туслах функцууд. Data API-аар харагдахгүй.
create schema private;
revoke all on schema private from public;
grant usage on schema private to authenticated;
alter default privileges in schema private revoke execute on functions from public;

/* ---------- Хүснэгтүүд ---------- */

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 40),
  district text not null default '' check (char_length(district) <= 40),
  created_at timestamptz not null default now()
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references public.profiles on delete cascade,
  kind text not null check (kind in ('lost', 'found')),
  species text not null check (species in ('dog', 'cat')),
  name text not null default '' check (char_length(name) <= 40),
  breed text not null default '' check (char_length(breed) <= 80),
  color text not null default '' check (char_length(color) <= 80),
  size text not null default '' check (char_length(size) <= 20),
  condition text not null default '' check (char_length(condition) <= 40),
  description text not null default '' check (char_length(description) <= 500),
  place text not null check (char_length(btrim(place)) between 1 and 120),
  photo_path text not null check (char_length(photo_path) <= 120),
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  approx boolean not null default true,
  last_seen_at timestamptz not null,
  status text not null default 'open' check (status in ('open', 'closed')),
  closed_at timestamptz,
  created_at timestamptz not null default now()
);
create index reports_open_place on public.reports (latitude, longitude) where status = 'open';
create index reports_owner on public.reports (owner, created_at desc);

create table public.sightings (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports on delete cascade,
  reporter uuid not null default auth.uid() references public.profiles on delete cascade,
  place text not null check (char_length(btrim(place)) between 1 and 120),
  note text not null default '' check (char_length(note) <= 300),
  seen_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index sightings_report on public.sightings (report_id, seen_at desc);
create index sightings_reporter on public.sightings (reporter, created_at desc);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports on delete cascade,
  owner uuid not null references public.profiles on delete cascade,
  guest uuid not null references public.profiles on delete cascade,
  owner_read_at timestamptz not null default now(),
  guest_read_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (report_id, guest),
  check (owner <> guest)
);
create index conversations_owner on public.conversations (owner);
create index conversations_guest on public.conversations (guest);

create table public.messages (
  id bigint generated always as identity primary key,
  conversation_id uuid not null references public.conversations on delete cascade,
  sender uuid not null default auth.uid() references public.profiles on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index messages_conversation on public.messages (conversation_id, id desc);
create index messages_sender on public.messages (sender, created_at desc);

create table public.blocks (
  blocker uuid not null references public.profiles on delete cascade,
  blocked uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked)
);

/* ---------- Туслах функцууд ---------- */

create function private.in_conversation(cid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.conversations c where c.id = cid and (select auth.uid()) in (c.owner, c.guest));
$$;

create function private.blocked_between(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.blocks where (blocker, blocked) in ((a, b), (b, a)));
$$;

create function private.can_send(cid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.conversations c
    where c.id = cid and (select auth.uid()) in (c.owner, c.guest) and not private.blocked_between(c.owner, c.guest)
  );
$$;

create function private.owns_report(rid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.reports r where r.id = rid and r.owner = (select auth.uid()));
$$;

/** Чатлаж байгаа, эсвэл «харсан» гэж мэдээлсэн хүн хаагдсан зарыг ч харна. */
create function private.takes_part(rid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.conversations c where c.report_id = rid and c.guest = (select auth.uid()))
    or exists (select 1 from public.sightings s where s.report_id = rid and s.reporter = (select auth.uid()));
$$;

create function private.can_sight(rid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.reports r
    where r.id = rid and r.kind = 'lost' and r.status = 'open' and not private.blocked_between(r.owner, (select auth.uid()))
  );
$$;

grant execute on all functions in schema private to authenticated;

/* ---------- Триггерүүд ---------- */

-- Бүртгүүлэхэд нэр, дүүргийг нь профайлд хуулна.
create function private.new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name, district) values (
    new.id,
    coalesce(nullif(left(btrim(new.raw_user_meta_data ->> 'name'), 40), ''), 'Хэрэглэгч'),
    left(coalesce(new.raw_user_meta_data ->> 'district', ''), 40)
  );
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function private.new_user();

-- Байршлыг ойролцоогоор 100 м болгож бүдгэрүүлнэ: гэрийн яг хаяг гарахгүй. Спам зарыг хязгаарлана.
create function private.before_report() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(new.owner::text, 1));
  if (select count(*) from public.reports where owner = new.owner and created_at > now() - interval '1 day') >= 10 then
    raise exception 'too_many' using errcode = 'P0001';
  end if;
  new.latitude := round(new.latitude::numeric, 3);
  new.longitude := round(new.longitude::numeric, 3);
  new.last_seen_at := least(new.last_seen_at, now());
  return new;
end $$;
create trigger before_report before insert on public.reports for each row execute function private.before_report();

create function private.before_sighting() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(new.reporter::text, 2));
  if (select count(*) from public.sightings where reporter = new.reporter and created_at > now() - interval '1 hour') >= 20 then
    raise exception 'too_many' using errcode = 'P0001';
  end if;
  new.seen_at := least(new.seen_at, now());
  return new;
end $$;
create trigger before_sighting before insert on public.sightings for each row execute function private.before_sighting();

create function private.before_message() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(new.sender::text, 3));
  if (select count(*) from public.messages where sender = new.sender and created_at > now() - interval '1 minute') >= 30 then
    raise exception 'too_many' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger before_message before insert on public.messages for each row execute function private.before_message();

/* ---------- Хандах эрх ---------- */

alter table public.profiles enable row level security;
alter table public.reports enable row level security;
alter table public.sightings enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.blocks enable row level security;

grant select, update (name, district) on public.profiles to authenticated;
create policy "own profile" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "edit own profile" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

grant select, delete on public.reports to authenticated;
grant insert (kind, species, name, breed, color, size, condition, description, place, photo_path, latitude, longitude, approx, last_seen_at)
  on public.reports to authenticated;
create policy "read open reports" on public.reports for select to authenticated
  using (status = 'open' or owner = (select auth.uid()) or private.takes_part(id));
create policy "add own report" on public.reports for insert to authenticated
  with check (owner = (select auth.uid()) and split_part(photo_path, '/', 1) = (select auth.uid())::text);
create policy "delete own report" on public.reports for delete to authenticated using (owner = (select auth.uid()));

-- «Харсан» мэдээг зөвхөн илгээсэн хүн ба зарын эзэн харна.
grant select on public.sightings to authenticated;
grant insert (report_id, place, note, seen_at) on public.sightings to authenticated;
create policy "reporter and owner read" on public.sightings for select to authenticated
  using (reporter = (select auth.uid()) or private.owns_report(report_id));
create policy "add sighting" on public.sightings for insert to authenticated
  with check (reporter = (select auth.uid()) and private.can_sight(report_id));

grant select on public.messages to authenticated;
grant insert (conversation_id, body) on public.messages to authenticated;
create policy "participants read" on public.messages for select to authenticated using (private.in_conversation(conversation_id));
create policy "participants write" on public.messages for insert to authenticated
  with check (sender = (select auth.uid()) and private.can_send(conversation_id));

-- conversations, blocks: аппад шууд нээхгүй, доорх функцуудаар л ажиллана.

/* ---------- Аппын дууддаг функцууд ---------- */

/** Зарын эзэнтэй чат нээнэ. sighting өгвөл эзэн нь харсан хүнтэйгээ чат нээнэ. */
create function public.start_chat(report uuid, sighting uuid default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  r public.reports;
  other uuid := me;
  cid uuid;
begin
  if me is null then raise exception 'not_allowed'; end if;
  select * into r from public.reports where id = report;
  if r.id is null then raise exception 'not_found'; end if;
  if r.owner = me then
    select s.reporter into other from public.sightings s where s.id = sighting and s.report_id = r.id;
    if other is null or other = me then raise exception 'not_allowed'; end if;
  end if;
  select c.id into cid from public.conversations c where c.report_id = r.id and c.guest = other;
  if cid is not null then return cid; end if;
  if r.status <> 'open' then raise exception 'closed'; end if;
  if private.blocked_between(r.owner, other) then raise exception 'blocked'; end if;
  if me = other and (select count(*) from public.conversations c where c.guest = me and c.created_at > now() - interval '1 day') >= 30 then
    raise exception 'too_many';
  end if;
  insert into public.conversations (report_id, owner, guest) values (r.id, r.owner, other)
    on conflict (report_id, guest) do update set report_id = excluded.report_id
    returning id into cid;
  return cid;
end $$;

/** Миний чатууд. Мессежгүй хоосон чатыг зөвхөн нэрээр нь дуудахад харуулна. */
create function public.my_chats(chat uuid default null) returns table (
  id uuid, report_id uuid, i_own boolean, other_name text, report_kind text, report_species text, report_name text, report_breed text,
  report_photo text, report_status text, last_body text, last_at timestamptz, last_mine boolean, unread integer, i_blocked boolean, blocked boolean
)
language sql stable security definer set search_path = '' as $$
  select c.id, r.id, c.owner = u.me, p.name, r.kind, r.species, r.name, r.breed, r.photo_path, r.status,
    m.body, m.created_at, m.sender = u.me,
    (select count(*)::integer from public.messages x
      where x.conversation_id = c.id and x.sender <> u.me and x.created_at > case when c.owner = u.me then c.owner_read_at else c.guest_read_at end),
    exists (select 1 from public.blocks b where b.blocker = u.me and b.blocked = p.id),
    private.blocked_between(c.owner, c.guest)
  from (select auth.uid() as me) u
  join public.conversations c on u.me in (c.owner, c.guest)
  join public.reports r on r.id = c.report_id
  join public.profiles p on p.id = case when c.owner = u.me then c.guest else c.owner end
  left join lateral (select * from public.messages x where x.conversation_id = c.id order by x.id desc limit 1) m on true
  where (chat is null and m.id is not null) or c.id = chat
  order by m.created_at desc nulls last
  limit 100;
$$;

create function public.read_chat(chat uuid) returns void
language sql security definer set search_path = '' as $$
  update public.conversations c set
    owner_read_at = case when c.owner = auth.uid() then clock_timestamp() else c.owner_read_at end,
    guest_read_at = case when c.guest = auth.uid() then clock_timestamp() else c.guest_read_at end
  where c.id = chat and auth.uid() in (c.owner, c.guest);
$$;

create function public.set_blocked(chat uuid, value boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare other uuid;
begin
  select case when c.owner = auth.uid() then c.guest else c.owner end into other
    from public.conversations c where c.id = chat and auth.uid() in (c.owner, c.guest);
  if other is null then raise exception 'not_allowed'; end if;
  if value then insert into public.blocks (blocker, blocked) values (auth.uid(), other) on conflict do nothing;
  else delete from public.blocks where blocker = auth.uid() and blocked = other;
  end if;
end $$;

create function public.close_report(report uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.reports set status = 'closed', closed_at = now() where id = report and owner = auth.uid() and status = 'open';
  if not found then raise exception 'not_found'; end if;
end $$;

/** Бүртгэл болон түүнтэй холбоотой бүх мөрийг устгана. Зургуудыг апп эхэлж устгасан байна. */
create function public.delete_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not_allowed'; end if;
  delete from auth.users where id = auth.uid();
end $$;

revoke execute on all functions in schema public from public, anon;
grant execute on function public.start_chat, public.my_chats, public.read_chat, public.set_blocked, public.close_report, public.delete_account to authenticated;

/* ---------- Зураг ---------- */

-- Зарын зураг бүх хэрэглэгчид харагддаг тул bucket нээлттэй. Хаяг нь таагдахгүй, жагсааж болохгүй.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('pet-photos', 'pet-photos', true, 2097152, array['image/jpeg'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy "read own pet photos" on storage.objects for select to authenticated
  using (bucket_id = 'pet-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "upload own pet photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'pet-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "delete own pet photos" on storage.objects for delete to authenticated
  using (bucket_id = 'pet-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
