-- Амьтнаа түр харуулах зар. Санал өгөх нь зарын эзэнтэй чат нээх гэсэн үг.
-- Хэзээ гэртээ эзгүйг нь хэлдэг мэдээлэл тул бүртгэлгүй хүнд огт харуулахгүй. Хаяг хадгалахгүй, зөвхөн дүүрэг.

create table public.sits (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references public.profiles on delete cascade,
  species text not null check (species in ('dog', 'cat')),
  pet_name text not null default '' check (char_length(pet_name) <= 40),
  photo_path text not null default '' check (char_length(photo_path) <= 120),
  -- home: эзний гэрт, away: харах хүний гэрт, any: аль нь ч болно
  mode text not null check (mode in ('home', 'away', 'any')),
  district text not null check (char_length(btrim(district)) between 1 and 40),
  start_at timestamptz not null,
  end_at timestamptz not null,
  note text not null default '' check (char_length(note) <= 500),
  status text not null default 'open' check (status in ('open', 'agreed', 'closed')),
  sitter uuid references public.profiles on delete set null,
  created_at timestamptz not null default now(),
  check (end_at > start_at and end_at <= start_at + interval '60 days'),
  -- Утасны дугаарыг нийтэд харуулахгүй. Хоорондоо чатаар тохирно.
  constraint sits_no_phone check ((pet_name || ' ' || note) !~ '[0-9]{4}[ -]?[0-9]{4}')
);
create index sits_open on public.sits (start_at) where status = 'open';
create index sits_owner on public.sits (owner, created_at desc);
create index sits_sitter on public.sits (sitter);

create function private.before_sit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(new.owner::text, 6));
  if (select count(*) from public.sits where owner = new.owner and created_at > now() - interval '1 day') >= 5 then
    raise exception 'too_many' using errcode = 'P0001';
  end if;
  if new.end_at <= now() or new.start_at > now() + interval '1 year' then raise exception 'bad_dates' using errcode = 'P0001'; end if;
  return new;
end $$;
create trigger before_sit before insert on public.sits for each row execute function private.before_sit();

/* ---------- Чат: алга болсон зар, эсвэл харуулах зарын аль нэгт хамаарна ---------- */

alter table public.conversations alter column report_id drop not null;
alter table public.conversations add column sit_id uuid references public.sits on delete cascade;
alter table public.conversations add constraint conversations_about check (num_nonnulls(report_id, sit_id) = 1);
create unique index conversations_sit on public.conversations (sit_id, guest);

/** Санал өгсөн хүн зар хаагдсаны дараа ч харна. */
create function private.in_sit(sid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.conversations c where c.sit_id = sid and c.guest = (select auth.uid()));
$$;
revoke execute on function private.in_sit, private.before_sit from public, anon;
grant execute on function private.in_sit to authenticated;

alter table public.sits enable row level security;
grant select on public.sits to authenticated;
grant insert (species, pet_name, photo_path, mode, district, start_at, end_at, note) on public.sits to authenticated;
create policy "read open sits" on public.sits for select to authenticated using (
  owner = (select auth.uid()) or private.in_sit(id)
  or (status = 'open' and end_at > now() and not private.blocked_between(owner, (select auth.uid())))
);
create policy "add own sit" on public.sits for insert to authenticated
  with check (owner = (select auth.uid()) and (photo_path = '' or split_part(photo_path, '/', 1) = (select auth.uid())::text));

