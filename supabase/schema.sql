-- Run once in the dedicated project's SQL editor, before creating the admin profile.
create table public.profiles (
 id uuid primary key references auth.users(id),
 username text unique not null check(username ~ '^[a-z0-9_.-]{3,40}$'),
 name text not null check(length(trim(name)) between 1 and 80),
 role text not null default 'staff' check(role in ('admin','staff')),
 active boolean not null default true,
 created_at timestamptz not null default now()
);
create unique index single_admin on public.profiles(role) where role='admin';
create table public.categories (
 id uuid primary key default gen_random_uuid(),
 name text unique not null check(length(trim(name)) between 1 and 80),
 name_ml text not null check(length(trim(name_ml)) between 1 and 100),
 active boolean not null default true,
 created_at timestamptz not null default now()
);
insert into public.categories(name,name_ml) values
 ('Photostat & Printing','ഫോട്ടോസ്റ്റാറ്റ് & പ്രിന്റിംഗ്'),
 ('Stationery Sales','സ്റ്റേഷനറി വിൽപ്പന'),
 ('Online Services','ഓൺലൈൻ സേവനങ്ങൾ');
create table public.entries (
 id uuid primary key default gen_random_uuid(),
 staff_id uuid not null references public.profiles(id),
 category_id uuid not null references public.categories(id),
 description text not null check(length(trim(description)) between 1 and 200),
 amount numeric(12,2) not null check(amount > 0 and amount <= 9999999),
 payment text not null check(payment in ('Cash','UPI')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 deleted_at timestamptz,
 version integer not null default 1
);
create index entry_dates on public.entries(created_at desc);
create index staff_entry_dates on public.entries(staff_id,created_at desc);
create table public.activity (
 id bigint generated always as identity primary key,
 actor_id uuid references public.profiles(id),
 action text not null,
 entity text not null,
 record_id text not null,
 before_data jsonb,
 after_data jsonb,
 created_at timestamptz not null default now()
);
create function public.is_admin() returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from profiles where id=auth.uid() and active and role='admin');
$$;
create function public.is_active() returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from profiles where id=auth.uid() and active);
$$;
create function public.guard_entry() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if not public.is_active() then raise exception 'Inactive account'; end if;
 if TG_OP='INSERT' then
   if public.is_admin() or new.staff_id <> auth.uid() then raise exception 'Staff entries only'; end if;
   new.created_at := now(); new.updated_at := now(); new.version := 1; new.deleted_at := null;
 else
   if old.deleted_at is not null then raise exception 'Deleted entries cannot be changed'; end if;
   if not public.is_admin() and (old.staff_id <> auth.uid() or (old.created_at at time zone 'Asia/Kolkata')::date <> (now() at time zone 'Asia/Kolkata')::date) then
     raise exception 'Only own entries from today may be changed';
   end if;
   if new.staff_id <> old.staff_id or new.created_at <> old.created_at or new.id <> old.id then raise exception 'Entry identity is immutable'; end if;
   new.version := old.version + 1; new.updated_at := now();
   if new.deleted_at is not null then new.deleted_at := now(); end if;
 end if;
 if TG_OP='INSERT' or new.category_id <> old.category_id then
   if not exists(select 1 from categories where id=new.category_id and active) then raise exception 'Category is inactive'; end if;
 end if;
 return new;
end;
$$;
create trigger entry_guard before insert or update on public.entries for each row execute function public.guard_entry();
create function public.audit_change() returns trigger language plpgsql security definer set search_path=public as $$
declare action_name text := lower(TG_OP);
begin
 if TG_TABLE_NAME='entries' then
   if TG_OP='UPDATE' then
     if new.deleted_at is not null then action_name := 'delete'; end if;
   end if;
 end if;
 insert into activity(actor_id,action,entity,record_id,before_data,after_data)
 values(auth.uid(),action_name,TG_TABLE_NAME,new.id::text,case when TG_OP='UPDATE' then to_jsonb(old) else null end,to_jsonb(new));
 return new;
end;
$$;
create trigger entries_audit after insert or update on public.entries for each row execute function public.audit_change();
create trigger profiles_audit after insert or update on public.profiles for each row execute function public.audit_change();
create trigger categories_audit after insert or update on public.categories for each row execute function public.audit_change();
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.entries enable row level security;
alter table public.activity enable row level security;
create policy profiles_read on public.profiles for select to authenticated using(id=auth.uid() or public.is_admin());
create policy profiles_insert on public.profiles for insert to authenticated with check(public.is_admin() and role='staff');
create policy profiles_update on public.profiles for update to authenticated using(public.is_admin() and role='staff') with check(role='staff');
create policy categories_read on public.categories for select to authenticated using(public.is_active());
create policy categories_insert on public.categories for insert to authenticated with check(public.is_admin());
create policy categories_update on public.categories for update to authenticated using(public.is_admin()) with check(public.is_admin());
create policy entries_read on public.entries for select to authenticated using(public.is_active() and (public.is_admin() or (staff_id=auth.uid() and deleted_at is null)));
create policy entries_insert on public.entries for insert to authenticated with check(public.is_active() and not public.is_admin() and staff_id=auth.uid());
create policy entries_update on public.entries for update to authenticated using(public.is_active() and (public.is_admin() or staff_id=auth.uid())) with check(public.is_active() and (public.is_admin() or staff_id=auth.uid()));
create policy activity_read on public.activity for select to authenticated using(public.is_admin());
-- Deletion uses a narrow function because a staff SELECT policy hides the deleted
-- row and would otherwise reject UPDATE ... RETURNING. The guard still checks
-- the actor, ownership and IST date inside this function.
create function public.soft_delete_entry(entry_id uuid, expected_version integer) returns boolean
language plpgsql security definer set search_path=public as $$
declare changed integer;
begin
 if not public.is_active() then raise exception 'Inactive account'; end if;
 update entries set deleted_at=now() where id=entry_id and version=expected_version and deleted_at is null;
 get diagnostics changed = row_count;
 return changed=1;
end;
$$;
revoke all on function public.soft_delete_entry(uuid,integer) from public;
grant execute on function public.soft_delete_entry(uuid,integer) to authenticated;
-- No DELETE policies: entries are soft deleted; audit history cannot be edited by app users.
revoke all on public.profiles,public.categories,public.entries,public.activity from anon;
grant select,insert,update on public.profiles,public.categories,public.entries to authenticated;
grant select on public.activity to authenticated;
