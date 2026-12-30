-- «Гэртээ харьсан» жагсаалт. Зарын эзэн зар хаахдаа зөвшөөрсөн бол л амьтны нэр, зураг харагдана.
-- Эзэн, байршил, тайлбарыг буцаахгүй.
alter table public.reports add column shared boolean not null default false;
create index reports_shared on public.reports (closed_at desc) where status = 'closed' and shared;

drop function public.close_report(uuid);
create function public.close_report(report uuid, share boolean default false) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.reports set status = 'closed', closed_at = now(), shared = coalesce(share, false)
    where id = report and owner = auth.uid() and status = 'open';
  if not found then raise exception 'not_found'; end if;
end $$;

create function public.reunited_pets() returns table (
  id uuid, kind text, species text, name text, breed text, photo_path text, missing_since timestamptz, closed_at timestamptz
)
language sql stable security definer set search_path = '' as $$
  select r.id, r.kind, r.species, r.name, r.breed, r.photo_path, r.last_seen_at, r.closed_at
  from public.reports r
  where auth.uid() is not null and r.status = 'closed' and r.shared
    and not private.blocked_between(r.owner, auth.uid())
  order by r.closed_at desc
  limit 60;
$$;

revoke execute on function public.close_report, public.reunited_pets from public, anon;
grant execute on function public.close_report, public.reunited_pets to authenticated;