create function public.start_sit_chat(sit uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  r public.sits;
  cid uuid;
begin
  if me is null then raise exception 'not_allowed'; end if;
  select * into r from public.sits where id = sit;
  if r.id is null then raise exception 'not_found'; end if;
  if r.owner = me then raise exception 'not_allowed'; end if;
  select c.id into cid from public.conversations c where c.sit_id = r.id and c.guest = me;
  if cid is not null then return cid; end if;
  if r.status <> 'open' or r.end_at <= now() then raise exception 'closed'; end if;
  if private.blocked_between(r.owner, me) then raise exception 'blocked'; end if;
  if (select count(*) from public.conversations c where c.guest = me and c.created_at > now() - interval '1 day') >= 30 then
    raise exception 'too_many';
  end if;
  insert into public.conversations (sit_id, owner, guest) values (r.id, r.owner, me)
    on conflict (sit_id, guest) do update set sit_id = excluded.sit_id
    returning id into cid;
  return cid;
end $$;

/** Эзэн нь бичилцсэн хүнээ сонгоно. Зар жагсаалтаас алга болно. */
create function public.pick_sitter(chat uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare c public.conversations;
begin
  select * into c from public.conversations where id = chat and owner = auth.uid() and sit_id is not null;
  if c.id is null then raise exception 'not_allowed'; end if;
  if private.blocked_between(c.owner, c.guest) then raise exception 'blocked'; end if;
  if not exists (select 1 from public.messages m where m.conversation_id = c.id and m.sender = c.guest) then raise exception 'not_allowed'; end if;
  update public.sits set status = 'agreed', sitter = c.guest where id = c.sit_id and status = 'open' and end_at > now();
  if not found then raise exception 'closed'; end if;
end $$;

/** Эзэн нь зараа хаана, эсвэл (хугацаа нь болоогүй бол) дахин нээнэ. */
create function public.set_sit_open(sit uuid, value boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not_allowed'; end if;
  update public.sits set status = case when value then 'open' else 'closed' end, sitter = null
    where id = sit and owner = auth.uid() and (not value or end_at > now());
  if not found then raise exception 'not_found'; end if;
end $$;

-- Чатын жагсаалтад харуулах зарын мэдээлэл нэмэгдэв.
drop function public.my_chats(uuid);
create function public.my_chats(chat uuid default null) returns table (
  id uuid, report_id uuid, i_own boolean, other_name text, report_kind text, report_species text, report_name text, report_breed text,
  report_photo text, report_status text, last_body text, last_at timestamptz, last_mine boolean, unread integer, i_blocked boolean, blocked boolean,
  sit_id uuid, chosen boolean
)
language sql stable security definer set search_path = '' as $$
  select c.id, c.report_id, c.owner = u.me, p.name, coalesce(r.kind, 'sit'), coalesce(r.species, t.species), coalesce(r.name, t.pet_name), coalesce(r.breed, ''),
    coalesce(r.photo_path, t.photo_path), coalesce(r.status, t.status),
    m.body, m.created_at, m.sender = u.me,
    (select count(*)::integer from public.messages x
      where x.conversation_id = c.id and x.sender <> u.me and x.created_at > case when c.owner = u.me then c.owner_read_at else c.guest_read_at end),
    exists (select 1 from public.blocks b where b.blocker = u.me and b.blocked = p.id),
    private.blocked_between(c.owner, c.guest),
    c.sit_id, coalesce(t.sitter = c.guest, false)
  from (select auth.uid() as me) u
  join public.conversations c on u.me in (c.owner, c.guest)
  left join public.reports r on r.id = c.report_id
  left join public.sits t on t.id = c.sit_id
  join public.profiles p on p.id = case when c.owner = u.me then c.guest else c.owner end
  left join lateral (select * from public.messages x where x.conversation_id = c.id order by x.id desc limit 1) m on true
  where (chat is null and m.id is not null) or c.id = chat
  order by m.created_at desc nulls last
  limit 100;
$$;

/* ---------- Хүн мэдээлэх ---------- */

-- Зөвхөн төслийн эзэн Supabase дээрээс уншина. Мэдээлэгдсэн хүнд харагдахгүй.
create table public.complaints (
  id bigint generated always as identity primary key,
  reporter uuid references public.profiles on delete set null,
  about uuid references public.profiles on delete set null,
  about_name text not null,
  reason text not null check (reason in ('scam', 'cruelty', 'rude', 'fake', 'other')),
  context text not null default '',
  created_at timestamptz not null default now()
);
create index complaints_about on public.complaints (about);
create index complaints_reporter on public.complaints (reporter, created_at desc);
alter table public.complaints enable row level security;
revoke all on public.complaints from anon, authenticated;

/** Харуулах зарын эзэн (sit), эсвэл чатын нөгөө хүн (chat)-ийг мэдээлээд, тэр дор нь хаана. */
create function public.report_person(why text, sit uuid default null, chat uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  other uuid;
  said text := '';
begin
  if me is null then raise exception 'not_allowed'; end if;
  if chat is not null then
    select case when c.owner = me then c.guest else c.owner end into other
      from public.conversations c where c.id = chat and me in (c.owner, c.guest);
    said := 'chat ' || chat;
  else
    select s.owner, 'sit ' || s.id || ': ' || s.pet_name || ' / ' || s.note into other, said from public.sits s
      where s.id = sit and (s.status = 'open' or private.in_sit(s.id));
  end if;
  if other is null or other = me then raise exception 'not_allowed'; end if;
  perform pg_advisory_xact_lock(hashtextextended(me::text, 7));
  if (select count(*) from public.complaints where reporter = me and created_at > now() - interval '1 day') >= 10 then raise exception 'too_many'; end if;
  insert into public.complaints (reporter, about, about_name, reason, context)
    select me, other, p.name, why, said from public.profiles p where p.id = other;
  insert into public.blocks (blocker, blocked) values (me, other) on conflict do nothing;
end $$;

revoke execute on function public.start_sit_chat, public.pick_sitter, public.set_sit_open, public.my_chats, public.report_person from public, anon;
grant execute on function public.start_sit_chat, public.pick_sitter, public.set_sit_open, public.my_chats, public.report_person to authenticated;
