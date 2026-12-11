-- Allow a trusted database administrator (SQL Editor / postgres session) to
-- bootstrap the first store admin while keeping browser customers locked out.
create or replace function public.prevent_customer_role_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role
     and session_user <> 'postgres'
     and coalesce(auth.role(), '') <> 'service_role'
     and not public.is_xiro_admin() then
    raise exception 'Only a database or store administrator can change account roles';
  end if;
  return new;
end;
$$;

-- Recreate the trigger in case the original migration was partially applied.
drop trigger if exists protect_profile_role on public.profiles;
create trigger protect_profile_role before update on public.profiles
for each row execute procedure public.prevent_customer_role_change();
