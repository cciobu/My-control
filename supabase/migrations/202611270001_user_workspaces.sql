-- Give every new Supabase Auth user a private MY CONTROL workspace.
-- The workspace owns that user's Google Drive integration and spreadsheets.
create or replace function public.handle_new_my_control_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  workspace_name text;
  workspace_id uuid;
begin
  workspace_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    split_part(new.email, '@', 1),
    'Spațiul meu'
  );

  insert into public.profiles (id, full_name)
  values (new.id, workspace_name)
  on conflict (id) do update set full_name = excluded.full_name;

  insert into public.organizations (name)
  values (workspace_name || ' — MY CONTROL')
  returning id into workspace_id;

  insert into public.organization_members (organization_id, user_id, role)
  values (workspace_id, new.id, 'owner');

  return new;
end;
$$;

drop trigger if exists on_auth_user_created_my_control on auth.users;
create trigger on_auth_user_created_my_control
after insert on auth.users
for each row execute function public.handle_new_my_control_user();

-- Avoid a recursive RLS policy on organization_members and expose only the
-- signed-in user's own membership rows to the application.
drop policy if exists "members manage organization data" on public.organization_members;
drop policy if exists "users read own organization membership" on public.organization_members;
create policy "users read own organization membership" on public.organization_members
for select to authenticated using (user_id = (select auth.uid()));

-- New Supabase projects may not grant Data API table privileges by default.
-- These grants allow authenticated users to reach the tables; RLS still limits
-- membership reads to the caller and integration access to its owner.
grant usage on schema public to authenticated;
grant select on table public.organization_members to authenticated;

-- Keep integration writes scoped to the caller's own owner workspace.
alter table public.google_integrations enable row level security;
drop policy if exists "owners manage google integration" on public.google_integrations;
create policy "owners manage google integration" on public.google_integrations
for all to authenticated
using (
  owner_id = (select auth.uid())
  and organization_id in (
    select organization_id from public.organization_members
    where user_id = (select auth.uid()) and role = 'owner'
  )
)
with check (
  owner_id = (select auth.uid())
  and organization_id in (
    select organization_id from public.organization_members
    where user_id = (select auth.uid()) and role = 'owner'
  )
);

grant select, insert, update, delete on table public.google_integrations to authenticated;

-- Provision a private workspace for accounts that existed before this migration.
do $$
declare
  auth_user record;
  workspace_id uuid;
  workspace_name text;
begin
  for auth_user in
    select u.id, u.email, u.raw_user_meta_data
    from auth.users u
    where not exists (
      select 1 from public.organization_members m where m.user_id = u.id
    )
  loop
    workspace_name := coalesce(
      nullif(trim(auth_user.raw_user_meta_data ->> 'full_name'), ''),
      split_part(auth_user.email, '@', 1),
      'Spațiul meu'
    );

    insert into public.profiles (id, full_name)
    values (auth_user.id, workspace_name)
    on conflict (id) do update set full_name = excluded.full_name;

    insert into public.organizations (name)
    values (workspace_name || ' — MY CONTROL')
    returning id into workspace_id;

    insert into public.organization_members (organization_id, user_id, role)
    values (workspace_id, auth_user.id, 'owner');
  end loop;
end;
$$;
