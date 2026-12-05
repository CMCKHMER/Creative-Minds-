begin;

-- Keep existing IDs and the usual short format. The unique index arbitrates
-- concurrent signups; a pre-insert existence check alone would race.
create or replace function private.bootstrap_member_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  generated_member_id text := 'CMN-' || upper(substr(replace(new.id::text, '-', ''), 1, 8));
  inserted_user_id uuid;
  attempts integer := 0;
begin
  loop
    attempts := attempts + 1;
    inserted_user_id := null;
    insert into public.member_profiles (user_id, member_id, display_name, school_name, role)
    values (
      new.id,
      generated_member_id,
      coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), 'Educator'),
      coalesce(nullif(trim(new.raw_user_meta_data ->> 'school_name'), ''), ''),
      coalesce(nullif(trim(new.raw_user_meta_data ->> 'role'), ''), 'Educator')
    )
    on conflict do nothing
    returning user_id into inserted_user_id;

    -- Preserve the existing trigger's idempotency for a pre-existing profile.
    exit when inserted_user_id is not null
      or exists (select 1 from public.member_profiles where user_id = new.id);

    if attempts >= 16 then
      raise exception 'Unable to allocate a unique member ID after % attempts', attempts;
    end if;
    generated_member_id := 'CMN-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  end loop;

  if new.email_confirmed_at is not null then
    insert into public.member_entitlements (user_id, plan, status)
    values (new.id, 'free', 'active')
    on conflict (user_id) do nothing;
  end if;

  return new;
end;
$$;

revoke all on function private.bootstrap_member_profile() from public, anon, authenticated;
commit;
