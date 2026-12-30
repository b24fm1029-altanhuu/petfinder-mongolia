-- PET AI-ийн өдрийн хязгаар. Асуулт, хариуг энд хадгалахгүй, зөвхөн тоолно.
-- Зөвхөн Edge Function (secret түлхүүр) дуудна: хэрэглэгч тоогоо өөрөө өөрчилж чадахгүй.
create table public.ai_usage (
  user_id uuid not null references auth.users on delete cascade,
  day date not null,
  used int not null default 0 check (used >= 0),
  primary key (user_id, day)
);
create index ai_usage_day on public.ai_usage (day);
alter table public.ai_usage enable row level security;
revoke all on public.ai_usage from public, anon, authenticated;

/** Нэг асуулт авна. Үлдсэн тоог буцаана. -1: хүний, -2: бүх апп-ын өдрийн хязгаар дууссан. */
create function public.ai_take(person uuid, person_limit int, total_limit int) returns int
language plpgsql security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'Asia/Ulaanbaatar')::date;
  mine int;
begin
  -- Зэрэг ирсэн хүсэлтүүд хязгаарыг давуулахгүйн тулд ээлжлүүлнэ.
  perform pg_advisory_xact_lock(hashtext('ai_usage'));
  select used into mine from public.ai_usage where user_id = person and day = today;
  if coalesce(mine, 0) >= person_limit then return -1; end if;
  if (select coalesce(sum(used), 0) from public.ai_usage where day = today) >= total_limit then return -2; end if;
  insert into public.ai_usage as u (user_id, day, used) values (person, today, 1)
    on conflict (user_id, day) do update set used = u.used + 1
    returning used into mine;
  return person_limit - mine;
end $$;

/** Хариу ирээгүй бол асуултыг нь буцааж өгнө. */
create function public.ai_refund(person uuid) returns void
language sql security definer set search_path = '' as $$
  update public.ai_usage set used = greatest(used - 1, 0)
    where user_id = person and day = (now() at time zone 'Asia/Ulaanbaatar')::date;
$$;

revoke execute on function public.ai_take, public.ai_refund from public, anon, authenticated;
grant execute on function public.ai_take, public.ai_refund to service_role;
